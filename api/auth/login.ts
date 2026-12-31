
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { compare } from "bcryptjs";
import { SignJWT } from "jose";
import { pool } from "../_lib/db";

const COOKIE_NAME = "admin_token";
const TOKEN_EXPIRY = "8h";
const COOKIE_MAX_AGE = 8 * 60 * 60;

function setAuthCookie(res: VercelResponse, token: string) {
  const isProduction = process.env.NODE_ENV === "production";

  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}${isProduction ? "; Secure" : ""}`
  );
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");

    return res.status(405).json({
      success: false,
      message: "Method not allowed.",
    });
  }

  try {
    const { email, password } = req.body ?? {};

    const adminEmail =
      typeof email === "string" ? email.trim() : "";

    const adminPassword =
      typeof password === "string" ? password : "";

    if (!adminEmail || !adminPassword) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(adminEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email.",
      });
    }

    const result = await pool.query(
      `SELECT id, name, email, password_hash, status
       FROM admin_users
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [adminEmail]
    );

    const admin = result.rows[0];

    if (!admin || Number(admin.status) !== 1) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // PHP bcrypt hashes may use the $2y$ prefix.
    const passwordHash = String(admin.password_hash).replace(
      /^\$2y\$/,
      "$2b$"
    );

    const passwordValid = await compare(
      adminPassword,
      passwordHash
    );

    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const authSecret = process.env.AUTH_SECRET;

    if (!authSecret) {
      throw new Error("AUTH_SECRET is not configured.");
    }

    const secret = new TextEncoder().encode(authSecret);

    const token = await new SignJWT({
      adminId: Number(admin.id),
      name: admin.name,
      email: admin.email,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(TOKEN_EXPIRY)
      .sign(secret);

    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      admin: {
        id: Number(admin.id),
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
}
