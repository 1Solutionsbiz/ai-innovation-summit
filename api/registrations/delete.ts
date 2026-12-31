
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { jwtVerify } from "jose";
import { pool } from "../_lib/db.js";

// Allowed event tables - controlled by backend only
const EVENTS: Record<string, { table: string }> = {
  upcoming: {
    table: "upcoming_registers",
  },
  bangalore_2026: {
    table: "bangalore_2026",
  },
  delhi_2026: {
    table: "delhi_2026",
  },
  delhi_2025: {
    table: "delhi_2025",
  },
  bangalore_2025: {
    table: "bangalore_2025",
  },
  mumbai_2025: {
    table: "mumbai_2025",
  },
  partners: {
    table: "partners",
  },
};

// Read admin token from cookie
const getCookie = (cookieHeader: string | undefined, name: string) => {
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

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    // Admin authentication
    const token = getCookie(req.headers.cookie, "admin_token");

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

    // Verify admin is still active
    const adminResult = await pool.query(
      "SELECT id FROM admin_users WHERE id = $1 AND status = 1 LIMIT 1",
      [adminId]
    );

    if (adminResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Admin account is inactive or not found.",
      });
    }

    // Allow only POST
    if (req.method !== "POST") {
      return res.status(405).json({
        success: false,
        message: "Method not allowed",
      });
    }

    // Read JSON input
    let input: Record<string, unknown>;

    if (typeof req.body === "string") {
      try {
        input = JSON.parse(req.body);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid JSON data",
        });
      }
    } else {
      input = req.body;
    }

    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input)
    ) {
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

    // Validate event
    if (!Object.prototype.hasOwnProperty.call(EVENTS, event)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event selected",
      });
    }

    // Get table from trusted configuration
    const table = EVENTS[event].table;

    // Registration ID
    const id = Number(input.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid registration ID is required",
      });
    }

    // Delete registration
    // Table name is taken only from the trusted event configuration.
    const result = await pool.query(
      `DELETE FROM "${table}" WHERE id = $1 RETURNING id`,
      [id]
    );

    // Check whether record was deleted
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Registration not found",
      });
    }

    // Success response
    return res.status(200).json({
      success: true,
      message: "Registration deleted successfully",
      event,
      id,
    });
  } catch (error) {
    console.error("Registration delete error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete registration",
    });
  }
}
