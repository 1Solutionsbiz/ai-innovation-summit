
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { pool } from "./_lib/db.js";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      success: false,
      message: "Method not allowed.",
    });
  }

  try {
    const result = await pool.query(
      "SELECT NOW() AS server_time, current_database() AS database_name"
    );

    return res.status(200).json({
      success: true,
      message: "Node.js API and Neon PostgreSQL connected successfully.",
      database: "connected",
      serverTime: result.rows[0].server_time,
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    return res.status(500).json({
      success: false,
      message: "Database connection failed.",
    });
  }
}
