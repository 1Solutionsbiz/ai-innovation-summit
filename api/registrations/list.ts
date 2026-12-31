
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { jwtVerify } from "jose";
import { pool } from "../_lib/db.js";

const EVENTS = {
  upcoming: {
    table: "upcoming_registers",
    label: "Upcoming Event",
    type: "event",
    search_columns: [
      "name",
      "official_email",
      "organization",
      "phone_number",
      "industry",
    ],
  },
  bangalore_2026: {
    table: "bangalore_2026",
    label: "Bangalore 2026",
    type: "event",
    search_columns: [
      "name",
      "official_email",
      "organization",
      "phone_number",
      "industry",
    ],
  },
  delhi_2026: {
    table: "delhi_2026",
    label: "Delhi 2026",
    type: "event",
    search_columns: [
      "name",
      "official_email",
      "organization",
      "phone_number",
      "industry",
    ],
  },
  delhi_2025: {
    table: "delhi_2025",
    label: "Delhi 2025",
    type: "event",
    search_columns: [
      "name",
      "official_email",
      "organization",
      "phone_number",
      "industry",
    ],
  },
  bangalore_2025: {
    table: "bangalore_2025",
    label: "Bangalore 2025",
    type: "event",
    search_columns: [
      "name",
      "official_email",
      "organization",
      "phone_number",
      "industry",
    ],
  },
  mumbai_2025: {
    table: "mumbai_2025",
    label: "Mumbai 2025",
    type: "event",
    search_columns: [
      "name",
      "official_email",
      "company",
      "contact_number",
      "industry",
    ],
  },
  partners: {
    table: "partners",
    label: "Partners",
    type: "partner",
    search_columns: [
      "name",
      "official_email",
      "organization",
      "phone_number",
      "industry",
    ],
  },
} as const;

type EventSlug = keyof typeof EVENTS;

const JWT_SECRET = process.env.AUTH_SECRET;

function getQueryValue(
  value: string | string[] | undefined,
  fallback = ""
): string {
  if (Array.isArray(value)) {
    return value[0] ?? fallback;
  }

  return value ?? fallback;
}

function getCookie(
  cookieHeader: string | undefined,
  name: string
): string | null {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf("=");

    if (separatorIndex === -1) continue;

    const key = cookie.slice(0, separatorIndex).trim();
    const value = cookie.slice(separatorIndex + 1).trim();

    if (key === name) {
      return decodeURIComponent(value);
    }
  }

  return null;
}

