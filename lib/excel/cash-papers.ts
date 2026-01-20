import ExcelJS from "exceljs"
import type { PaperContext } from "./common"

// 預金残高データ型
export type DepositBalance = {
  bank: string
  branch: string
  accountNumber?: string
  accountType: string
  priorBalance: number
  currentBalance: number
  currency?: string
  foreignBalance?: number
  exchangeRate?: number
  purpose?: string
  comment?: string
}

// 勘定残高データ型
export type AccountBalance = {
  accountCode: string
  accountName: string
  priorBalance: number
  currentBalance: number
  comment?: string
}

// CF項目データ型
export type CFItem = {
  category: string
  item: string
  priorAmount: number
  currentAmount: number
}

// 確認状データ型
export type ConfirmationData = {
  bank: string
  branch: string
  confirmationRef: string
  accountType: string
  bookBalance: number
  confirmedAmount: number
  difference: number
  reason?: string
}

// 色定義
const COLORS = {
  headerBlue: "BDD7EE", // 水色ヘッダー
  yellow: "FFFF99", // 黄色
  green: "C6EFCE", // 緑
  white: "FFFFFF",
  red: "FF0000",
}

// 罫線スタイル
const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: "thin" },
  left: { style: "thin" },
  bottom: { style: "thin" },
  right: { style: "thin" },
}

/**
 * a-1-0 手続書を生成（デザイン完全再現版）
 */
