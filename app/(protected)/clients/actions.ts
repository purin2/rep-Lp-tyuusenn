"use server"

import { db } from "@/db"
import { clients } from "@/db/schema"
import { getUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function getClients() {
  return db.select().from(clients).orderBy(clients.name)
}

export async function createClient(formData: FormData) {
  const user = await getUser()
  if (!user) {
    return { error: "認証が必要です" }
  }

  const name = formData.get("name") as string
  const fiscalYearEndMonth = parseInt(formData.get("fiscalYearEndMonth") as string, 10)
  const auditType = formData.get("auditType") as "companies_act" | "fiel"

  if (!name || !fiscalYearEndMonth || !auditType) {
    return { error: "すべての項目を入力してください" }
  }

  if (fiscalYearEndMonth < 1 || fiscalYearEndMonth > 12) {
    return { error: "決算月は1〜12で入力してください" }
  }

  const [newClient] = await db
    .insert(clients)
    .values({
      name,
      fiscalYearEndMonth,
      auditType,
      createdBy: user.id,
    })
    .returning()

  revalidatePath("/dashboard")
  revalidatePath("/clients")

  return { success: true, client: newClient }
}
