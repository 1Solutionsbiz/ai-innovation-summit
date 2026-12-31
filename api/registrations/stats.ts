
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { jwtVerify } from "jose";
import { pool } from "../_lib/db.js";

const COOKIE_NAME = "admin_token";

// Trusted event configuration.
// Table names are controlled by this file, never by request parameters.
const EVENTS = [
  {
    slug: "upcoming",
    label: "Upcoming Event",
    table: "upcoming_registers",
    type: "event",
  },
  {
    slug: "bangalore_2026",
    label: "Bangalore 2026",
    table: "bangalore_2026",
    type: "event",
  },
  {
    slug: "delhi_2026",
    label: "Delhi 2026",
    table: "delhi_2026",
    type: "event",
  },
  {
    slug: "delhi_2025",
    label: "Delhi 2025",
    table: "delhi_2025",
    type: "event",
  },
  {
    slug: "bangalore_2025",
    label: "Bangalore 2025",
    table: "bangalore_2025",
    type: "event",
  },
  {
    slug: "mumbai_2025",
    label: "Mumbai 2025",
    table: "mumbai_2025",
    type: "event",
  },
  {
    slug: "partners",
    label: "Partners",
    table: "partners",
    type: "partner",
  },
] as const;

function getAuthToken(req: VercelRequest): string | null {
  const cookieHeader = req.headers.cookie;

  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const [name, ...valueParts] = cookie.trim().split("=");

    if (name === COOKIE_NAME) {
      return valueParts.join("=") || null;
    }
  }

  return null;
}

async function verifyAdmin(req: VercelRequest): Promise<boolean> {
  const token = getAuthToken(req);

  if (!token) {
    return false;
  }

  const authSecret = process.env.AUTH_SECRET;

  if (!authSecret) {
    throw new Error("AUTH_SECRET is not configured.");
  }

  try {
    const secret = new TextEncoder().encode(authSecret);

    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    const adminId = payload.adminId;

    if (
      typeof adminId !== "number" ||
      !Number.isInteger(adminId) ||
      adminId <= 0
    ) {
      return false;
    }

    const result = await pool.query(
      `SELECT id
       FROM admin_users
       WHERE id = $1 AND status = 1
       LIMIT 1`,
      [adminId]
    );

    return result.rows.length > 0;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "AUTH_SECRET is not configured."
    ) {
      throw error;
    }

    return false;
  }
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");

    return res.status(405).json({
      success: false,
      message: "Method not allowed.",
    });
  }

  try {
    // Authentication
    const isAdmin = await verifyAdmin(req);

    if (!isAdmin) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login again.",
      });
    }

    let totalRegistrations = 0;
    let todayRegistrations = 0;
    let monthlyRegistrations = 0;

    const industryCounts: Record<string, number> = {};
    const totalIndustries = new Set<string>();

    const eventWise = [];

    for (const event of EVENTS) {
      // Get actual columns from PostgreSQL.
      const columnsResult = await pool.query(
        `SELECT column_name
         FROM information_schema.columns
         WHERE table_schema = current_schema()
         AND table_name = $1`,
        [event.table]
      );

      const columns = columnsResult.rows.map(
        (row) => String(row.column_name)
      );

      if (columns.length === 0) {
        throw new Error(`Table not found: ${event.table}`);
      }

      // Registration count
      let countSql = `
        SELECT COUNT(*) AS total
      `;

      if (columns.includes("created_at")) {
        countSql += `,
          COUNT(*) FILTER (
            WHERE created_at::date = CURRENT_DATE
          ) AS today_total,

          COUNT(*) FILTER (
            WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)
            AND created_at < DATE_TRUNC('month', CURRENT_DATE)
              + INTERVAL '1 month'
          ) AS monthly_total
        `;
      } else {
        countSql += `,
          0 AS today_total,
          0 AS monthly_total
        `;
      }

      countSql += ` FROM "${event.table}"`;

      const countResult = await pool.query(countSql);

      const countData = countResult.rows[0];

      const eventTotal = Number(countData.total || 0);
      const eventToday = Number(countData.today_total || 0);
      const eventMonthly = Number(countData.monthly_total || 0);

      // Event-wise count (partners included)
      eventWise.push({
        slug: event.slug,
        label: event.label,
        type: event.type,
        total_registrations: eventTotal,
      });

      // Overall totals exclude partners.
      if (event.type === "event") {
        totalRegistrations += eventTotal;
        todayRegistrations += eventToday;
        monthlyRegistrations += eventMonthly;

        // Industry-wise counts
        if (columns.includes("industry")) {
          const industryResult = await pool.query(
            `SELECT
               TRIM(industry) AS industry,
               COUNT(*) AS total
             FROM "${event.table}"
             WHERE industry IS NOT NULL
             AND TRIM(industry) <> ''
             GROUP BY TRIM(industry)`,
          );

          for (const row of industryResult.rows) {
            const industry = String(row.industry);
            const count = Number(row.total || 0);

            industryCounts[industry] =
              (industryCounts[industry] || 0) + count;

            totalIndustries.add(industry);
          }
        }
      }
    }

    // Sort industry counts highest to lowest.
    const industries = Object.entries(industryCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([industry, total]) => ({
        industry,
        total,
      }));

    return res.status(200).json({
      success: true,
      message: "Statistics fetched successfully",
      data: {
        total_registrations: totalRegistrations,
        today_registrations: todayRegistrations,
        monthly_registrations: monthlyRegistrations,
        total_industries: totalIndustries.size,
        industry_wise: industries,
        event_wise: eventWise,
      },
    });
  } catch (error) {
    console.error("Dashboard Stats Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics",
    });
  }
}
