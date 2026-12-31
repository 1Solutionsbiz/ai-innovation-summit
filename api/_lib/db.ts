import dotenv from "dotenv";
import path from "path";
import { Pool } from "pg";

// Load local environment variables.
// Vercel environment variables are provided by the platform.
dotenv.config({
  path: path.resolve(process.cwd(), ".env.local"),
});

// Use production database on Vercel Production.
// Use source/local database for local development and preview.
const isVercelProduction =
  process.env.VERCEL_ENV === "production";

const connectionString = isVercelProduction
  ? process.env.NEON_PRODUCTION_DATABASE_URL
  : process.env.NEON_DATABASE_URL;

if (!connectionString) {
  throw new Error(
    isVercelProduction
      ? "NEON_PRODUCTION_DATABASE_URL is missing."
      : "NEON_DATABASE_URL is missing."
  );
}

// Reuse PostgreSQL connection pool.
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