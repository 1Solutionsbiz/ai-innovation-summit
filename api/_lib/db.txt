
import dotenv from "dotenv";
import path from "path";
import { Pool } from "pg";

// Explicitly load .env.local from project root
dotenv.config({
  path: path.resolve(process.cwd(), ".env.local"),
});

const connectionString = process.env.NEON_DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "NEON_DATABASE_URL is missing. Please check .env.local in project root."
  );
}

// Reuse PostgreSQL connection pool
const globalForPg = globalThis as typeof globalThis & {
  pgPool?: Pool;
};

export const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString,
    max: 1,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 10000,
    ssl: {
      rejectUnauthorized: true,
    },
  });

globalForPg.pgPool = pool;
