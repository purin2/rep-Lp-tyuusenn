import postgres from "postgres";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }

  console.log("Connecting to database...");
  const sql = postgres(databaseUrl, { ssl: "require" });

  try {
    // Check if column exists first
    const result = await sql`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'candidates' AND column_name = 'auto_submitted'
    `;

    if (result.length > 0) {
      console.log("Column 'auto_submitted' already exists, skipping.");
    } else {
      await sql`
        ALTER TABLE candidates
        ADD COLUMN auto_submitted boolean DEFAULT false NOT NULL
      `;
      console.log("Column 'auto_submitted' added successfully!");
    }
  } catch (error: unknown) {
    const err = error as Error;
    console.error("Migration error:", err.message);
  } finally {
    await sql.end();
    console.log("Connection closed.");
  }
}

main();
