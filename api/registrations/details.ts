
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { jwtVerify } from "jose";
import { pool } from "../_lib/db.js";

const EVENTS = {
  upcoming: {
    table: "upcoming_registers",
    label: "Upcoming Event",
  },
  bangalore_2026: {
    table: "bangalore_2026",
    label: "Bangalore 2026",
  },
  delhi_2026: {
    table: "delhi_2026",
    label: "Delhi 2026",
  },
  delhi_2025: {
    table: "delhi_2025",
    label: "Delhi 2025",
  },
  bangalore_2025: {
    table: "bangalore_2025",
    label: "Bangalore 2025",
  },
  mumbai_2025: {
    table: "mumbai_2025",
    label: "Mumbai 2025",
  },
  partners: {
    table: "partners",
    label: "Partners",
  },
} as const;

type EventSlug = keyof typeof EVENTS;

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

  for (const cookie of cookieHeader.split(";")) {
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
    const jwtSecret = process.env.AUTH_SECRET;

    if (!jwtSecret) return false;

    const token = getCookie(req.headers.cookie, "admin_token");

    if (!token) return false;

    const secret = new TextEncoder().encode(jwtSecret);

    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    const adminId = Number(payload.adminId);

    if (!Number.isInteger(adminId) || adminId <= 0) {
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
      message: "Method not allowed",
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

    // Selected event
    const event = getQueryValue(req.query.event, "upcoming").trim();

    if (!Object.prototype.hasOwnProperty.call(EVENTS, event)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event selected",
      });
    }

    const eventSlug = event as EventSlug;
    const eventConfig = EVENTS[eventSlug];
    const table = eventConfig.table;

    // Registration ID
    const rawId = getQueryValue(req.query.id);

    if (!/^[1-9]\d*$/.test(rawId)) {
      return res.status(400).json({
        success: false,
        message: "Valid registration ID is required",
      });
    }

    const id = Number(rawId);

    if (!Number.isSafeInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Valid registration ID is required",
      });
    }

    // Fetch registration details
    const sql = `
      SELECT *
      FROM ${quoteIdentifier(table)}
      WHERE id = $1
      LIMIT 1
    `;

    const result = await pool.query(sql, [id]);

    const registration = result.rows[0];

    // Registration not found
    if (!registration) {
      return res.status(404).json({
        success: false,
        message: "Registration not found",
      });
    }

    // Success response
    return res.status(200).json({
      success: true,

      event: {
        slug: eventSlug,
        label: eventConfig.label,
      },

      data: registration,
    });
  } catch (error) {
    console.error("Registration details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch registration details",
    });
  }
}
