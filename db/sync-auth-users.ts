import { config } from "dotenv"
import postgres from "postgres"

config({ path: ".env.local" })

const sql = postgres(process.env.DATABASE_URL!, {
  ssl: "require",
})

async function syncAuthUsers() {
  console.log("Syncing auth users to users table...")

  // Get all auth users that don't have a corresponding users record
  const result = await sql`
    INSERT INTO public.users (id, email, name, role)
    SELECT
      au.id,
      au.email,
      COALESCE(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1)),
      'user'
    FROM auth.users au
    WHERE NOT EXISTS (
      SELECT 1 FROM public.users u WHERE u.id = au.id
    )
    RETURNING id, email
  `

  console.log(`Synced ${result.length} users:`)
  result.forEach((user) => console.log(`  - ${user.email}`))

  await sql.end()
}

syncAuthUsers().catch(console.error)
