
import mysql from "mysql2/promise";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const { Pool } = pg;

// Only these trusted tables will be migrated.
const TABLES = [
  "admin_users",
  "bangalore_2025",
  "bangalore_2026",
  "delhi_2025",
  "delhi_2026",
  "mumbai_2025",
  "partners",
  "upcoming_registers",
];

const BATCH_SIZE = 100;

function quoteIdentifier(identifier) {
  return `"${identifier.replace(/"/g, '""')}"`;
}
function quoteMySQLIdentifier(identifier) {
  return `\`${identifier.replace(/`/g, "``")}\``;
}

async function getMySQLColumns(connection, table) {
  const [rows] = await connection.execute(
    `SELECT COLUMN_NAME
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
     ORDER BY ORDINAL_POSITION`,
    [table]
  );

  return rows.map((row) => row.COLUMN_NAME);
}

async function getPostgresColumns(client, table) {
  const result = await client.query(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = $1
     ORDER BY ordinal_position`,
    [table]
  );

  return result.rows.map((row) => row.column_name);
}

async function main() {
  let mysqlConnection;
  let pgPool;
  let pgClient;
  let transactionStarted = false;

  try {
    if (!process.env.NEON_DATABASE_URL) {
      throw new Error("NEON_DATABASE_URL missing in .env.local");
    }

    console.log("\nConnecting to MySQL...");

    mysqlConnection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || "127.0.0.1",
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || "aiinnovation_old",
      dateStrings: true,
    });

    // Read MySQL TIMESTAMP values consistently in UTC.
    await mysqlConnection.query("SET time_zone = '+00:00'");

    console.log("MySQL connected successfully.");

    console.log("\nConnecting to Neon PostgreSQL...");

    pgPool = new Pool({
      connectionString: process.env.NEON_DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 15000,
    });

    pgClient = await pgPool.connect();

    await pgClient.query("SELECT 1");

    console.log("Neon connected successfully.");

    // Check all destination tables before inserting anything.
    console.log("\nChecking Neon destination tables...");

    for (const table of TABLES) {
      const result = await pgClient.query(
        `SELECT COUNT(*)::int AS total
         FROM public.${quoteIdentifier(table)}`
      );

      const count = result.rows[0].total;

      console.log(`${table}: ${count} existing records`);

      if (count !== 0) {
        throw new Error(
          `Migration stopped: Neon table "${table}" is not empty.`
        );
      }
    }

    console.log("\nAll Neon destination tables are empty.");

    await pgClient.query("BEGIN");
    transactionStarted = true;

    let grandTotal = 0;

    for (const table of TABLES) {
      console.log(`\nMigrating table: ${table}`);

      const mysqlColumns = await getMySQLColumns(
        mysqlConnection,
        table
      );

      const pgColumns = await getPostgresColumns(
        pgClient,
        table
      );

      if (mysqlColumns.length === 0 || pgColumns.length === 0) {
        throw new Error(`Missing columns in table: ${table}`);
      }

      const missingColumns = mysqlColumns.filter(
        (column) => !pgColumns.includes(column)
      );

      const extraColumns = pgColumns.filter(
        (column) => !mysqlColumns.includes(column)
      );

      if (missingColumns.length || extraColumns.length) {
        throw new Error(
          `Column mismatch in ${table}. ` +
          `Missing in Neon: ${missingColumns.join(", ") || "none"}. ` +
          `Extra in Neon: ${extraColumns.join(", ") || "none"}.`
        );
      }

      const [rows] = await mysqlConnection.query(
        `SELECT * FROM ${quoteMySQLIdentifier(table)}`
        );

      console.log(`MySQL records found: ${rows.length}`);

      if (rows.length === 0) {
        console.log("No records to insert.");
        continue;
      }

      const columnSQL = mysqlColumns
        .map(quoteIdentifier)
        .join(", ");

      for (let start = 0; start < rows.length; start += BATCH_SIZE) {
        const batch = rows.slice(start, start + BATCH_SIZE);

        const values = [];
        const placeholders = batch.map((row, rowIndex) => {
          const rowPlaceholders = mysqlColumns.map((column, colIndex) => {
            values.push(row[column] ?? null);

            const parameterNumber =
              rowIndex * mysqlColumns.length + colIndex + 1;

            return `$${parameterNumber}`;
          });

          return `(${rowPlaceholders.join(", ")})`;
        });

        const insertSQL = `
          INSERT INTO public.${quoteIdentifier(table)}
          (${columnSQL})
          VALUES ${placeholders.join(", ")}
        `;

        await pgClient.query(insertSQL, values);

        console.log(
          `Inserted ${Math.min(start + batch.length, rows.length)} / ${rows.length}`
        );
      }

      // Reset the PostgreSQL identity sequence to the migrated IDs.
      const sequenceResult = await pgClient.query(
        `SELECT pg_get_serial_sequence($1, 'id') AS sequence_name`,
        [`public.${table}`]
      );

      const sequenceName = sequenceResult.rows[0].sequence_name;

      if (sequenceName) {
        await pgClient.query(
          `SELECT setval(
            $1::regclass,
            COALESCE(MAX(id), 1),
            COUNT(*) > 0
          )
          FROM public.${quoteIdentifier(table)}`,
          [sequenceName]
        );
      }

      const neonCountResult = await pgClient.query(
        `SELECT COUNT(*)::int AS total
         FROM public.${quoteIdentifier(table)}`
      );

      const neonCount = neonCountResult.rows[0].total;

      if (neonCount !== rows.length) {
        throw new Error(
          `Count mismatch in ${table}: MySQL ${rows.length}, Neon ${neonCount}`
        );
      }

      grandTotal += rows.length;

      console.log(
        `Completed ${table}: ${neonCount} records verified.`
      );
    }

    await pgClient.query("COMMIT");
    transactionStarted = false;

    console.log("\n==================================");
    console.log("MIGRATION COMPLETED SUCCESSFULLY");
    console.log(`Total migrated records: ${grandTotal}`);
    console.log("All 8 tables verified.");
    console.log("==================================\n");
  } catch (error) {
    if (transactionStarted && pgClient) {
      await pgClient.query("ROLLBACK");
      console.error("\nTransaction rolled back.");
    }

    console.error("\nMIGRATION FAILED:");
    console.error(error.message);

    process.exitCode = 1;
  } finally {
    if (pgClient) {
      pgClient.release();
    }

    if (pgPool) {
      await pgPool.end();
    }

    if (mysqlConnection) {
      await mysqlConnection.end();
    }
  }
}

main();
