import { NextRequest, NextResponse } from "next/server"
import { db } from "@/db"
import { clients, fiscalYears, accountBalances, subsidiaryAccounts, auditMateriality } from "@/db/schema"
import { eq, and, sql, desc } from "drizzle-orm"
import type { PaperContext } from "@/lib/excel/common"
import {
  generateProcedureSheet,
  generateLeadSheet,
  generateDepositAnalysis,
  generateForeignCurrencySheet,
  generateSimpleCFSheet,
  generateConfirmationSheet,
  type DepositBalance,
  type AccountBalance,
  type CFItem,
  type ConfirmationData,
} from "@/lib/excel/cash-papers"
import {
  generateARProcedureSheet,
  generateARLeadSheet,
  generateARAnalysis,
  generateARConfirmationSheet,
  generateRelatedPartyARConfirmationSheet,
  type ARBalance,
  type ARConfirmationData,
} from "@/lib/excel/ar-papers"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const paperId = searchParams.get("paperId")
    const clientId = searchParams.get("clientId")
    const fiscalYearId = searchParams.get("fiscalYearId")
    const clientName = searchParams.get("clientName")
    const fiscalYear = Number(searchParams.get("fiscalYear"))

    if (!paperId || !clientId || !fiscalYearId || !clientName) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
    }

    // 監査重要性を取得
    const materiality = await db
      .select()
      .from(auditMateriality)
      .where(
        and(eq(auditMateriality.clientId, clientId), eq(auditMateriality.fiscalYearId, fiscalYearId))
      )
      .limit(1)

    const materialityData = materiality[0]

    // 期番号を計算（簡易的に会計年度から推定）
    const fiscalPeriod = await calculateFiscalPeriod(clientId, fiscalYear)

    // PaperContextを作成
    const ctx: PaperContext = {
      clientName,
      fiscalYear,
      fiscalPeriod,
      paperId,
      paperName: getPaperName(paperId),
      materialityBase: materialityData?.materialityBase
        ? Number(materialityData.materialityBase)
        : undefined,
      performanceMateriality: materialityData?.performanceMateriality
        ? Number(materialityData.performanceMateriality)
        : undefined,
      trivialThreshold: materialityData?.trivialThreshold
        ? Number(materialityData.trivialThreshold)
        : undefined,
    }

    // 調書IDに応じてExcelを生成
    let buffer: Buffer

    switch (paperId) {
      // 現金預金
      case "a-1-0":
        buffer = await generateProcedureSheet(ctx)
        break
      case "a-1-1":
        const cashBalances = await getCashBalances(clientId, fiscalYearId)
        buffer = await generateLeadSheet(ctx, cashBalances)
        break
      case "a-1-2":
        const depositBalances = await getDepositBalances(clientId, fiscalYearId)
        buffer = await generateDepositAnalysis(ctx, depositBalances)
        break
      case "a-1-3":
        const foreignDeposits = await getForeignCurrencyDeposits(clientId, fiscalYearId)
        const exchangeRates = { "US$": 149.58 } // TODO: 実際のレートを取得
        buffer = await generateForeignCurrencySheet(ctx, foreignDeposits, exchangeRates)
        break
      case "a-1-4":
        const cfItems = await getCFItems(clientId, fiscalYearId)
        buffer = await generateSimpleCFSheet(ctx, cfItems)
        break
      case "a-1-5":
        const confirmations = await getBankConfirmations(clientId, fiscalYearId)
        buffer = await generateConfirmationSheet(ctx, confirmations)
        break

      // 売掛金
      case "a-2-0":
        buffer = await generateARProcedureSheet(ctx)
        break
      case "a-2-1":
        const arBalances = await getARBalances(clientId, fiscalYearId)
        buffer = await generateARLeadSheet(ctx, arBalances)
        break
      case "a-2-2":
        const arAnalysisData = await getARBalances(clientId, fiscalYearId)
        buffer = await generateARAnalysis(ctx, arAnalysisData)
        break
      case "a-2-3":
        const arConfirmations = await getARConfirmations(clientId, fiscalYearId)
        buffer = await generateARConfirmationSheet(ctx, arConfirmations)
        break
      case "a-2-4":
        const relatedARConfirmations = await getRelatedPartyARConfirmations(clientId, fiscalYearId)
        buffer = await generateRelatedPartyARConfirmationSheet(ctx, relatedARConfirmations)
        break

      default:
        return NextResponse.json({ error: "Unknown paper ID" }, { status: 400 })
    }

    // ファイル名を生成
    const fileName = `${clientName} ${paperId} ${ctx.paperName}.xlsx`

    // BufferをUint8Arrayに変換してレスポンスを返す
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
      },
    })
  } catch (error) {
    console.error("Download error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// 調書名を取得
function getPaperName(paperId: string): string {
  const names: Record<string, string> = {
    "a-1-0": "現金及び預金 手続書",
    "a-1-1": "現金及び預金 リード",
    "a-1-2": "預金の増減",
    "a-1-3": "外貨預金換算の検討",
    "a-1-4": "簡易CF分析",
    "a-1-5": "預金の確認手続",
    "a-2-0": "売掛金 手続書",
    "a-2-1": "売掛金 リード",
    "a-2-2": "売掛金増減分析",
    "a-2-3": "売掛金実在性の検討",
    "a-2-4": "関係会社売掛金実在性の検討",
  }
  return names[paperId] || "調書"
}

// 期番号を計算
async function calculateFiscalPeriod(clientId: string, fiscalYear: number): Promise<number> {
  const allFiscalYears = await db
    .select()
    .from(fiscalYears)
    .where(eq(fiscalYears.clientId, clientId))
    .orderBy(fiscalYears.year)

  const index = allFiscalYears.findIndex((fy) => fy.year === fiscalYear)
  return index >= 0 ? index + 1 : 1
}

// 現金預金残高を取得
async function getCashBalances(
  clientId: string,
  fiscalYearId: string
): Promise<AccountBalance[]> {
  // 当期の残高を取得（月=決算月を期末残高とする）
  const currentBalances = await db
    .select()
    .from(accountBalances)
    .where(
      and(
        eq(accountBalances.clientId, clientId),
        eq(accountBalances.fiscalYearId, fiscalYearId),
        sql`${accountBalances.accountName} LIKE '%預金%' OR ${accountBalances.accountName} LIKE '%現金%'`
      )
    )
    .orderBy(accountBalances.displayOrder)

  // 前期のfiscalYearIdを取得
  const currentFY = await db
    .select()
    .from(fiscalYears)
    .where(eq(fiscalYears.id, fiscalYearId))
    .limit(1)

  let priorBalances: typeof currentBalances = []
  if (currentFY[0]) {
    const priorFY = await db
      .select()
      .from(fiscalYears)
      .where(
        and(
          eq(fiscalYears.clientId, clientId),
          sql`${fiscalYears.year} = ${currentFY[0].year - 1}`
        )
      )
      .limit(1)

    if (priorFY[0]) {
      priorBalances = await db
        .select()
        .from(accountBalances)
        .where(
          and(
            eq(accountBalances.clientId, clientId),
            eq(accountBalances.fiscalYearId, priorFY[0].id),
            sql`${accountBalances.accountName} LIKE '%預金%' OR ${accountBalances.accountName} LIKE '%現金%'`
          )
        )
    }
  }

  // 科目コードごとに集計
  const balanceMap = new Map<string, AccountBalance>()

  // 当期データを先に追加
  currentBalances.forEach((b) => {
    balanceMap.set(b.accountCode, {
      accountCode: b.accountCode,
      accountName: b.accountName,
      priorBalance: 0,
      currentBalance: Number(b.balance || 0),
    })
  })

  // 前期データを追加
  priorBalances.forEach((b) => {
    const existing = balanceMap.get(b.accountCode)
    if (existing) {
      existing.priorBalance = Number(b.balance || 0)
    } else {
      balanceMap.set(b.accountCode, {
        accountCode: b.accountCode,
        accountName: b.accountName,
        priorBalance: Number(b.balance || 0),
        currentBalance: 0,
      })
    }
  })

  return Array.from(balanceMap.values())
}

// 預金内訳を取得
async function getDepositBalances(
  clientId: string,
  fiscalYearId: string
): Promise<DepositBalance[]> {
  // 補助科目内訳から預金を取得
  const subsidiaries = await db
    .select()
    .from(subsidiaryAccounts)
    .where(
      and(
        eq(subsidiaryAccounts.clientId, clientId),
        eq(subsidiaryAccounts.fiscalYearId, fiscalYearId),
        sql`${subsidiaryAccounts.accountName} LIKE '%預金%'`
      )
    )

  // サンプルデータを返す（実際のデータがない場合）
  if (subsidiaries.length === 0) {
    return [
      {
        bank: "みずほ銀行",
        branch: "飯田橋支店",
        accountType: "普通預金",
        priorBalance: 121592111,
        currentBalance: 354106580,
        purpose: "メイン口座",
        comment: "重要な増減なし",
      },
      {
        bank: "三菱東京UFJ銀行",
        branch: "神田支店",
        accountType: "普通預金",
        priorBalance: 22118894,
        currentBalance: 18991728,
        comment: "重要な増減なし",
      },
    ]
  }

  return subsidiaries.map((s) => ({
    bank: s.subAccountName.split(" ")[0] || "",
    branch: s.subAccountName.split(" ")[1] || "",
    accountType: s.accountName,
    priorBalance: 0,
    currentBalance: Number(s.balance || 0),
  }))
}

// 外貨預金を取得
async function getForeignCurrencyDeposits(
  clientId: string,
  fiscalYearId: string
): Promise<DepositBalance[]> {
  // サンプルデータ
  return [
    {
      bank: "みずほ銀行",
      branch: "飯田橋支店",
      accountType: "外貨普通預金",
      priorBalance: 4820341,
      currentBalance: 5982131,
      currency: "US$",
      foreignBalance: 39992.85,
      exchangeRate: 149.58,
    },
  ]
}

// CF項目を取得
async function getCFItems(clientId: string, fiscalYearId: string): Promise<CFItem[]> {
  // サンプルデータ（実際はPL/BSデータから計算）
  return [
    { category: "営業活動", item: "税引前当期純損益", priorAmount: -1555486936, currentAmount: -2560663146 },
    { category: "営業活動", item: "減価償却費", priorAmount: 33793825, currentAmount: 15122282 },
    { category: "営業活動", item: "売上債権増減", priorAmount: 1174971863, currentAmount: -111856931 },
    { category: "投資活動", item: "定期預金増減", priorAmount: -2451003180, currentAmount: 1228499515 },
    { category: "投資活動", item: "固定資産増減", priorAmount: 12526432, currentAmount: 828727 },
    { category: "財務活動", item: "短期借入金増減", priorAmount: -140949500, currentAmount: -470000000 },
    { category: "財務活動", item: "長期借入金増減", priorAmount: -2680196940, currentAmount: -1679586000 },
  ]
}

// 銀行確認データを取得
async function getBankConfirmations(
  clientId: string,
  fiscalYearId: string
): Promise<ConfirmationData[]> {
  // サンプルデータ
  return [
    { bank: "ゆうちょ銀行", branch: "019支店", confirmationRef: "EL-15/", accountType: "当座", bookBalance: 2389585, confirmedAmount: 2389585, difference: 0 },
    { bank: "千葉銀行", branch: "恵比寿支店", confirmationRef: "EL-2/", accountType: "普通", bookBalance: 344262, confirmedAmount: 344262, difference: 0 },
    { bank: "みずほ銀行", branch: "飯田橋支店", confirmationRef: "EL-13/", accountType: "普通", bookBalance: 354106580, confirmedAmount: 354106580, difference: 0 },
  ]
}

// 売掛金残高を取得
async function getARBalances(clientId: string, fiscalYearId: string): Promise<ARBalance[]> {
  const subsidiaries = await db
    .select()
    .from(subsidiaryAccounts)
    .where(
      and(
        eq(subsidiaryAccounts.clientId, clientId),
        eq(subsidiaryAccounts.fiscalYearId, fiscalYearId),
        sql`${subsidiaryAccounts.accountName} LIKE '%売掛金%'`
      )
    )

  if (subsidiaries.length === 0) {
    // サンプルデータ
    return [
      { customerName: "オリックス生命保険株式会社", priorBalance: 3657500, currentBalance: 7892500, comment: "重要な増減なし" },
      { customerName: "株式会社プリマジェスト", priorBalance: 2658333, currentBalance: 2605396, comment: "重要な増減なし" },
      { customerName: "NTTコミュニケーションズ株式会社", priorBalance: 2419900, currentBalance: 9496296, comment: "重要な増減なし" },
    ]
  }

  return subsidiaries.map((s) => ({
    customerName: s.subAccountName,
    priorBalance: 0,
    currentBalance: Number(s.balance || 0),
  }))
}

// 売掛金確認データを取得
async function getARConfirmations(
  clientId: string,
  fiscalYearId: string
): Promise<ARConfirmationData[]> {
  // サンプルデータ
  return [
    { customerName: "NTTコミュニケーションズ株式会社", confirmationRef: "EL-aa-1", bookBalance: 9496296, confirmedAmount: 0, difference: -9496296, reason: "代替手続実施" },
    { customerName: "オリックス生命保険株式会社", confirmationRef: "EL-aa-2", bookBalance: 7892500, confirmedAmount: 7892500, difference: 0 },
    { customerName: "株式会社プリマジェスト", confirmationRef: "EL-aa-3", bookBalance: 2605396, confirmedAmount: 2605396, difference: 0 },
  ]
}

// 関係会社売掛金確認データを取得
async function getRelatedPartyARConfirmations(
  clientId: string,
  fiscalYearId: string
): Promise<ARConfirmationData[]> {
  // サンプルデータ
  return [
    { customerName: "株式会社教育測定研究所", confirmationRef: "EL-ra-1", bookBalance: 295460001, confirmedAmount: 295460001, difference: 0 },
  ]
}
