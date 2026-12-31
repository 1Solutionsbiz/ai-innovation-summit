
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { jwtVerify } from "jose";
import { pool } from "../_lib/db";

// Allowed event tables and search columns
const EVENTS: Record<
  string,
  {
    table: string;
    search_columns: string[];
  }
> = {
  upcoming: {
    table: "upcoming_registers",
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
    search_columns: [
      "name",
      "official_email",
      "organization",
      "phone_number",
      "industry",
    ],
  },
};

// Read admin token from cookie
const getCookie = (
  cookieHeader: string | undefined,
  name: string
) => {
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
};

// Read query parameter safely
const getQueryString = (
  value: string | string[] | undefined,
  defaultValue = ""
): string => {
  if (typeof value !== "string") {
    return defaultValue;
  }

  return value.trim();
};

// Convert value into CSV-safe cell
const escapeCsvCell = (value: unknown): string => {
  let text = value === null || value === undefined
    ? ""
    : String(value);

  // Prevent CSV formula injection
  if (/^\s*[=+\-@\t\r]/u.test(text)) {
    text = "'" + text;
  }

  // Escape double quotes
  if (/[",\r\n]/.test(text)) {
    text = `"${text.replace(/"/g, '""')}"`;
  }

  return text;
};

// Generate CSV content
const generateCsv = (
  headers: string[],
  rows: Record<string, unknown>[]
): string => {
  const csvRows = [
    headers.map(escapeCsvCell).join(","),
  ];

  for (const row of rows) {
    csvRows.push(
      headers
        .map((header) => escapeCsvCell(row[header]))
        .join(",")
    );
  }

  // UTF-8 BOM for Excel compatibility
  return "\uFEFF" + csvRows.join("\r\n") + "\r\n";
};

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    // Admin authentication
    const token = getCookie(
      req.headers.cookie,
      "admin_token"
    );

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const authSecret = process.env.AUTH_SECRET;

    if (!authSecret) {
      throw new Error("AUTH_SECRET is missing");
    }

    let adminId: number;

    try {
      const secret = new TextEncoder().encode(authSecret);

      const { payload } = await jwtVerify(token, secret);

      adminId = Number(payload.adminId);

      if (!Number.isSafeInteger(adminId) || adminId <= 0) {
        throw new Error("Invalid admin token");
      }
    } catch {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication.",
      });
    }

    // Verify admin is active
    const adminResult = await pool.query(
      `SELECT id
       FROM admin_users
       WHERE id = $1 AND status = 1
       LIMIT 1`,
      [adminId]
    );

    if (adminResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Admin account is inactive or not found.",
      });
    }

    // Allow only GET
    if (req.method !== "GET") {
      return res.status(405).json({
        success: false,
        message: "Method not allowed",
      });
    }

    // Selected event
    const event = getQueryString(
      req.query.event,
      "upcoming"
    );

    // Validate event
    if (!Object.prototype.hasOwnProperty.call(EVENTS, event)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event selected",
      });
    }

    const eventConfig = EVENTS[event];
    const table = eventConfig.table;

    // Search
    const search = getQueryString(req.query.search);

    let where = "";
    const params: string[] = [];

    if (search !== "") {
      // Get actual table columns
      const columnsResult = await pool.query(
        `SELECT column_name
         FROM information_schema.columns
         WHERE table_schema = current_schema()
         AND table_name = $1`,
        [table]
      );

      const availableColumns = columnsResult.rows.map(
        (column) => column.column_name as string
      );

      // Search columns from trusted event configuration
      const searchColumns =
        eventConfig.search_columns.filter((column) =>
          availableColumns.includes(column)
        );

      if (searchColumns.length > 0) {
        const conditions = searchColumns.map((column) => {
          params.push(`%${search}%`);

          return `"${column}"::text ILIKE $${params.length}`;
        });

        where = `WHERE (${conditions.join(" OR ")})`;
      }
    }

    // Export query
    const sql = `
      SELECT *
      FROM "${table}"
      ${where}
      ORDER BY id DESC
    `;

    const result = await pool.query(sql, params);

    // Database column headings
    const headers = result.fields.map(
      (field) => field.name
    );

    // Generate CSV
    const csv = generateCsv(headers, result.rows);

    // CSV filename timestamp
    const now = new Date();

    const timestamp = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-") + "_" + [
      String(now.getHours()).padStart(2, "0"),
      String(now.getMinutes()).padStart(2, "0"),
      String(now.getSeconds()).padStart(2, "0"),
    ].join("-");

    const filename = `${event}_registrations_${timestamp}.csv`;

    // CSV download headers
    res.setHeader(
      "Content-Type",
      "text/csv; charset=UTF-8"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    res.setHeader(
      "Cache-Control",
      "no-store, no-cache, must-revalidate"
    );

    res.setHeader("Pragma", "no-cache");

    return res.status(200).send(csv);
  } catch (error) {
    console.error("Registration export error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to export registrations",
    });
  }
}



7.6_S   = 5.6_emi, 1_bke, 1_ptrl - Fxd
6_P     = 1_cyl, 1_sip, 1_rcg, 1_ele, 1_wtr, 1_cmt - Fxd
4_H     = 3_gry, 0.3_mct, 0.2_cmt, 0.5_cas - Fxd
1_K     = 1_exp
1.4_W   = 0.5_tvl, 0.5_exp, 0.4_Amt

Ttl = 20