"use server"

import { db } from "@/db"
import { documentUploads, fiscalYears } from "@/db/schema"
import { getUser } from "@/lib/auth"
import { eq, and, desc } from "drizzle-orm"

type DocumentType = "monthly_trend" | "journal" | "trial_balance" | "subsidiary"

// Helper to ensure fiscal year exists
async function ensureFiscalYear(clientId: string, year: number) {
  const existing = await db
    .select()
    .from(fiscalYears)
    .where(and(eq(fiscalYears.clientId, clientId), eq(fiscalYears.year, year)))
    .limit(1)

  if (existing.length > 0) {
    return existing[0]
  }

  // Create new fiscal year (assuming calendar year for now)
  const [newFiscalYear] = await db
    .insert(fiscalYears)
    .values({
      clientId,
      year,
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
    })
    .returning()

  return newFiscalYear
}

// Record upload and trigger async processing
export async function recordUpload(
  clientId: string,
  fiscalYear: number,
  documentType: DocumentType,
  fileName: string,
  fileSize: number,
  storagePath: string
): Promise<{ success: boolean; uploadId?: string; error?: string }> {
  try {
    const user = await getUser()
    if (!user) {
      return { success: false, error: "認証が必要です" }
    }

    // Ensure fiscal year exists
    const fiscalYearRecord = await ensureFiscalYear(clientId, fiscalYear)

    // Record upload with pending status
    const [upload] = await db
      .insert(documentUploads)
      .values({
        clientId,
        fiscalYearId: fiscalYearRecord.id,
        documentType,
        fileName,
        fileSize,
        storagePath,
        processingStatus: "pending",
        uploadedBy: user.id,
      })
      .returning()

    // Trigger Edge Function asynchronously
    triggerProcessing(upload.id).catch((err) => {
      console.error("Failed to trigger processing:", err)
    })

    return { success: true, uploadId: upload.id }
  } catch (error) {
    console.error("Record upload error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "アップロード記録に失敗しました",
    }
  }
}

// Trigger Edge Function for processing
async function triggerProcessing(uploadId: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured")
    return
  }

  const functionUrl = `${supabaseUrl}/functions/v1/process-upload`

  try {
    const response = await fetch(functionUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": serviceRoleKey,
        "Authorization": `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({ uploadId }),
    })

    if (!response.ok) {
      console.error("Edge function error:", await response.text())
    }
  } catch (error) {
    console.error("Failed to call edge function:", error)
  }
}

// Get fiscal years for a client
export async function getFiscalYears(clientId: string) {
  return db
    .select()
    .from(fiscalYears)
    .where(eq(fiscalYears.clientId, clientId))
    .orderBy(desc(fiscalYears.year))
}

// Get upload history with processing status
export async function getUploadHistory(clientId: string, fiscalYearId?: string) {
  const conditions = [eq(documentUploads.clientId, clientId)]
  if (fiscalYearId) {
    conditions.push(eq(documentUploads.fiscalYearId, fiscalYearId))
  }

  return db
    .select()
    .from(documentUploads)
    .where(and(...conditions))
    .orderBy(desc(documentUploads.createdAt))
}

// Get upload status
export async function getUploadStatus(uploadId: string) {
  const [upload] = await db
    .select()
    .from(documentUploads)
    .where(eq(documentUploads.id, uploadId))
    .limit(1)

  return upload || null
}
