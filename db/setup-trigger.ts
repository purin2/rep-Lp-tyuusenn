import { config } from "dotenv"
import postgres from "postgres"

config({ path: ".env.local" })

const sql = postgres(process.env.DATABASE_URL!, {
  ssl: "require",
})

async function setupTrigger() {
  console.log("Setting up auth trigger...")

  await sql`
    CREATE OR REPLACE FUNCTION public.handle_new_user()
    RETURNS TRIGGER
    LANGUAGE plpgsql
    SECURITY DEFINER SET search_path = ''
    AS $$
    BEGIN
      INSERT INTO public.users (id, email, name, role)
      VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        'user'
      );
      RETURN NEW;
    END;
    $$
  `

  await sql`
    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users
  `

  await sql`
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user()
  `

  console.log("Trigger setup complete!")
  await sql.end()
}

setupTrigger().catch(console.error)
