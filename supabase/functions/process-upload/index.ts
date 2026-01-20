// @ts-nocheck
// Supabase Edge Function for processing uploaded accounting documents
// Deno runtime

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4"
import * as XLSX from "https://cdn.sheetjs.com/xlsx-0.20.1/package/xlsx.mjs"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

interface RequestBody {
  uploadId: string
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { uploadId }: RequestBody = await req.json()

    if (!uploadId) {
      return new Response(
        JSON.stringify({ error: "uploadId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    // Get upload record
    const { data: upload, error: uploadError } = await supabase
      .from("document_uploads")
      .select("*")
      .eq("id", uploadId)
      .single()

    if (uploadError || !upload) {
      return new Response(
        JSON.stringify({ error: "Upload not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    // Update status to processing
    await supabase
      .from("document_uploads")
      .update({ processing_status: "processing" })
      .eq("id", uploadId)

    // Download file from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("uploads")
      .download(upload.storage_path)

    if (downloadError || !fileData) {
      await supabase
        .from("document_uploads")
        .update({
          processing_status: "error",
          error_message: `Failed to download file: ${downloadError?.message}`,
        })
        .eq("id", uploadId)

      return new Response(
        JSON.stringify({ error: "Failed to download file" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    // Parse Excel file
    const arrayBuffer = await fileData.arrayBuffer()
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: "array" })

    let recordCount = 0

    try {
      switch (upload.document_type) {
        case "monthly_trend":
          recordCount = await processMonthlyTrend(supabase, upload, workbook)
          break
        case "journal":
          recordCount = await processJournal(supabase, upload, workbook)
          break
        case "trial_balance":
          recordCount = await processTrialBalance(supabase, upload, workbook)
          break
        case "subsidiary":
          recordCount = await processSubsidiary(supabase, upload, workbook)
          break
      }

      // Update status to completed
      await supabase
        .from("document_uploads")
        .update({
          processing_status: "completed",
          record_count: recordCount,
          processed_at: new Date().toISOString(),
        })
        .eq("id", uploadId)

      return new Response(
        JSON.stringify({ success: true, recordCount }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    } catch (processError) {
      await supabase
        .from("document_uploads")
        .update({
          processing_status: "error",
          error_message: processError instanceof Error ? processError.message : "Processing failed",
        })
        .eq("id", uploadId)

      return new Response(
        JSON.stringify({ error: "Processing failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    )
  }
})

// Determine account type from sheet name and account name
function determineAccountType(sheetName: string, accountName: string): string | null {
  // 損益計算書: revenue or expense
  if (sheetName === "損益計算書") {
    // 収益系のキーワード
    if (accountName.includes("売上") || accountName.includes("収益") || accountName.includes("収入") ||
        accountName.includes("受取") || accountName.includes("営業外収益") || accountName === "売上高") {
      return "revenue"
    }
    return "expense"
  }

  // 製造原価報告書: expense
  if (sheetName === "製造原価報告書") {
    return "expense"
  }

  // 貸借対照表: asset, liability, or equity
  if (sheetName === "貸借対照表") {
    // 純資産系のキーワード
    if (accountName.includes("資本") || accountName.includes("剰余金") || accountName.includes("株主") ||
        accountName.includes("純資産") || accountName.includes("自己株式") || accountName.includes("評価差額")) {
      return "equity"
    }
    // 負債系のキーワード
    if (accountName.includes("負債") || accountName.includes("買掛") || accountName.includes("未払") ||
        accountName.includes("借入") || accountName.includes("引当金") || accountName.includes("預り") ||
        accountName.includes("前受") || accountName.includes("支払手形") || accountName.includes("社債") ||
        accountName.includes("繰延税金負債")) {
      return "liability"
    }
    // それ以外は資産
    return "asset"
  }

  return null
}

// Parse monthly trend (月次推移表)
async function processMonthlyTrend(supabase: any, upload: any, workbook: any) {
  let recordCount = 0
  // シート順序: BS→PL→製造原価 (F/Sの順序)
  const sheets = [
    { name: "貸借対照表", baseOrder: 0 },
    { name: "損益計算書", baseOrder: 10000 },
    { name: "製造原価報告書", baseOrder: 20000 },
  ]

  for (const sheetInfo of sheets) {
    const sheet = workbook.Sheets[sheetInfo.name]
    if (!sheet) continue

    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" })
    if (data.length < 10) continue

    // Header row is typically row 9 (index 8)
    const headerRow = data[8] as string[]
    const monthColumns: { month: number; balanceCol: number; occurrenceCol: number }[] = []

    for (let i = 0; i < headerRow.length; i++) {
      const header = String(headerRow[i] || "")
      const monthMatch = header.match(/(\d{1,2})月/)
      if (monthMatch) {
        const month = parseInt(monthMatch[1])
        // Balance column is current, occurrence might be next
        monthColumns.push({
          month,
          balanceCol: i,
          occurrenceCol: i + 1 < headerRow.length ? i + 1 : i,
        })
      }
    }

    // Process data rows (starting from row 10, index 9)
    let displayOrder = sheetInfo.baseOrder
    for (let rowIdx = 9; rowIdx < data.length; rowIdx++) {
      const row = data[rowIdx] as any[]
      const accountName = String(row[0] || "").trim()
      if (!accountName || accountName === "") continue

      // Determine account type from sheet and account name
      const accountType = determineAccountType(sheetInfo.name, accountName)

      for (const monthCol of monthColumns) {
        const balance = parseFloat(String(row[monthCol.balanceCol] || "0").replace(/,/g, "")) || 0
        const occurrence = parseFloat(String(row[monthCol.occurrenceCol] || "0").replace(/,/g, "")) || 0

        await supabase.from("account_balances").insert({
          client_id: upload.client_id,
          fiscal_year_id: upload.fiscal_year_id,
          account_code: "",
          account_name: accountName,
          account_type: accountType,
          display_order: displayOrder,
          month: monthCol.month,
          debit_amount: occurrence > 0 ? String(occurrence) : "0",
          credit_amount: occurrence < 0 ? String(Math.abs(occurrence)) : "0",
          balance: String(balance),
        })
        recordCount++
      }
      displayOrder++
    }
  }

  return recordCount
}

// Parse journal entries (仕訳帳)
async function processJournal(supabase: any, upload: any, workbook: any) {
  let recordCount = 0
  const sheetName = workbook.SheetNames[0]
  const sheet = workbook.Sheets[sheetName]
  if (!sheet) return 0

  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" })

  // Find header row and column mappings
  let headerRowIdx = 0
  for (let i = 0; i < Math.min(10, data.length); i++) {
    const row = data[i] as string[]
    if (row.some((cell) => String(cell).includes("伝票") || String(cell).includes("日付"))) {
      headerRowIdx = i
      break
    }
  }

  const headerRow = data[headerRowIdx] as string[]
  const colMap: Record<string, number> = {}
  headerRow.forEach((cell, idx) => {
    const cellStr = String(cell || "")
    if (cellStr.includes("日付") || cellStr.includes("年月日")) colMap.date = idx
    if (cellStr.includes("伝票") && cellStr.includes("番号")) colMap.entryNumber = idx
    if (cellStr.includes("借方") && cellStr.includes("科目") && cellStr.includes("コード")) colMap.debitAccountCode = idx
    if (cellStr.includes("借方") && cellStr.includes("科目") && !cellStr.includes("コード") && !cellStr.includes("補助")) colMap.debitAccountName = idx
    if (cellStr.includes("貸方") && cellStr.includes("科目") && cellStr.includes("コード")) colMap.creditAccountCode = idx
    if (cellStr.includes("貸方") && cellStr.includes("科目") && !cellStr.includes("コード") && !cellStr.includes("補助")) colMap.creditAccountName = idx
    if (cellStr.includes("借方") && cellStr.includes("金額")) colMap.debitAmount = idx
    if (cellStr.includes("貸方") && cellStr.includes("金額")) colMap.creditAmount = idx
    if (cellStr.includes("摘要")) colMap.description = idx
  })

  // Process data rows
  for (let i = headerRowIdx + 1; i < data.length; i++) {
    const row = data[i] as any[]

    // Parse date (Excel serial date or string)
    let entryDate = ""
    const dateVal = row[colMap.date]
    if (typeof dateVal === "number") {
      // Excel serial date
      const date = new Date((dateVal - 25569) * 86400 * 1000)
      entryDate = date.toISOString().split("T")[0]
    } else if (dateVal) {
      entryDate = String(dateVal)
    }

    if (!entryDate) continue

    const entryNumber = String(row[colMap.entryNumber] || "")
    const description = String(row[colMap.description] || "")

    // Debit entry
    const debitCode = String(row[colMap.debitAccountCode] || "")
    const debitName = String(row[colMap.debitAccountName] || "")
    const debitAmount = parseFloat(String(row[colMap.debitAmount] || "0").replace(/,/g, "")) || 0

    if (debitCode && debitAmount > 0) {
      await supabase.from("journal_entries").insert({
        client_id: upload.client_id,
        fiscal_year_id: upload.fiscal_year_id,
        entry_date: entryDate,
        entry_number: entryNumber,
        account_code: debitCode,
        account_name: debitName,
        debit_amount: String(debitAmount),
        credit_amount: "0",
        description,
      })
      recordCount++
    }

    // Credit entry
    const creditCode = String(row[colMap.creditAccountCode] || "")
    const creditName = String(row[colMap.creditAccountName] || "")
    const creditAmount = parseFloat(String(row[colMap.creditAmount] || "0").replace(/,/g, "")) || 0

    if (creditCode && creditAmount > 0) {
      await supabase.from("journal_entries").insert({
        client_id: upload.client_id,
        fiscal_year_id: upload.fiscal_year_id,
        entry_date: entryDate,
        entry_number: entryNumber,
        account_code: creditCode,
        account_name: creditName,
        debit_amount: "0",
        credit_amount: String(creditAmount),
        description,
      })
      recordCount++
    }
  }

  return recordCount
}

// Parse trial balance (試算表)
async function processTrialBalance(supabase: any, upload: any, workbook: any) {
  let recordCount = 0

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    if (!sheet) continue

    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" })

    // Find header row (typically row 7, index 6)
    let headerRowIdx = 6
    for (let i = 0; i < Math.min(15, data.length); i++) {
      const row = data[i] as string[]
      if (row.some((cell) => String(cell).includes("コード") || String(cell).includes("科目名"))) {
        headerRowIdx = i
        break
      }
    }

    const headerRow = data[headerRowIdx] as string[]
    const colMap: Record<string, number> = {}
    headerRow.forEach((cell, idx) => {
      const cellStr = String(cell || "")
      if (cellStr.includes("コード")) colMap.code = idx
      if (cellStr.includes("科目名") || cellStr === "科目") colMap.name = idx
      if (cellStr.includes("借方")) colMap.debit = idx
      if (cellStr.includes("貸方")) colMap.credit = idx
      if (cellStr.includes("残高")) colMap.balance = idx
    })

    // Process data rows
    for (let i = headerRowIdx + 1; i < data.length; i++) {
      const row = data[i] as any[]
      const accountCode = String(row[colMap.code] || "").trim()
      const accountName = String(row[colMap.name] || "").trim()

      if (!accountCode || !accountName) continue

      const debitAmount = parseFloat(String(row[colMap.debit] || "0").replace(/,/g, "")) || 0
      const creditAmount = parseFloat(String(row[colMap.credit] || "0").replace(/,/g, "")) || 0
      const balance = parseFloat(String(row[colMap.balance] || "0").replace(/,/g, "")) || 0

      await supabase.from("account_balances").insert({
        client_id: upload.client_id,
        fiscal_year_id: upload.fiscal_year_id,
        account_code: accountCode,
        account_name: accountName,
        month: 0, // 0 = trial balance total
        debit_amount: String(debitAmount),
        credit_amount: String(creditAmount),
        balance: String(balance),
      })
      recordCount++
    }
  }

  return recordCount
}

// Parse subsidiary accounts (補助科目内訳書)
async function processSubsidiary(supabase: any, upload: any, workbook: any) {
  let recordCount = 0
  const sheetName = workbook.SheetNames[0]
  const sheet = workbook.Sheets[sheetName]
  if (!sheet) return 0

  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" })

  // Find header row - look for row that has both "勘定科目コード" AND "補助科目コード"
  let headerRowIdx = 6
  for (let i = 0; i < Math.min(15, data.length); i++) {
    const row = data[i] as string[]
    const rowStr = row.map(c => String(c)).join(",")
    // Header row should have both 勘定科目コード and 補助科目コード columns
    if (rowStr.includes("勘定科目コード") && rowStr.includes("補助科目コード")) {
      headerRowIdx = i
      break
    }
  }

  const headerRow = data[headerRowIdx] as string[]
  const colMap: Record<string, number> = {}
  headerRow.forEach((cell, idx) => {
    const cellStr = String(cell || "")
    // 勘定科目コード (not 補助科目コード)
    if (cellStr === "勘定科目コード") colMap.accountCode = idx
    // 勘定科目名 (not 補助科目名)
    if (cellStr === "勘定科目名") colMap.accountName = idx
    // 補助科目コード
    if (cellStr === "補助科目コード") colMap.subAccountCode = idx
    // 補助科目名
    if (cellStr === "補助科目名") colMap.subAccountName = idx
    // 残高 (last column named 残高, not 繰越残高)
    if (cellStr === "残高") colMap.balance = idx
  })

  // Process data rows
  for (let i = headerRowIdx + 1; i < data.length; i++) {
    const row = data[i] as any[]
    const accountCode = String(row[colMap.accountCode] || "").trim()
    const accountName = String(row[colMap.accountName] || "").trim()
    const subAccountCode = String(row[colMap.subAccountCode] || "").trim()
    const subAccountName = String(row[colMap.subAccountName] || "").trim()

    if (!accountCode || !subAccountCode) continue

    const balance = parseFloat(String(row[colMap.balance] || "0").replace(/,/g, "")) || 0

    await supabase.from("subsidiary_accounts").insert({
      client_id: upload.client_id,
      fiscal_year_id: upload.fiscal_year_id,
      account_code: accountCode,
      account_name: accountName,
      sub_account_code: subAccountCode,
      sub_account_name: subAccountName,
      balance: String(balance),
    })
    recordCount++
  }

  return recordCount
}