export async function generateProcedureSheet(ctx: PaperContext): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(ctx.paperId, {
    pageSetup: { paperSize: 9, orientation: "landscape" },
  })

  // 列幅設定
  ws.columns = [
    { width: 4 },   // A
    { width: 30 },  // B
    { width: 18 },  // C
    { width: 18 },  // D
    { width: 18 },  // E
    { width: 12 },  // F
    { width: 8 },   // G
    { width: 10 },  // H
  ]

  let row = 1

  // === ヘッダー部分（水色背景） ===
  // Row 1: 会社名 | (結合) | AGH | 決算期 | 第N期 | 調書番号 | a-1-0
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "会社名"
  ws.getCell(`C${row}`).value = ctx.clientName
  ws.getCell(`D${row}`).value = "決算期"
  ws.getCell(`E${row}`).value = `第${ctx.fiscalPeriod}期`
  ws.getCell(`F${row}`).value = "調書\n番号"
  ws.getCell(`F${row}`).alignment = { wrapText: true, vertical: "middle", horizontal: "center" }
  ws.getCell(`G${row}`).value = ctx.paperId
  ws.getCell(`G${row}`).font = { color: { argb: "FFFF0000" } }

  // ヘッダー行のスタイル
  for (let col = 1; col <= 7; col++) {
    const cell = ws.getCell(row, col)
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.alignment = { ...cell.alignment, vertical: "middle" }
  }
  ws.getRow(row).height = 25
  row++

  // Row 2: 項 目 | 【様式8-1】実証手続の立案（一般） | 実施者 | (空欄) | 査閲者 | (空欄)
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "項　目"
  ws.getCell(`C${row}`).value = "【様式8-1】実証手続の立案（一般）"
  ws.getCell(`D${row}`).value = "実施者"
  ws.getCell(`E${row}`).value = "" // 空欄（記入欄）
  ws.getCell(`F${row}`).value = "査閲者"
  ws.getCell(`G${row}`).value = "" // 空欄（記入欄）

  for (let col = 1; col <= 7; col++) {
    const cell = ws.getCell(row, col)
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.alignment = { vertical: "middle" }
  }
  ws.getRow(row).height = 20
  row++

  // Row 3: 空白 | 空白 | 空白 | 完了日 | (空欄) | 査閲日 | (空欄)
  ws.mergeCells(`A${row}:C${row}`)
  ws.getCell(`D${row}`).value = "完了日"
  ws.getCell(`E${row}`).value = "" // 空欄（記入欄）
  ws.getCell(`F${row}`).value = "査閲日"
  ws.getCell(`G${row}`).value = "" // 空欄（記入欄）

  for (let col = 1; col <= 7; col++) {
    const cell = ws.getCell(row, col)
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.alignment = { vertical: "middle" }
  }
  ws.getRow(row).height = 20
  row++

  // === 黄色背景部分 ===
  // Row 4: B-08-1【様式5】の項目等 | 現金及び預金 | | 重要な構成単位 | (空欄)
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "B-08-1【様式5】の項目等"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = "現金及び預金"
  ws.getCell(`C${row}`).border = thinBorder

  ws.mergeCells(`D${row}:E${row}`)
  ws.getCell(`D${row}`).value = "重要な構成単位"
  ws.getCell(`D${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).alignment = { horizontal: "center", vertical: "middle" }

  ws.getCell(`F${row}`).value = "" // 空欄（○:Yes等を記入）
  ws.getCell(`F${row}`).border = thinBorder
  ws.getCell(`G${row}`).border = thinBorder

  ws.getRow(row).height = 22
  row++

  // Row 5: 特別な検討を必要とするリスク | (空欄) | 実施する作業の種類 | (空欄)
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "特別な検討を必要とするリスク"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = "" // 空欄（判断結果記入欄）
  ws.getCell(`C${row}`).border = thinBorder

  ws.mergeCells(`D${row}:E${row}`)
  ws.getCell(`D${row}`).value = "実施する作業の種類"
  ws.getCell(`D${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).alignment = { horizontal: "center", vertical: "middle" }

  ws.getCell(`F${row}`).value = "" // 空欄（財務情報の監査等）
  ws.getCell(`F${row}`).border = thinBorder
  ws.getCell(`G${row}`).border = thinBorder

  ws.getRow(row).height = 22
  row++

  // Row 6: 実証手続のみでは十分かつ適切な監査証拠を入手できないリスク | (空欄) | 重要性の基準値 | | 百万円
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "実証手続のみでは十分かつ適切な監査証拠を\n入手できないリスク"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "middle" }

  ws.getCell(`C${row}`).value = "" // 空欄（判断結果記入欄）
  ws.getCell(`C${row}`).border = thinBorder

  ws.mergeCells(`D${row}:E${row}`)
  ws.getCell(`D${row}`).value = "重要性の基準値"
  ws.getCell(`D${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).alignment = { horizontal: "center", vertical: "middle" }

  ws.getCell(`F${row}`).value = ctx.materialityBase ? Math.round(ctx.materialityBase / 1000000) : ""
  ws.getCell(`F${row}`).border = thinBorder
  ws.getCell(`F${row}`).alignment = { horizontal: "right" }

  ws.getCell(`G${row}`).value = "百万円"
  ws.getCell(`G${row}`).border = thinBorder

  ws.getRow(row).height = 35
  row++

  // Row 7: その他の重要な虚偽表示リスク | (空欄) | 手続実施上の重要性 | | 百万円
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "その他の重要な虚偽表示リスク"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = "" // 空欄（判断結果記入欄）
  ws.getCell(`C${row}`).border = thinBorder

  ws.mergeCells(`D${row}:E${row}`)
  ws.getCell(`D${row}`).value = "手続実施上の重要性"
  ws.getCell(`D${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).alignment = { horizontal: "center", vertical: "middle" }

  ws.getCell(`F${row}`).value = ctx.performanceMateriality ? Math.round(ctx.performanceMateriality / 1000000) : ""
  ws.getCell(`F${row}`).border = thinBorder
  ws.getCell(`F${row}`).alignment = { horizontal: "right" }

  ws.getCell(`G${row}`).value = "百万円"
  ws.getCell(`G${row}`).border = thinBorder

  ws.getRow(row).height = 22
  row++

  // Row 8: 重要性のある取引種類、勘定残高又は注記事項 | (空欄) | 僅少許容額 | | 百万円
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "重要性のある取引種類、勘定残高又は注記事項"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = "" // 空欄（判断結果記入欄）
  ws.getCell(`C${row}`).border = thinBorder

  ws.mergeCells(`D${row}:E${row}`)
  ws.getCell(`D${row}`).value = "僅少許容額"
  ws.getCell(`D${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).alignment = { horizontal: "center", vertical: "middle" }

  ws.getCell(`F${row}`).value = ctx.trivialThreshold ? Math.round(ctx.trivialThreshold / 1000000) : ""
  ws.getCell(`F${row}`).border = thinBorder
  ws.getCell(`F${row}`).alignment = { horizontal: "right" }

  ws.getCell(`G${row}`).value = "百万円"
  ws.getCell(`G${row}`).border = thinBorder

  ws.getRow(row).height = 22
  row++

  // Row 9: 会計上の見積り項目 | (空欄)
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "会計上の見積り項目"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = "" // 空欄（判断結果記入欄）
  ws.getCell(`C${row}`).border = thinBorder

  // D-G列は空白＋罫線
  for (let col = 4; col <= 7; col++) {
    ws.getCell(row, col).border = thinBorder
  }

  ws.getRow(row).height = 22
  row++

  // 空行
  row++

  // === 実証手続の種類・時期・範囲（水色背景ヘッダー） ===
  ws.mergeCells(`A${row}:F${row}`)
  ws.getCell(`A${row}`).value = "実証手続の種類・時期・範囲"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
  ws.getCell(`A${row}`).border = thinBorder
  ws.getCell(`A${row}`).alignment = { horizontal: "center", vertical: "middle" }
  ws.getCell(`A${row}`).font = { bold: true }

  ws.getCell(`G${row}`).value = "W/P ref."
  ws.getCell(`G${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
  ws.getCell(`G${row}`).border = thinBorder
  ws.getCell(`G${row}`).alignment = { horizontal: "center", vertical: "middle" }

  ws.getRow(row).height = 25
  row++

  // === 手続内容行 ===
  // (現金)
  ws.mergeCells(`A${row}:F${row + 4}`)
  ws.getCell(`A${row}`).value = "（現金）\nアサーション：実在性\n実証手続の種類：実査\n実証手続の時期：期末\n実証手続の範囲：期末残高（母集団全体）"
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "top" }
  ws.getCell(`A${row}`).border = thinBorder

  ws.mergeCells(`G${row}:G${row + 4}`)
  ws.getCell(`G${row}`).value = "a-1-5"
  ws.getCell(`G${row}`).font = { color: { argb: "FFFF0000" } }
  ws.getCell(`G${row}`).border = thinBorder
  ws.getCell(`G${row}`).alignment = { horizontal: "center", vertical: "middle" }

  for (let i = 0; i < 5; i++) {
    ws.getRow(row + i).height = 18
  }
  row += 5

  // 空行
  row++

  // (預金)
  ws.mergeCells(`A${row}:F${row + 4}`)
  ws.getCell(`A${row}`).value = "（預金）\nアサーション：実在性\n実証手続の種類：確認手続\n実証手続の時期：期末\n実証手続の範囲：期末残高（母集団全体）"
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "top" }
  ws.getCell(`A${row}`).border = thinBorder

  ws.mergeCells(`G${row}:G${row + 4}`)
  ws.getCell(`G${row}`).value = "a-1-6"
  ws.getCell(`G${row}`).font = { color: { argb: "FFFF0000" } }
  ws.getCell(`G${row}`).border = thinBorder
  ws.getCell(`G${row}`).alignment = { horizontal: "center", vertical: "middle" }

  for (let i = 0; i < 5; i++) {
    ws.getRow(row + i).height = 18
  }
  row += 5

  // 空行
  row++

  // (現金預金) 前期比分析
  ws.mergeCells(`A${row}:F${row + 1}`)
  ws.getCell(`A${row}`).value = "（現金預金）\n前期比分析を行い、異常な増減がないことを確かめる。"
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "top" }
  ws.getCell(`A${row}`).border = thinBorder

  ws.mergeCells(`G${row}:G${row + 1}`)
  ws.getCell(`G${row}`).value = "各科目の\nリードシート"
  ws.getCell(`G${row}`).font = { color: { argb: "FFFF0000" } }
  ws.getCell(`G${row}`).border = thinBorder
  ws.getCell(`G${row}`).alignment = { wrapText: true, horizontal: "center", vertical: "middle" }

  for (let i = 0; i < 2; i++) {
    ws.getRow(row + i).height = 20
  }
  row += 2

  // 空行（追加の手続記入用）
  for (let i = 0; i < 5; i++) {
    ws.mergeCells(`A${row}:F${row}`)
    ws.getCell(`A${row}`).border = thinBorder
    ws.getCell(`G${row}`).border = thinBorder
    ws.getRow(row).height = 20
    row++
  }

  // 空行
  row += 2

  // === 注記 ===
  ws.mergeCells(`A${row}:G${row + 1}`)
  ws.getCell(`A${row}`).value =
    "注1：企業が作成した情報を利用する場合には、当該情報の信頼性の評価に関する監査手続（(1)企業が作成した情報の正確性及び網羅性に関する監査証拠の入手、及び（2）企業が作成した情報が監査人の目的に照らして十分に正確かつ詳細であるかどうかの評価）を併せて記載する。（監基報500.8）"
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "top" }
  ws.getCell(`A${row}`).font = { size: 9 }
  ws.getRow(row).height = 30
  row += 2

  ws.mergeCells(`A${row}:G${row + 1}`)
  ws.getCell(`A${row}`).value =
    "注2：詳細テストを立案する際には、監査手続の対象項目について監査手続の目的に適う有効な抽出方法（精査、特定項目抽出による試査、監査サンプリングによる試査）を決定し抽出方法を記載する（監基報500.9）。なお、特定項目抽出による試査は、母集団の中から抽出されない母集団の残余部分に関する監査証拠を提供しないことに留意する（監基報500.A55）。"
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "top" }
  ws.getCell(`A${row}`).font = { size: 9 }
  ws.getRow(row).height = 30
  row += 2

  ws.mergeCells(`A${row}:G${row + 1}`)
  ws.getCell(`A${row}`).value =
    "注F3：監査人は、不正リスクに対応する手続として積極的確認を実施したが未回答の場合、代替的な監査手続により十分かつ適切な監査証拠を入手できるか否か慎重に判断しなければならない。代替的な監査手続を実施する場合において、監査証拠として企業及び当該企業の子会社等が作成した情報のみを利用するときは、当該情報の信頼性についてより慎重に判断しなければならない。（監基報505.F11-2）"
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "top" }
  ws.getCell(`A${row}`).font = { size: 9 }
  ws.getRow(row).height = 35

  // バッファに出力
  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

