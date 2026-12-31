
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { jwtVerify } from "jose";
import { pool } from "../_lib/db.js";

// Event configuration
const events: Record<
  string,
  { table: string; editable_columns: string[] }
> = {
  upcoming: {
    table: "upcoming_registers",
    editable_columns: [
      "name", "designation", "official_email", "personal_email",
      "phone_number", "mobile_number", "industry", "dob",
      "parallel_track", "employeesize", "age_acknowledged",
      "organization", "city", "state", "pincode", "terms_accepted",
    ],
  },

  bangalore_2026: {
    table: "bangalore_2026",
    editable_columns: [
      "name", "designation", "official_email", "personal_email",
      "phone_number", "mobile_number", "industry", "dob",
      "parallel_track", "employeesize", "age_acknowledged",
      "organization", "city", "state", "pincode",
    ],
  },

  delhi_2026: {
    table: "delhi_2026",
    editable_columns: [
      "name", "designation", "official_email", "personal_email",
      "phone_number", "mobile_number", "industry", "dob",
      "parallel_track", "employeesize", "age_acknowledged",
      "organization", "city", "state", "pincode",
    ],
  },

  delhi_2025: {
    table: "delhi_2025",
    editable_columns: [
      "name", "designation", "official_email", "personal_email",
      "phone_number", "mobile_number", "industry", "dob",
      "parallel_track", "employeesize", "age_acknowledged",
      "organization", "city", "state", "pincode",
    ],
  },

  bangalore_2025: {
    table: "bangalore_2025",
    editable_columns: [
      "name", "designation", "official_email", "personal_email",
      "phone_number", "mobile_number", "industry", "dob",
      "employeesize", "age_acknowledged", "organization",
      "city", "state", "pincode",
    ],
  },

  mumbai_2025: {
    table: "mumbai_2025",
    editable_columns: [
      "name", "designation", "company", "industry",
      "employee_size", "contact_number", "official_email",
      "personal_email", "city", "pincode", "terms_accepted",
      "details_disclosure",
    ],
  },

  partners: {
    table: "partners",
    editable_columns: [
      "name", "designation", "official_email", "phone_number",
      "mobile_number", "industry", "organization", "city",
      "state", "pincode",
    ],
  },
};

const getCookie = (cookieHeader: string, name: string) => {
  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const [key, ...value] = cookie.trim().split("=");

    if (key === name) {
      return decodeURIComponent(value.join("="));
    }
  }

  return null;
};

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    // Admin authentication
    const token = getCookie(
      req.headers.cookie || "",
      "admin_token"
    );

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const authSecret = process.env.AUTH_SECRET;

    if (!authSecret) {
      throw new Error("AUTH_SECRET is missing");
    }

    const secret = new TextEncoder().encode(authSecret);

    let payload;

    try {
      const verified = await jwtVerify(token, secret);
      payload = verified.payload;
    } catch {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication",
      });
    }

    const adminId = Number(payload.adminId);

    if (!Number.isSafeInteger(adminId) || adminId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication",
      });
    }

    // Verify active admin
    const adminResult = await pool.query(
      `SELECT id FROM admin_users WHERE id = $1 AND status = 1 LIMIT 1`,
      [adminId]
    );

    if (adminResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Admin account is inactive or unavailable",
      });
    }

    // Read JSON input
    let input: Record<string, unknown>;

    try {
      const body =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : req.body;

      if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid JSON data",
        });
      }

      input = body as Record<string, unknown>;
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid JSON data",
      });
    }

    // Selected event
    const event =
      typeof input.event === "string"
        ? input.event.trim()
        : "upcoming";

    const eventConfig = events[event];

    if (!eventConfig) {
      return res.status(400).json({
        success: false,
        message: "Invalid event selected",
      });
    }

    const table = eventConfig.table;

    // Registration ID
    const id = Number(input.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid registration ID is required",
      });
    }

    // Get actual table columns from PostgreSQL
    const columnsResult = await pool.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
       AND table_name = $1`,
      [table]
    );

    const availableColumns = columnsResult.rows.map(
      (row) => row.column_name as string
    );

    // Only configured fields that actually exist in the table
    const allowedFields = eventConfig.editable_columns.filter(
      (field) => availableColumns.includes(field)
    );

    const updates: string[] = [];
    const values: unknown[] = [];

    // Validate and prepare fields
    for (const field of allowedFields) {
      if (!Object.prototype.hasOwnProperty.call(input, field)) {
        continue;
      }

      let value = input[field];

      // Reject arrays and objects
      if (
        value !== null &&
        typeof value === "object"
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}`,
        });
      }

      // Email validation
      if (
        field === "official_email" ||
        field === "personal_email"
      ) {
        value = String(value ?? "").trim();

        if (
          value !== "" &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value as string)
        ) {
          return res.status(422).json({
            success: false,
            message: `Invalid email address: ${field}`,
          });
        }
      }

      // Age acknowledgement validation
      if (field === "age_acknowledged") {
        if (!["0", "1"].includes(String(value))) {
          return res.status(422).json({
            success: false,
            message: "Invalid age acknowledgement value",
          });
        }

        value = Number(value);
      }

      // Empty DOB should be stored as NULL
      if (field === "dob" && value === "") {
        value = null;
      }

      values.push(value);

      // Field names are taken only from the trusted configuration
      const quotedField = `"${field.replace(/"/g, '""')}"`;

      updates.push(`${quotedField} = $${values.length}`);
    }

    // Check editable fields
    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No editable fields provided",
      });
    }

    // Check whether registration exists
    const checkResult = await pool.query(
      `SELECT id FROM "${table}" WHERE id = $1 LIMIT 1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Registration not found",
      });
    }

    // Update registration
    values.push(id);

    const updateSql = `
      UPDATE "${table}"
      SET ${updates.join(", ")}
      WHERE id = $${values.length}
    `;

    await pool.query(updateSql, values);

    return res.status(200).json({
      success: true,
      message: "Registration updated successfully",
      event,
      id,
    });
  } catch (error) {
    console.error(
      "Registration update error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to update registration",
    });
  }
}
