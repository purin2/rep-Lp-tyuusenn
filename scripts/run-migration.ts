import postgres from "postgres";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	throw new Error("DATABASE_URL is not set");
}

const sql = postgres(connectionString);

async function runMigration() {
	console.log("Running migration...");

	try {
		// Create enum types if they don't exist
		await sql`
			DO $$ BEGIN
				CREATE TYPE "email_status" AS ENUM('not_sent', 'sent', 'failed');
			EXCEPTION
				WHEN duplicate_object THEN null;
			END $$;
		`;
		console.log("✓ Created email_status enum (or already exists)");

		await sql`
			DO $$ BEGIN
				CREATE TYPE "gender" AS ENUM('male', 'female', 'other', 'prefer_not_to_say');
			EXCEPTION
				WHEN duplicate_object THEN null;
			END $$;
		`;
		console.log("✓ Created gender enum (or already exists)");

		// Add columns if they don't exist
		const columns = [
			{ name: "age", type: "integer" },
			{ name: "gender", type: "gender" },
			{ name: "phone", type: "varchar(20)" },
			{ name: "basic_info_submitted_at", type: "timestamp with time zone" },
			{ name: "career", type: "text" },
			{ name: "notes", type: "text" },
			{ name: "source_url", type: "varchar(500)" },
			{ name: "email_status", type: "email_status DEFAULT 'not_sent' NOT NULL" },
			{ name: "email_sent_at", type: "timestamp with time zone" },
		];

		for (const col of columns) {
			try {
				await sql.unsafe(`ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "${col.name}" ${col.type}`);
				console.log(`✓ Added column ${col.name}`);
			} catch (e) {
				console.log(`- Column ${col.name} might already exist or failed:`, e);
			}
		}

		console.log("\n✅ Migration completed successfully!");
	} catch (error) {
		console.error("Migration failed:", error);
		throw error;
	} finally {
		await sql.end();
	}
}

runMigration();