/**
 * a-1-1 リード調書を生成
 */
export async function generateLeadSheet(ctx: PaperContext, balances: AccountBalance[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(`${ctx.paperId}-1`)

  // 列幅設定
  ws.columns = [
    { width: 20 },
    { width: 15 },
    { width: 15 },
    { width: 15 },
    { width: 30 },
  ]

  let row = 1

  // ヘッダー
  ws.getCell(`A${row}`).value = "会社名："
  ws.getCell(`B${row}`).value = ctx.clientName
  ws.getCell(`C${row}`).value = `決算期：${ctx.fiscalYear}/${9}月期（第${ctx.fiscalPeriod}期）`
  ws.getCell(`D${row}`).value = "調書番号"
  ws.getCell(`E${row}`).value = `${ctx.paperId}-1`
  row += 2

  ws.getCell(`A${row}`).value = "項目："
  ws.getCell(`B${row}`).value = "期末リード・シート"
  ws.getCell(`C${row}`).value = "実施者："
  ws.getCell(`D${row}`).value = "査閲者："
  row++

  ws.getCell(`C${row}`).value = "完了日："
  ws.getCell(`D${row}`).value = "査閲日："
  row += 2

  // タイトル
  ws.getCell(`A${row}`).value = "現金及び預金　期末監査リードシート"
  ws.getCell(`A${row}`).font = { bold: true }
  row += 2

  // 単位
  ws.getCell(`A${row}`).value = "単位：千円"
  row++

  // ヘッダー行
  const headerRow = row
  ws.getCell(`A${row}`).value = "科目"
  ws.getCell(`B${row}`).value = "当期首"
  ws.getCell(`C${row}`).value = "当期末"
  ws.getCell(`D${row}`).value = "増減"
  ws.getCell(`E${row}`).value = "増減コメント(TE以上)"

  for (let col = 1; col <= 5; col++) {
    const cell = ws.getCell(headerRow, col)
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.font = { bold: true }
  }
  row++

  // データ行
  let totalPrior = 0
  let totalCurrent = 0

  balances.forEach((balance) => {
    ws.getCell(`A${row}`).value = balance.accountName
    ws.getCell(`A${row}`).border = thinBorder

    ws.getCell(`B${row}`).value = Math.round(balance.priorBalance / 1000)
    ws.getCell(`B${row}`).border = thinBorder
    ws.getCell(`B${row}`).numFmt = "#,##0"

    ws.getCell(`C${row}`).value = Math.round(balance.currentBalance / 1000)
    ws.getCell(`C${row}`).border = thinBorder
    ws.getCell(`C${row}`).numFmt = "#,##0"

    ws.getCell(`D${row}`).value = Math.round((balance.currentBalance - balance.priorBalance) / 1000)
    ws.getCell(`D${row}`).border = thinBorder
    ws.getCell(`D${row}`).numFmt = "#,##0"

    ws.getCell(`E${row}`).value = balance.comment || ""
    ws.getCell(`E${row}`).border = thinBorder

    totalPrior += balance.priorBalance
    totalCurrent += balance.currentBalance
    row++
  })

  // 合計行
  ws.getCell(`A${row}`).value = "合計"
  ws.getCell(`A${row}`).border = thinBorder
  ws.getCell(`A${row}`).font = { bold: true }

  ws.getCell(`B${row}`).value = Math.round(totalPrior / 1000)
  ws.getCell(`B${row}`).border = thinBorder
  ws.getCell(`B${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).font = { bold: true }

  ws.getCell(`C${row}`).value = Math.round(totalCurrent / 1000)
  ws.getCell(`C${row}`).border = thinBorder
  ws.getCell(`C${row}`).numFmt = "#,##0"
  ws.getCell(`C${row}`).font = { bold: true }

  ws.getCell(`D${row}`).value = Math.round((totalCurrent - totalPrior) / 1000)
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).numFmt = "#,##0"
  ws.getCell(`D${row}`).font = { bold: true }

  ws.getCell(`E${row}`).border = thinBorder
  row += 3

  // 重要性の基準値
  ws.getCell(`A${row}`).value = "計画時の重要性の基準値"
  ws.getCell(`B${row}`).value = ctx.materialityBase ? Math.round(ctx.materialityBase / 1000) : 0
  ws.getCell(`B${row}`).numFmt = "#,##0"
  ws.getCell(`C${row}`).value = "千円"
  row++

  ws.getCell(`A${row}`).value = "手続実施上の重要性"
  ws.getCell(`B${row}`).value = ctx.performanceMateriality ? Math.round(ctx.performanceMateriality / 1000) : 0
  ws.getCell(`B${row}`).numFmt = "#,##0"
  ws.getCell(`C${row}`).value = "千円"
  row++

  ws.getCell(`A${row}`).value = "僅少許容額"
  ws.getCell(`B${row}`).value = ctx.trivialThreshold ? Math.round(ctx.trivialThreshold / 1000) : 0
  ws.getCell(`B${row}`).numFmt = "#,##0"
  ws.getCell(`C${row}`).value = "千円"

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

/**
 * a-1-2 預金増減分析を生成
 */
export async function generateDepositAnalysis(ctx: PaperContext, deposits: DepositBalance[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(ctx.paperId)

  ws.columns = [
    { width: 15 },
    { width: 15 },
    { width: 12 },
    { width: 15 },
    { width: 15 },
    { width: 15 },
    { width: 12 },
    { width: 12 },
    { width: 25 },
  ]

  let row = 1

  // ヘッダー
  ws.getCell(`A${row}`).value = "会社名："
  ws.getCell(`B${row}`).value = ctx.clientName
  ws.getCell(`E${row}`).value = `決算期：${ctx.fiscalYear}/${9}月期（第${ctx.fiscalPeriod}期）`
  ws.getCell(`H${row}`).value = "調書番号"
  ws.getCell(`I${row}`).value = ctx.paperId
  row += 2

  ws.getCell(`A${row}`).value = "項目："
  ws.getCell(`B${row}`).value = "現金預金増減分析"
  ws.getCell(`F${row}`).value = "実施者："
  ws.getCell(`H${row}`).value = "査閲者："
  row++

  ws.getCell(`F${row}`).value = "完了日："
  ws.getCell(`H${row}`).value = "査閲日："
  row += 2

  // 監査目的・監査結果
  ws.mergeCells(`A${row}:E${row}`)
  ws.getCell(`A${row}`).value = "監査目的：現金預金残高の前期比較を行い、実在性について検討を行うと共に異常な増減がないことを確認する。"
  ws.getCell(`A${row}`).alignment = { wrapText: true }
  row++

  ws.mergeCells(`A${row}:E${row}`)
  ws.getCell(`A${row}`).value = "監査結果：重要な虚偽表示は発見されなかった。"
  row += 2

  // テーブルヘッダー
  const headers = ["銀行", "支店", "種別", `前期末`, `当期末`, "増減", "増減率", "保有目的", "増減理由"]
  headers.forEach((h, i) => {
    const cell = ws.getCell(row, i + 1)
    cell.value = h
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.font = { bold: true }
  })
  row++

  // データ
  deposits.forEach((d) => {
    ws.getCell(row, 1).value = d.bank
    ws.getCell(row, 1).border = thinBorder

    ws.getCell(row, 2).value = d.branch
    ws.getCell(row, 2).border = thinBorder

    ws.getCell(row, 3).value = d.accountType
    ws.getCell(row, 3).border = thinBorder

    ws.getCell(row, 4).value = d.priorBalance
    ws.getCell(row, 4).border = thinBorder
    ws.getCell(row, 4).numFmt = "#,##0"

    ws.getCell(row, 5).value = d.currentBalance
    ws.getCell(row, 5).border = thinBorder
    ws.getCell(row, 5).numFmt = "#,##0"

    ws.getCell(row, 6).value = d.currentBalance - d.priorBalance
    ws.getCell(row, 6).border = thinBorder
    ws.getCell(row, 6).numFmt = "#,##0"

    const rate = d.priorBalance !== 0 ? (d.currentBalance - d.priorBalance) / d.priorBalance : 0
    ws.getCell(row, 7).value = rate
    ws.getCell(row, 7).border = thinBorder
    ws.getCell(row, 7).numFmt = "0.0%"

    ws.getCell(row, 8).value = d.purpose || ""
    ws.getCell(row, 8).border = thinBorder

    ws.getCell(row, 9).value = d.comment || ""
    ws.getCell(row, 9).border = thinBorder

    row++
  })

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

/**
 * a-1-3 外貨換算の検討を生成
 */
export async function generateForeignCurrencySheet(
  ctx: PaperContext,
  deposits: DepositBalance[],
  exchangeRates: Record<string, number>
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(ctx.paperId)

  ws.columns = [
    { width: 15 },
    { width: 15 },
    { width: 10 },
    { width: 15 },
    { width: 15 },
    { width: 12 },
    { width: 15 },
    { width: 25 },
  ]

  let row = 1

  // ヘッダー
  ws.getCell(`A${row}`).value = "会社名："
  ws.getCell(`B${row}`).value = ctx.clientName
  ws.getCell(`E${row}`).value = `決算期：${ctx.fiscalYear}/${9}月期（第${ctx.fiscalPeriod}期）`
  ws.getCell(`G${row}`).value = "調書番号"
  ws.getCell(`H${row}`).value = ctx.paperId
  row += 2

  ws.getCell(`A${row}`).value = "項目："
  ws.getCell(`B${row}`).value = "外貨預金換算の正確性"
  ws.getCell(`E${row}`).value = "実施者："
  ws.getCell(`G${row}`).value = "査閲者："
  row++

  ws.getCell(`E${row}`).value = "完了日："
  ws.getCell(`G${row}`).value = "査閲日："
  row += 2

  // 監査目的・監査結果
  ws.mergeCells(`A${row}:F${row}`)
  ws.getCell(`A${row}`).value = "監査目的：外貨建て預金について換算の正確性を確認する。"
  row++

  ws.mergeCells(`A${row}:F${row}`)
  ws.getCell(`A${row}`).value = "監査結果：重要な虚偽の表示は発見されなかった。"
  row += 2

  // 換算レート
  ws.getCell(`A${row}`).value = "換算レート（レート表より）"
  row++

  Object.entries(exchangeRates).forEach(([currency, rate]) => {
    ws.getCell(`A${row}`).value = currency
    ws.getCell(`B${row}`).value = rate
    row++
  })
  row++

  // テーブルヘッダー
  const headers = ["銀行", "支店", "通貨", "邦貨残高(円)", "外貨残高", "レート", "差額", "コメント"]
  headers.forEach((h, i) => {
    const cell = ws.getCell(row, i + 1)
    cell.value = h
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.font = { bold: true }
  })
  row++

  // データ
  const foreignDeposits = deposits.filter((d) => d.currency)
  foreignDeposits.forEach((d) => {
    ws.getCell(row, 1).value = d.bank
    ws.getCell(row, 1).border = thinBorder

    ws.getCell(row, 2).value = d.branch
    ws.getCell(row, 2).border = thinBorder

    ws.getCell(row, 3).value = d.currency || ""
    ws.getCell(row, 3).border = thinBorder

    ws.getCell(row, 4).value = d.currentBalance
    ws.getCell(row, 4).border = thinBorder
    ws.getCell(row, 4).numFmt = "#,##0"

    ws.getCell(row, 5).value = d.foreignBalance || 0
    ws.getCell(row, 5).border = thinBorder
    ws.getCell(row, 5).numFmt = "#,##0.00"

    ws.getCell(row, 6).value = d.exchangeRate || 0
    ws.getCell(row, 6).border = thinBorder
    ws.getCell(row, 6).numFmt = "#,##0.00"

    const calculated = (d.foreignBalance || 0) * (d.exchangeRate || 0)
    ws.getCell(row, 7).value = d.currentBalance - calculated
    ws.getCell(row, 7).border = thinBorder
    ws.getCell(row, 7).numFmt = "#,##0"

    ws.getCell(row, 8).value = d.comment || ""
    ws.getCell(row, 8).border = thinBorder

    row++
  })

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

/**
 * a-1-4 簡易CF分析を生成
 */
export async function generateSimpleCFSheet(ctx: PaperContext, cfItems: CFItem[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(ctx.paperId)

  ws.columns = [
    { width: 30 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ]

  let row = 1

  // ヘッダー
  ws.getCell(`A${row}`).value = `会社名：${ctx.clientName}`
  ws.getCell(`C${row}`).value = `決算期：${ctx.fiscalYear}/${9}期（第${ctx.fiscalPeriod}期）`
  ws.getCell(`D${row}`).value = ctx.paperId
  row += 2

  ws.getCell(`A${row}`).value = "項目：簡易C/F増減分析"
  ws.getCell(`B${row}`).value = "実施者："
  ws.getCell(`C${row}`).value = "査閲者："
  row++

  ws.getCell(`B${row}`).value = "完了日："
  ws.getCell(`C${row}`).value = "査閲日："
  row += 2

  // 監査目的・監査結果
  ws.mergeCells(`A${row}:D${row}`)
  ws.getCell(`A${row}`).value = "監査目的：簡易CF計算書を作成し、会社の状況と矛盾・異常な点がないことを確認する。"
  row++

  ws.mergeCells(`A${row}:D${row}`)
  ws.getCell(`A${row}`).value = "監査結果：把握している会社の状況と矛盾・異常な点は認められなかった。"
  row += 2

  // タイトル
  ws.getCell(`A${row}`).value = "簡易CF計算書（監査人作成）"
  ws.getCell(`D${row}`).value = "単位：千円"
  row++

  // ヘッダー行
  ws.getCell(`A${row}`).value = "項目"
  ws.getCell(`B${row}`).value = `${ctx.fiscalYear - 1}/9`
  ws.getCell(`C${row}`).value = `${ctx.fiscalYear}/9`
  ws.getCell(`D${row}`).value = "増減"

  for (let col = 1; col <= 4; col++) {
    const cell = ws.getCell(row, col)
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.font = { bold: true }
  }
  row++

  // データ
  const categoryTotals: Record<string, { prior: number; current: number }> = {
    営業活動: { prior: 0, current: 0 },
    投資活動: { prior: 0, current: 0 },
    財務活動: { prior: 0, current: 0 },
  }

  cfItems.forEach((item) => {
    ws.getCell(row, 1).value = item.item
    ws.getCell(row, 1).border = thinBorder

    ws.getCell(row, 2).value = Math.round(item.priorAmount / 1000)
    ws.getCell(row, 2).border = thinBorder
    ws.getCell(row, 2).numFmt = "#,##0"

    ws.getCell(row, 3).value = Math.round(item.currentAmount / 1000)
    ws.getCell(row, 3).border = thinBorder
    ws.getCell(row, 3).numFmt = "#,##0"

    ws.getCell(row, 4).value = Math.round((item.currentAmount - item.priorAmount) / 1000)
    ws.getCell(row, 4).border = thinBorder
    ws.getCell(row, 4).numFmt = "#,##0"

    if (categoryTotals[item.category]) {
      categoryTotals[item.category].prior += item.priorAmount
      categoryTotals[item.category].current += item.currentAmount
    }
    row++
  })

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

/**
 * a-1-5 残高確認手続きを生成
 */
export async function generateConfirmationSheet(
  ctx: PaperContext,
  confirmations: ConfirmationData[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(`${ctx.paperId}-1確認手続`)

  ws.columns = [
    { width: 18 },
    { width: 15 },
    { width: 12 },
    { width: 10 },
    { width: 15 },
    { width: 15 },
    { width: 12 },
    { width: 20 },
  ]

  let row = 1

  // ヘッダー
  ws.getCell(`A${row}`).value = "会社名"
  ws.getCell(`B${row}`).value = ctx.clientName
  ws.getCell(`C${row}`).value = "決算期"
  ws.getCell(`D${row}`).value = `第${ctx.fiscalPeriod}期`
  ws.getCell(`E${row}`).value = "調書番号"
  ws.getCell(`F${row}`).value = ctx.paperId

  for (let col = 1; col <= 6; col++) {
    ws.getCell(row, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    ws.getCell(row, col).border = thinBorder
  }
  row += 2

  ws.getCell(`A${row}`).value = "項　目"
  ws.getCell(`B${row}`).value = "銀行預金の確認手続"
  ws.getCell(`C${row}`).value = "実施者"
  ws.getCell(`D${row}`).value = ""
  ws.getCell(`E${row}`).value = "査閲者"
  ws.getCell(`F${row}`).value = ""

  for (let col = 1; col <= 6; col++) {
    ws.getCell(row, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    ws.getCell(row, col).border = thinBorder
  }
  row++

  ws.getCell(`C${row}`).value = "完了日"
  ws.getCell(`D${row}`).value = ""
  ws.getCell(`E${row}`).value = "査閲日"
  ws.getCell(`F${row}`).value = ""

  for (let col = 3; col <= 6; col++) {
    ws.getCell(row, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    ws.getCell(row, col).border = thinBorder
  }
  row += 2

  // 監査目的
  ws.getCell(`A${row}`).value = "監査目的"
  ws.mergeCells(`B${row}:H${row}`)
  ws.getCell(`B${row}`).value = "確認手続を行い、預金（外貨預金以外）の期末残高の実在性を確かめる。"
  row += 2

  // 監査結果
  ws.getCell(`A${row}`).value = "監査結果"
  ws.mergeCells(`B${row}:H${row}`)
  ws.getCell(`B${row}`).value = ""  // 空欄（記入欄）
  row += 2

  // 確認手続の概要
  ws.getCell(`A${row}`).value = "１．確認手続の概要"
  row++

  ws.getCell(`A${row}`).value = "① 確認基準日"
  row++
  ws.getCell(`A${row}`).value = `決算日である${ctx.fiscalYear}年9月30日`
  row++

  ws.getCell(`A${row}`).value = "② 確認手続の対象とした母集団"
  row++
  ws.getCell(`A${row}`).value = "預金残高(外貨預金以外)全体を対象に確認手続を実施した。"
  row += 2

  // 合計計算
  const totalBookBalance = confirmations.reduce((sum, c) => sum + c.bookBalance, 0)
  const totalConfirmedAmount = confirmations.reduce((sum, c) => sum + c.confirmedAmount, 0)

  ws.getCell(`A${row}`).value = "③ 預金期末残高（外貨預金以外）"
  row++
  ws.getCell(`A${row}`).value = totalBookBalance
  ws.getCell(`A${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).value = "円"
  row += 2

  // テーブル
  ws.getCell(`A${row}`).value = "２、確認手続の実施結果"
  ws.getCell(`F${row}`).value = "単位：円"
  row++

  const headers = ["金融機関名", "支店名", "調書番号", "分類", "帳簿残高", "確認金額", "差異", "差異原因"]
  headers.forEach((h, i) => {
    const cell = ws.getCell(row, i + 1)
    cell.value = h
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.font = { bold: true }
  })
  row++

  confirmations.forEach((c) => {
    ws.getCell(row, 1).value = c.bank
    ws.getCell(row, 1).border = thinBorder

    ws.getCell(row, 2).value = c.branch
    ws.getCell(row, 2).border = thinBorder

    ws.getCell(row, 3).value = c.confirmationRef
    ws.getCell(row, 3).border = thinBorder

    ws.getCell(row, 4).value = c.accountType
    ws.getCell(row, 4).border = thinBorder

    ws.getCell(row, 5).value = c.bookBalance
    ws.getCell(row, 5).border = thinBorder
    ws.getCell(row, 5).numFmt = "#,##0"

    ws.getCell(row, 6).value = c.confirmedAmount
    ws.getCell(row, 6).border = thinBorder
    ws.getCell(row, 6).numFmt = "#,##0"

    ws.getCell(row, 7).value = c.difference
    ws.getCell(row, 7).border = thinBorder
    ws.getCell(row, 7).numFmt = "#,##0"

    ws.getCell(row, 8).value = c.reason || ""
    ws.getCell(row, 8).border = thinBorder

    row++
  })

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}
