"use server"

import { db } from "@/db"
import { auditMateriality, fiscalYears } from "@/db/schema"
import { eq, and, desc } from "drizzle-orm"
import { revalidatePath } from "next/cache"

export async function getFiscalYears(clientId: string) {
  return db
    .select()
    .from(fiscalYears)
    .where(eq(fiscalYears.clientId, clientId))
    .orderBy(desc(fiscalYears.year))
}

export async function getAuditMateriality(clientId: string, fiscalYearId: string) {
  const [result] = await db
    .select()
    .from(auditMateriality)
    .where(
      and(
        eq(auditMateriality.clientId, clientId),
        eq(auditMateriality.fiscalYearId, fiscalYearId)
      )
    )
    .limit(1)

  return result ?? null
}

type SaveMaterialityInput = {
  clientId: string
  fiscalYearId: string
  materialityBase: string
  performanceMateriality: string
  trivialThreshold: string
}

export async function saveAuditMateriality(input: SaveMaterialityInput) {
  const { clientId, fiscalYearId, materialityBase, performanceMateriality, trivialThreshold } = input

  // Check if record already exists
  const existing = await getAuditMateriality(clientId, fiscalYearId)

  if (existing) {
    // Update existing record
    await db
      .update(auditMateriality)
      .set({
        materialityBase: materialityBase || null,
        performanceMateriality: performanceMateriality || null,
        trivialThreshold: trivialThreshold || null,
        updatedAt: new Date(),
      })
      .where(eq(auditMateriality.id, existing.id))
  } else {
    // Insert new record
    await db.insert(auditMateriality).values({
      clientId,
      fiscalYearId,
      materialityBase: materialityBase || null,
      performanceMateriality: performanceMateriality || null,
      trivialThreshold: trivialThreshold || null,
    })
  }

  revalidatePath("/audit-settings")
  return { success: true }
}
