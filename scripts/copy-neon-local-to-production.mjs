
import dotenv from "dotenv";
import path from "path";
import { Pool } from "pg";

dotenv.config({
  path: path.resolve(process.cwd(), ".env.local"),
});

const sourceUrl = process.env.NEON_DATABASE_URL;
const targetUrl = process.env.NEON_PRODUCTION_DATABASE_URL;

if (!sourceUrl || !targetUrl) {
  throw new Error("Both Neon connection strings are required.");
}

if (sourceUrl === targetUrl) {
  throw new Error("Source and Production URLs must be different.");
}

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

const sourcePool = new Pool({
  connectionString: sourceUrl,
  max: 1,
});

const targetPool = new Pool({
  connectionString: targetUrl,
  max: 1,
});

const quoteIdentifier = (value) =>
  `"${value.replace(/"/g, '""')}"`;

async function main() {
  const source = await sourcePool.connect();
  const target = await targetPool.connect();

  try {
    console.log("\nChecking source and production databases...\n");

    const sourceInfo = await source.query(
      "SELECT current_database() AS database, current_schema() AS schema"
    );

    const targetInfo = await target.query(
      "SELECT current_database() AS database, current_schema() AS schema"
    );

    console.log("SOURCE:", sourceInfo.rows[0]);
    console.log("PRODUCTION:", targetInfo.rows[0]);

    const sourceHost = new URL(sourceUrl).hostname;
    const targetHost = new URL(targetUrl).hostname;

    if (!sourceHost.includes("ep-lively-math-")) {
       throw new Error("Unexpected source branch. Expected local-testing.");
    }

    if (!targetHost.includes("ep-polished-glitter-")) {
        throw new Error("Unexpected target branch. Expected production.");
    }

    if (sourceHost === targetHost) {
      throw new Error("Source and Production hosts must be different.");
    }

    await target.query("BEGIN");

    // Lock target tables to prevent concurrent modifications.
    await target.query(
      `LOCK TABLE ${TABLES.map(
        (table) => `public.${quoteIdentifier(table)}`
      ).join(", ")} IN ACCESS EXCLUSIVE MODE`
    );

    // Confirm all target tables are empty.
    for (const table of TABLES) {
      const result = await target.query(
        `SELECT COUNT(*)::int AS total FROM public.${quoteIdentifier(table)}`
      );

      const count = result.rows[0].total;

      console.log(`PRODUCTION ${table}: ${count} records`);

      if (count !== 0) {
        throw new Error(
          `Production table ${table} is not empty. Transfer stopped.`
        );
      }
    }

    console.log("\nProduction tables are empty. Starting transfer...\n");

    const summary = [];

    for (const table of TABLES) {
      console.log(`Reading source table: ${table}`);

      const sourceResult = await source.query(
        `SELECT * FROM public.${quoteIdentifier(table)} ORDER BY id ASC`
      );

      const columns = sourceResult.fields.map((field) => field.name);
      const rows = sourceResult.rows;

      const targetColumnsResult = await target.query(
        `SELECT column_name
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = $1
         ORDER BY ordinal_position`,
        [table]
      );

      const targetColumns = targetColumnsResult.rows.map(
        (row) => row.column_name
      );

      if (
        columns.length !== targetColumns.length ||
        columns.some((column, index) => column !== targetColumns[index])
      ) {
        throw new Error(
          `Column mismatch detected in ${table}. Transfer stopped.`
        );
      }

      if (rows.length > 0) {
        const columnSql = columns.map(quoteIdentifier).join(", ");
        const batchSize = 100;

        for (let start = 0; start < rows.length; start += batchSize) {
          const batch = rows.slice(start, start + batchSize);
          const values = [];
          const placeholders = [];

          batch.forEach((row, rowIndex) => {
            const rowPlaceholders = columns.map((column, columnIndex) => {
              values.push(row[column]);
              return `$${values.length}`;
            });

            placeholders.push(`(${rowPlaceholders.join(", ")})`);
          });

          await target.query(
            `INSERT INTO public.${quoteIdentifier(table)}
             (${columnSql})
             VALUES ${placeholders.join(", ")}`,
            values
          );
        }
      }

      // Reset the identity sequence to the imported maximum ID.
      await target.query(
        `SELECT setval(
          pg_get_serial_sequence($1, 'id'),
          COALESCE(MAX(id), 1),
          COUNT(*) > 0
        )
        FROM public.${quoteIdentifier(table)}`,
        [`public.${table}`]
      );

      const targetCountResult = await target.query(
        `SELECT COUNT(*)::int AS total
         FROM public.${quoteIdentifier(table)}`
      );

      const targetCount = targetCountResult.rows[0].total;

      if (targetCount !== rows.length) {
        throw new Error(
          `Record count mismatch in ${table}: source=${rows.length}, production=${targetCount}`
        );
      }

      summary.push({
        table,
        records: rows.length,
      });

      console.log(`Completed ${table}: ${rows.length} records\n`);
    }

    await target.query("COMMIT");

    console.log("\n==================================");
    console.log("DATA TRANSFER SUCCESSFUL");
    console.log("==================================");

    console.table(summary);

    console.log(
      "Total records transferred:",
      summary.reduce((total, item) => total + item.records, 0)
    );
  } catch (error) {
    await target.query("ROLLBACK");
    throw error;
  } finally {
    source.release();
    target.release();
  }
}

main()
  .catch((error) => {
    console.error("\nDATA TRANSFER FAILED:");
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await sourcePool.end();
    await targetPool.end();
  });