async function verifyAdmin(req: VercelRequest): Promise<boolean> {
  try {
    if (!JWT_SECRET) return false;

    const token = getCookie(req.headers.cookie, "admin_token");

    if (!token) return false;

    const secret = new TextEncoder().encode(JWT_SECRET);

    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    const adminId = Number(payload.adminId);

    if (!Number.isInteger(adminId) || adminId <= 0) {
      return false;
    }

    const result = await pool.query(
      `SELECT id FROM admin_users WHERE id = $1 AND status = 1 LIMIT 1`,
      [adminId]
    );

    return result.rows.length > 0;
  } catch {
    return false;
  }
}

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed.",
    });
  }

  try {
    const isAdmin = await verifyAdmin(req);

    if (!isAdmin) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login again.",
      });
    }

    // Event selection
    const event = getQueryValue(req.query.event, "upcoming").trim();

    if (!Object.prototype.hasOwnProperty.call(EVENTS, event)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event selected.",
      });
    }

    const eventSlug = event as EventSlug;
    const eventConfig = EVENTS[eventSlug];
    const table = eventConfig.table;

    // Read actual table columns from PostgreSQL
    const columnsResult = await pool.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
       AND table_name = $1`,
      [table]
    );

    const availableColumns: string[] = columnsResult.rows.map(
      (row) => row.column_name
    );

    if (availableColumns.length === 0) {
      throw new Error(`Unable to read columns for table: ${table}`);
    }

    // Pagination
    const requestedPage = Number.parseInt(
      getQueryValue(req.query.page, "1"),
      10
    );

    const page =
      Number.isFinite(requestedPage) && requestedPage > 1
        ? requestedPage
        : 1;

    const requestedLimit = Number.parseInt(
      getQueryValue(req.query.limit, "10"),
      10
    );

    const allowedLimits = [10, 25, 50, 100];

    const limit = allowedLimits.includes(requestedLimit)
      ? requestedLimit
      : 10;

    const offset = (page - 1) * limit;

    if (!Number.isSafeInteger(offset)) {
      return res.status(400).json({
        success: false,
        message: "Invalid page number.",
      });
    }

    // Search
    const search = getQueryValue(req.query.search).trim();

    let where = "";
    const searchParams: string[] = [];

    if (search !== "") {
      const searchColumns = eventConfig.search_columns.filter((column) =>
        availableColumns.includes(column)
      );

      if (searchColumns.length > 0) {
        const conditions = searchColumns.map((column) => {
          searchParams.push(`%${search}%`);

          return `${quoteIdentifier(column)}::text ILIKE $${searchParams.length}`;
        });

        where = `WHERE (${conditions.join(" OR ")})`;
      }
    }

    // Total records
    const countSql = `
      SELECT COUNT(*) AS total
      FROM ${quoteIdentifier(table)}
      ${where}
    `;

    const countResult = await pool.query(countSql, searchParams);
    const totalRecords = Number(countResult.rows[0].total);

    // Sorting
    let sortBy = getQueryValue(req.query.sort_by, "id").trim();

    let sortOrder = getQueryValue(
      req.query.sort_order,
      "DESC"
    )
      .trim()
      .toUpperCase();

    if (!["ASC", "DESC"].includes(sortOrder)) {
      sortOrder = "DESC";
    }

    const hasColumn = (column: string) =>
      availableColumns.includes(column);

    const sortExpressions: Record<string, string | null> = {
      id: hasColumn("id") ? quoteIdentifier("id") : null,

      name: hasColumn("name") ? quoteIdentifier("name") : null,

      email: hasColumn("official_email")
        ? quoteIdentifier("official_email")
        : null,

      phone: null,

      organization: null,

      industry: hasColumn("industry")
        ? quoteIdentifier("industry")
        : null,

      city: hasColumn("city") ? quoteIdentifier("city") : null,

      created_at: hasColumn("created_at")
        ? quoteIdentifier("created_at")
        : null,
    };

    // Phone sorting: support different event table columns
    const phoneColumns = [
      "phone_number",
      "contact_number",
      "mobile_number",
    ].filter(hasColumn);

    if (phoneColumns.length > 0) {
      const phoneParts = phoneColumns.map(
        (column) =>
          `NULLIF(${quoteIdentifier(column)}::text, '')`
      );

      sortExpressions.phone = `COALESCE(${phoneParts.join(", ")})`;
    }

    // Organization sorting: support organization/company
    const organizationColumns = [
      "organization",
      "company",
    ].filter(hasColumn);

    if (organizationColumns.length > 0) {
      const organizationParts = organizationColumns.map(
        (column) =>
          `NULLIF(${quoteIdentifier(column)}::text, '')`
      );

      sortExpressions.organization =
        `COALESCE(${organizationParts.join(", ")})`;
    }

    // Invalid or unavailable sorting field falls back to ID
    if (
      !Object.prototype.hasOwnProperty.call(sortExpressions, sortBy) ||
      sortExpressions[sortBy] === null
    ) {
      sortBy = "id";
      sortOrder = "DESC";
    }

    const sortExpression = sortExpressions[sortBy];

    if (!sortExpression) {
      throw new Error("ID column is not available for sorting.");
    }

    // Stable ordering
    let orderBy = `ORDER BY ${sortExpression} ${sortOrder}`;

    if (sortBy !== "id" && hasColumn("id")) {
      orderBy += `, ${quoteIdentifier("id")} DESC`;
    }

    // Fetch registrations
    const limitParameter = searchParams.length + 1;
    const offsetParameter = searchParams.length + 2;

    const sql = `
      SELECT *
      FROM ${quoteIdentifier(table)}
      ${where}
      ${orderBy}
      LIMIT $${limitParameter}
      OFFSET $${offsetParameter}
    `;

    const queryParams = [
      ...searchParams,
      limit,
      offset,
    ];

    const result = await pool.query(sql, queryParams);

    const registrations = result.rows;

    // Pagination calculation
    const totalPages = Math.ceil(totalRecords / limit);

    // Response
    return res.status(200).json({
      success: true,

      event: {
        slug: eventSlug,
        label: eventConfig.label,
        type: eventConfig.type,
      },

      data: registrations,

      pagination: {
        current_page: page,
        per_page: limit,
        total_records: totalRecords,
        total_pages: totalPages,
      },

      sorting: {
        sort_by: sortBy,
        sort_order: sortOrder,
      },
    });
  } catch (error) {
    console.error("Registration listing error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch registrations.",
    });
  }
}
