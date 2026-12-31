
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { jwtVerify } from "jose";
import { pool } from "../_lib/db.js";

const COOKIE_NAME = "admin_token";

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
    const token = getAuthToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const authSecret = process.env.AUTH_SECRET;

    if (!authSecret) {
      throw new Error("AUTH_SECRET is not configured.");
    }

    const secret = new TextEncoder().encode(authSecret);

    let payload;

    try {
      const verified = await jwtVerify(token, secret, {
        algorithms: ["HS256"],
      });

      payload = verified.payload;
    } catch {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
    }

    const adminId = payload.adminId;

    if (
      typeof adminId !== "number" ||
      !Number.isInteger(adminId) ||
      adminId <= 0
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const result = await pool.query(
      `SELECT id, name, email, status
       FROM admin_users
       WHERE id = $1
       LIMIT 1`,
      [adminId]
    );

    const admin = result.rows[0];

    if (!admin || Number(admin.status) !== 1) {
      return res.status(401).json({
        success: false,
        message: "Admin account is inactive or unavailable.",
      });
    }

    return res.status(200).json({
      success: true,
      admin: {
        id: Number(admin.id),
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (error) {
    console.error("Admin authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication check failed. Please try again.",
    });
  }
}
