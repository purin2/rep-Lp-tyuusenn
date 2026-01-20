import ExcelJS from "exceljs"
import type { PaperContext } from "./common"

// 売掛金残高データ型
export type ARBalance = {
  customerCode?: string
  customerName: string
  priorBalance: number // 前期末残高
  currentBalance: number // 当期末残高
  comment?: string // 増減理由
  isRelatedParty?: boolean // 関係会社か
}

// 売掛金確認データ型
export type ARConfirmationData = {
  customerName: string
  confirmationRef: string
  bookBalance: number
  confirmedAmount: number
  difference: number
  reason?: string
}

// 色定義
const COLORS = {
  headerBlue: "BDD7EE",
  yellow: "FFFF99",
  green: "C6EFCE",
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
 * a-2-0 売掛金手続書を生成
 */
export async function generateARProcedureSheet(ctx: PaperContext): Promise<Buffer> {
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
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "会社名"
  ws.getCell(`C${row}`).value = ctx.clientName
  ws.getCell(`D${row}`).value = "決算期"
  ws.getCell(`E${row}`).value = `第${ctx.fiscalPeriod}期`
  ws.getCell(`F${row}`).value = "調書\n番号"
  ws.getCell(`F${row}`).alignment = { wrapText: true, vertical: "middle", horizontal: "center" }
  ws.getCell(`G${row}`).value = ctx.paperId
  ws.getCell(`G${row}`).font = { color: { argb: "FFFF0000" } }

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
  ws.getCell(`E${row}`).value = ""
  ws.getCell(`F${row}`).value = "査閲者"
  ws.getCell(`G${row}`).value = ""

  for (let col = 1; col <= 7; col++) {
    const cell = ws.getCell(row, col)
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.alignment = { vertical: "middle" }
  }
  ws.getRow(row).height = 20
  row++

  // Row 3: 完了日・査閲日
  ws.mergeCells(`A${row}:C${row}`)
  ws.getCell(`D${row}`).value = "完了日"
  ws.getCell(`E${row}`).value = ""
  ws.getCell(`F${row}`).value = "査閲日"
  ws.getCell(`G${row}`).value = ""

  for (let col = 1; col <= 7; col++) {
    const cell = ws.getCell(row, col)
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.alignment = { vertical: "middle" }
  }
  ws.getRow(row).height = 20
  row++

  // === 黄色背景部分 ===
  // Row 4: B-08-1【様式5】の項目等 | 売掛金 | | 重要な構成単位 | (空欄)
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "B-08-1【様式5】の項目等"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = "売掛金"
  ws.getCell(`C${row}`).border = thinBorder

  ws.mergeCells(`D${row}:E${row}`)
  ws.getCell(`D${row}`).value = "重要な構成単位"
  ws.getCell(`D${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).alignment = { horizontal: "center", vertical: "middle" }

  ws.getCell(`F${row}`).value = ""
  ws.getCell(`F${row}`).border = thinBorder
  ws.getCell(`G${row}`).border = thinBorder

  ws.getRow(row).height = 22
  row++

  // Row 5: 特別な検討を必要とするリスク
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "特別な検討を必要とするリスク"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = ""
  ws.getCell(`C${row}`).border = thinBorder

  ws.mergeCells(`D${row}:E${row}`)
  ws.getCell(`D${row}`).value = "実施する作業の種類"
  ws.getCell(`D${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).alignment = { horizontal: "center", vertical: "middle" }

  ws.getCell(`F${row}`).value = ""
  ws.getCell(`F${row}`).border = thinBorder
  ws.getCell(`G${row}`).border = thinBorder

  ws.getRow(row).height = 22
  row++

  // Row 6: 実証手続のみでは十分かつ適切な監査証拠を入手できないリスク
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "実証手続のみでは十分かつ適切な監査証拠を\n入手できないリスク"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "middle" }

  ws.getCell(`C${row}`).value = ""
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

  // Row 7: その他の重要な虚偽表示リスク
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "その他の重要な虚偽表示リスク"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = ""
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

  // Row 8: 重要性のある取引種類、勘定残高又は注記事項
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "重要性のある取引種類、勘定残高又は注記事項"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = ""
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

  // Row 9: 会計上の見積り項目
  ws.mergeCells(`A${row}:B${row}`)
  ws.getCell(`A${row}`).value = "会計上の見積り項目"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder

  ws.getCell(`C${row}`).value = ""
  ws.getCell(`C${row}`).border = thinBorder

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
  // (売掛金)
  ws.mergeCells(`A${row}:F${row + 4}`)
  ws.getCell(`A${row}`).value = "（売掛金）\nアサーション：実在性\n実証手続の種類：確認手続\n実証手続の時期：期末\n実証手続の範囲：期末残高（母集団全体）"
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "top" }
  ws.getCell(`A${row}`).border = thinBorder

  ws.mergeCells(`G${row}:G${row + 4}`)
  ws.getCell(`G${row}`).value = "a-2-3\na-2-4"
  ws.getCell(`G${row}`).font = { color: { argb: "FFFF0000" } }
  ws.getCell(`G${row}`).border = thinBorder
  ws.getCell(`G${row}`).alignment = { wrapText: true, horizontal: "center", vertical: "middle" }

  for (let i = 0; i < 5; i++) {
    ws.getRow(row + i).height = 18
  }
  row += 5

  // 空行
  row++

  // (売掛金) 前期比分析
  ws.mergeCells(`A${row}:F${row + 1}`)
  ws.getCell(`A${row}`).value = "（売掛金）\n前期比分析を行い、異常な増減がないことを確かめる。"
  ws.getCell(`A${row}`).alignment = { wrapText: true, vertical: "top" }
  ws.getCell(`A${row}`).border = thinBorder

  ws.mergeCells(`G${row}:G${row + 1}`)
  ws.getCell(`G${row}`).value = "a-2-1"
  ws.getCell(`G${row}`).font = { color: { argb: "FFFF0000" } }
  ws.getCell(`G${row}`).border = thinBorder
  ws.getCell(`G${row}`).alignment = { horizontal: "center", vertical: "middle" }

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

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

/**
 * a-2-1 売掛金リード調書を生成
 */
export async function generateARLeadSheet(ctx: PaperContext, balances: ARBalance[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(`${ctx.paperId}-1`)

  ws.columns = [
    { width: 25 },
    { width: 15 },
    { width: 15 },
    { width: 15 },
    { width: 35 },
  ]

  let row = 1

  // ヘッダー
  ws.getCell(`A${row}`).value = "会社名："
  ws.getCell(`B${row}`).value = ctx.clientName
  ws.getCell(`C${row}`).value = `決算期：${ctx.fiscalYear}/9月期（第${ctx.fiscalPeriod}期）`
  ws.getCell(`D${row}`).value = "調書番号"
  ws.getCell(`E${row}`).value = `${ctx.paperId}-1`
  row += 2

  ws.getCell(`A${row}`).value = "項目："
  ws.getCell(`B${row}`).value = "売掛金期末リード・シート"
  ws.getCell(`C${row}`).value = "実施者："
  ws.getCell(`D${row}`).value = "査閲者："
  row++

  ws.getCell(`C${row}`).value = "完了日："
  ws.getCell(`D${row}`).value = "査閲日："
  row += 2

  // タイトル
  ws.getCell(`A${row}`).value = "売掛金　期末監査リードシート"
  ws.getCell(`A${row}`).font = { bold: true }
  row += 2

  // 単位
  ws.getCell(`A${row}`).value = "単位：千円"
  row++

  // ヘッダー行
  const headerRow = row
  ws.getCell(`A${row}`).value = "得意先名"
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

  // 売掛金（関係会社を除く）
  const normalAR = balances.filter((b) => !b.isRelatedParty)
  const relatedAR = balances.filter((b) => b.isRelatedParty)

  let normalTotalPrior = 0
  let normalTotalCurrent = 0

  // 売掛金セクション
  ws.getCell(`A${row}`).value = "【売掛金】"
  ws.getCell(`A${row}`).font = { bold: true }
  row++

  normalAR.forEach((balance) => {
    ws.getCell(`A${row}`).value = balance.customerName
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

    normalTotalPrior += balance.priorBalance
    normalTotalCurrent += balance.currentBalance
    row++
  })

  // 小計
  ws.getCell(`A${row}`).value = "売掛金小計"
  ws.getCell(`A${row}`).border = thinBorder
  ws.getCell(`A${row}`).font = { bold: true }

  ws.getCell(`B${row}`).value = Math.round(normalTotalPrior / 1000)
  ws.getCell(`B${row}`).border = thinBorder
  ws.getCell(`B${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).font = { bold: true }

  ws.getCell(`C${row}`).value = Math.round(normalTotalCurrent / 1000)
  ws.getCell(`C${row}`).border = thinBorder
  ws.getCell(`C${row}`).numFmt = "#,##0"
  ws.getCell(`C${row}`).font = { bold: true }

  ws.getCell(`D${row}`).value = Math.round((normalTotalCurrent - normalTotalPrior) / 1000)
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).numFmt = "#,##0"
  ws.getCell(`D${row}`).font = { bold: true }

  ws.getCell(`E${row}`).border = thinBorder
  row += 2

  // 関係会社売掛金
  let relatedTotalPrior = 0
  let relatedTotalCurrent = 0

  if (relatedAR.length > 0) {
    ws.getCell(`A${row}`).value = "【関係会社売掛金】"
    ws.getCell(`A${row}`).font = { bold: true }
    row++

    relatedAR.forEach((balance) => {
      ws.getCell(`A${row}`).value = balance.customerName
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

      relatedTotalPrior += balance.priorBalance
      relatedTotalCurrent += balance.currentBalance
      row++
    })

    // 関係会社小計
    ws.getCell(`A${row}`).value = "関係会社売掛金小計"
    ws.getCell(`A${row}`).border = thinBorder
    ws.getCell(`A${row}`).font = { bold: true }

    ws.getCell(`B${row}`).value = Math.round(relatedTotalPrior / 1000)
    ws.getCell(`B${row}`).border = thinBorder
    ws.getCell(`B${row}`).numFmt = "#,##0"
    ws.getCell(`B${row}`).font = { bold: true }

    ws.getCell(`C${row}`).value = Math.round(relatedTotalCurrent / 1000)
    ws.getCell(`C${row}`).border = thinBorder
    ws.getCell(`C${row}`).numFmt = "#,##0"
    ws.getCell(`C${row}`).font = { bold: true }

    ws.getCell(`D${row}`).value = Math.round((relatedTotalCurrent - relatedTotalPrior) / 1000)
    ws.getCell(`D${row}`).border = thinBorder
    ws.getCell(`D${row}`).numFmt = "#,##0"
    ws.getCell(`D${row}`).font = { bold: true }

    ws.getCell(`E${row}`).border = thinBorder
    row += 2
  }

  // 合計
  const totalPrior = normalTotalPrior + relatedTotalPrior
  const totalCurrent = normalTotalCurrent + relatedTotalCurrent

  ws.getCell(`A${row}`).value = "合計"
  ws.getCell(`A${row}`).border = thinBorder
  ws.getCell(`A${row}`).font = { bold: true }
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(`B${row}`).value = Math.round(totalPrior / 1000)
  ws.getCell(`B${row}`).border = thinBorder
  ws.getCell(`B${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).font = { bold: true }
  ws.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(`C${row}`).value = Math.round(totalCurrent / 1000)
  ws.getCell(`C${row}`).border = thinBorder
  ws.getCell(`C${row}`).numFmt = "#,##0"
  ws.getCell(`C${row}`).font = { bold: true }
  ws.getCell(`C${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(`D${row}`).value = Math.round((totalCurrent - totalPrior) / 1000)
  ws.getCell(`D${row}`).border = thinBorder
  ws.getCell(`D${row}`).numFmt = "#,##0"
  ws.getCell(`D${row}`).font = { bold: true }
  ws.getCell(`D${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(`E${row}`).border = thinBorder
  ws.getCell(`E${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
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
 * a-2-2 売掛金増減分析を生成
 */
export async function generateARAnalysis(ctx: PaperContext, balances: ARBalance[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(`${ctx.paperId}-1`)

  ws.columns = [
    { width: 30 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 35 },
  ]

  let row = 1

  // ヘッダー
  ws.getCell(`A${row}`).value = ctx.clientName
  ws.getCell(`E${row}`).value = `${ctx.paperId}-1`
  ws.getCell(`E${row}`).font = { color: { argb: "FFFF0000" } }
  row++

  ws.getCell(`A${row}`).value = `${ctx.fiscalYear}年9月期`
  ws.getCell(`D${row}`).value = "実施者："
  row++

  ws.getCell(`D${row}`).value = "日付："
  row++

  ws.getCell(`D${row}`).value = "査閲者："
  row++

  ws.getCell(`D${row}`).value = "日付："
  row++

  // タイトル
  ws.getCell(`A${row}`).value = "売掛先別増減分析"
  ws.getCell(`A${row}`).font = { bold: true, size: 14 }
  row += 2

  // テーブルヘッダー
  ws.getCell(`A${row}`).value = "売掛金"
  ws.getCell(`B${row}`).value = ctx.fiscalYear - 1
  ws.getCell(`C${row}`).value = ctx.fiscalYear
  ws.getCell(`D${row}`).value = "差額"
  ws.getCell(`E${row}`).value = "増減理由"

  for (let col = 1; col <= 5; col++) {
    const cell = ws.getCell(row, col)
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.font = { bold: true }
  }
  row++

  // 売掛金データ（関係会社を除く）
  const normalAR = balances.filter((b) => !b.isRelatedParty)
  let totalPrior = 0
  let totalCurrent = 0

  normalAR.forEach((balance) => {
    ws.getCell(row, 1).value = balance.customerName
    ws.getCell(row, 1).border = thinBorder

    ws.getCell(row, 2).value = balance.priorBalance
    ws.getCell(row, 2).border = thinBorder
    ws.getCell(row, 2).numFmt = "#,##0"

    ws.getCell(row, 3).value = balance.currentBalance
    ws.getCell(row, 3).border = thinBorder
    ws.getCell(row, 3).numFmt = "#,##0"

    ws.getCell(row, 4).value = balance.currentBalance - balance.priorBalance
    ws.getCell(row, 4).border = thinBorder
    ws.getCell(row, 4).numFmt = "#,##0"

    ws.getCell(row, 5).value = balance.comment || ""
    ws.getCell(row, 5).border = thinBorder

    totalPrior += balance.priorBalance
    totalCurrent += balance.currentBalance
    row++
  })

  // 合計
  ws.getCell(row, 1).value = "合計"
  ws.getCell(row, 1).border = thinBorder
  ws.getCell(row, 1).font = { bold: true }
  ws.getCell(row, 1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 2).value = totalPrior
  ws.getCell(row, 2).border = thinBorder
  ws.getCell(row, 2).numFmt = "#,##0"
  ws.getCell(row, 2).font = { bold: true }
  ws.getCell(row, 2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 3).value = totalCurrent
  ws.getCell(row, 3).border = thinBorder
  ws.getCell(row, 3).numFmt = "#,##0"
  ws.getCell(row, 3).font = { bold: true }
  ws.getCell(row, 3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 4).value = totalCurrent - totalPrior
  ws.getCell(row, 4).border = thinBorder
  ws.getCell(row, 4).numFmt = "#,##0"
  ws.getCell(row, 4).font = { bold: true }
  ws.getCell(row, 4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 5).border = thinBorder
  ws.getCell(row, 5).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

/**
 * a-2-3 売掛金実在性検討を生成
 */
export async function generateARConfirmationSheet(
  ctx: PaperContext,
  confirmations: ARConfirmationData[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(ctx.paperId)

  ws.columns = [
    { width: 30 },
    { width: 15 },
    { width: 18 },
    { width: 18 },
    { width: 15 },
    { width: 25 },
  ]

  let row = 1

  // ヘッダー（水色）
  ws.getCell(`A${row}`).value = "会社名"
  ws.getCell(`B${row}`).value = ctx.clientName
  ws.getCell(`C${row}`).value = "決算期"
  ws.getCell(`D${row}`).value = `第${ctx.fiscalPeriod}期`
  ws.getCell(`E${row}`).value = "調書番号"
  ws.getCell(`F${row}`).value = ctx.paperId
  ws.getCell(`F${row}`).font = { color: { argb: "FFFF0000" } }

  for (let col = 1; col <= 6; col++) {
    ws.getCell(row, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    ws.getCell(row, col).border = thinBorder
  }
  row++

  ws.getCell(`A${row}`).value = "項　目"
  ws.getCell(`B${row}`).value = "売掛金実在性の検討"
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
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder
  ws.mergeCells(`B${row}:F${row}`)
  ws.getCell(`B${row}`).value = "確認手続を行い、売掛金の期末残高の実在性を確かめる。"
  ws.getCell(`B${row}`).border = thinBorder
  row += 2

  // 監査結果
  ws.getCell(`A${row}`).value = "監査結果"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`A${row}`).border = thinBorder
  ws.mergeCells(`B${row}:F${row}`)
  ws.getCell(`B${row}`).value = "" // 空欄（記入欄）
  ws.getCell(`B${row}`).border = thinBorder
  row += 2

  // 確認手続の概要
  ws.getCell(`A${row}`).value = "１．確認手続の概要"
  ws.getCell(`A${row}`).font = { bold: true }
  row++

  ws.getCell(`A${row}`).value = "① 確認基準日"
  row++
  ws.getCell(`A${row}`).value = `決算日である${ctx.fiscalYear}年9月30日`
  row++

  ws.getCell(`A${row}`).value = "② 手続の対象とした母集団"
  row++

  const trivialM = ctx.trivialThreshold ? Math.round(ctx.trivialThreshold / 1000000) : 4
  ws.getCell(`A${row}`).value = `僅少許容額${trivialM}百万円以上を抽出し、また残余については僅少許容額${trivialM}百万円で割った件数を抽出した。`
  ws.getCell(`A${row}`).alignment = { wrapText: true }
  row++

  // 合計計算
  const totalBookBalance = confirmations.reduce((sum, c) => sum + c.bookBalance, 0)
  const totalConfirmedAmount = confirmations.reduce((sum, c) => sum + c.confirmedAmount, 0)
  const coverageRate = totalBookBalance > 0 ? totalConfirmedAmount / totalBookBalance : 0

  ws.getCell(`A${row}`).value = "③ 売掛金期末残高（帳簿残高）"
  row++
  ws.getCell(`A${row}`).value = totalBookBalance
  ws.getCell(`A${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).value = "円"
  row++

  ws.getCell(`A${row}`).value = "④ 実施対象金額合計"
  row++
  ws.getCell(`A${row}`).value = totalBookBalance
  ws.getCell(`A${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).value = "円"
  ws.getCell(`C${row}`).value = 1.0
  ws.getCell(`C${row}`).numFmt = "0.0%"
  row++

  ws.getCell(`A${row}`).value = "⑤ 回収金額"
  row++
  ws.getCell(`A${row}`).value = totalConfirmedAmount
  ws.getCell(`A${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).value = "円"
  ws.getCell(`C${row}`).value = coverageRate
  ws.getCell(`C${row}`).numFmt = "0.0%"
  row += 2

  // 確認手続の実施結果
  ws.getCell(`A${row}`).value = "２．確認手続の実施結果"
  ws.getCell(`A${row}`).font = { bold: true }
  ws.getCell(`F${row}`).value = "単位：円"
  row++

  // テーブルヘッダー
  const headers = ["得意先名", "確認状調書番号", "期末帳簿残高", "回収金額", "差異", "差異原因"]
  headers.forEach((h, i) => {
    const cell = ws.getCell(row, i + 1)
    cell.value = h
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.font = { bold: true }
  })
  row++

  // 確認データ
  confirmations.forEach((conf) => {
    ws.getCell(row, 1).value = conf.customerName
    ws.getCell(row, 1).border = thinBorder

    ws.getCell(row, 2).value = conf.confirmationRef
    ws.getCell(row, 2).border = thinBorder

    ws.getCell(row, 3).value = conf.bookBalance
    ws.getCell(row, 3).border = thinBorder
    ws.getCell(row, 3).numFmt = "#,##0"

    ws.getCell(row, 4).value = conf.confirmedAmount
    ws.getCell(row, 4).border = thinBorder
    ws.getCell(row, 4).numFmt = "#,##0"

    ws.getCell(row, 5).value = conf.difference
    ws.getCell(row, 5).border = thinBorder
    ws.getCell(row, 5).numFmt = "#,##0"

    ws.getCell(row, 6).value = conf.reason || ""
    ws.getCell(row, 6).border = thinBorder

    row++
  })

  // 合計行
  ws.getCell(row, 1).value = "合計"
  ws.getCell(row, 1).border = thinBorder
  ws.getCell(row, 1).font = { bold: true }
  ws.getCell(row, 1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 2).border = thinBorder
  ws.getCell(row, 2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 3).value = totalBookBalance
  ws.getCell(row, 3).border = thinBorder
  ws.getCell(row, 3).numFmt = "#,##0"
  ws.getCell(row, 3).font = { bold: true }
  ws.getCell(row, 3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 4).value = totalConfirmedAmount
  ws.getCell(row, 4).border = thinBorder
  ws.getCell(row, 4).numFmt = "#,##0"
  ws.getCell(row, 4).font = { bold: true }
  ws.getCell(row, 4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 5).value = totalBookBalance - totalConfirmedAmount
  ws.getCell(row, 5).border = thinBorder
  ws.getCell(row, 5).numFmt = "#,##0"
  ws.getCell(row, 5).font = { bold: true }
  ws.getCell(row, 5).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 6).border = thinBorder
  ws.getCell(row, 6).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

/**
 * a-2-4 関係会社売掛金実在性検討を生成
 */
export async function generateRelatedPartyARConfirmationSheet(
  ctx: PaperContext,
  confirmations: ARConfirmationData[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(ctx.paperId)

  ws.columns = [
    { width: 30 },
    { width: 15 },
    { width: 18 },
    { width: 18 },
    { width: 15 },
    { width: 25 },
  ]

  let row = 1

  // ヘッダー（水色）
  ws.getCell(`A${row}`).value = "会社名"
  ws.getCell(`B${row}`).value = ctx.clientName
  ws.getCell(`C${row}`).value = "決算期"
  ws.getCell(`D${row}`).value = `第${ctx.fiscalPeriod}期`
  ws.getCell(`E${row}`).value = "調書番号"
  ws.getCell(`F${row}`).value = ctx.paperId
  ws.getCell(`F${row}`).font = { color: { argb: "FFFF0000" } }

  for (let col = 1; col <= 6; col++) {
    ws.getCell(row, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    ws.getCell(row, col).border = thinBorder
  }
  row++

  ws.getCell(`A${row}`).value = "項　目"
  ws.getCell(`B${row}`).value = "関係会社売掛金　実在性の検討"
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
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }
  ws.getCell(`A${row}`).border = thinBorder
  ws.mergeCells(`B${row}:F${row}`)
  ws.getCell(`B${row}`).value = "確認手続を行い、関係会社売掛金の期末残高の実在性を確かめる。"
  ws.getCell(`B${row}`).border = thinBorder
  row += 2

  // 監査結果
  ws.getCell(`A${row}`).value = "監査結果"
  ws.getCell(`A${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } }
  ws.getCell(`A${row}`).border = thinBorder
  ws.mergeCells(`B${row}:F${row}`)
  ws.getCell(`B${row}`).value = "" // 空欄（記入欄）
  ws.getCell(`B${row}`).border = thinBorder
  row += 2

  // 確認手続の概要
  ws.getCell(`A${row}`).value = "１．確認手続の概要"
  ws.getCell(`A${row}`).font = { bold: true }
  row++

  ws.getCell(`A${row}`).value = "① 確認基準日"
  row++
  ws.getCell(`A${row}`).value = `決算日である${ctx.fiscalYear}年9月30日`
  row++

  ws.getCell(`A${row}`).value = "② 手続の対象とした母集団"
  row++
  ws.getCell(`A${row}`).value = "関係会社売掛金残高全体を対象に確認手続を実施した。"
  row++

  // 合計計算
  const totalBookBalance = confirmations.reduce((sum, c) => sum + c.bookBalance, 0)
  const totalConfirmedAmount = confirmations.reduce((sum, c) => sum + c.confirmedAmount, 0)
  const coverageRate = totalBookBalance > 0 ? totalConfirmedAmount / totalBookBalance : 0

  ws.getCell(`A${row}`).value = "③ 関係会社売掛金期末残高（帳簿残高）"
  row++
  ws.getCell(`A${row}`).value = totalBookBalance
  ws.getCell(`A${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).value = "円"
  row++

  ws.getCell(`A${row}`).value = "④ 実施対象金額合計"
  row++
  ws.getCell(`A${row}`).value = totalBookBalance
  ws.getCell(`A${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).value = "円"
  ws.getCell(`C${row}`).value = 1.0
  ws.getCell(`C${row}`).numFmt = "0.0%"
  row++

  ws.getCell(`A${row}`).value = "⑤ 回収金額"
  row++
  ws.getCell(`A${row}`).value = totalConfirmedAmount
  ws.getCell(`A${row}`).numFmt = "#,##0"
  ws.getCell(`B${row}`).value = "円"
  ws.getCell(`C${row}`).value = coverageRate
  ws.getCell(`C${row}`).numFmt = "0.0%"
  row += 2

  // 確認手続の実施結果
  ws.getCell(`A${row}`).value = "２．確認手続の実施結果"
  ws.getCell(`A${row}`).font = { bold: true }
  ws.getCell(`F${row}`).value = "単位：円"
  row++

  // テーブルヘッダー
  const headers = ["関係会社名", "確認状調書番号", "期末帳簿残高", "回収金額", "差異", "差異原因"]
  headers.forEach((h, i) => {
    const cell = ws.getCell(row, i + 1)
    cell.value = h
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBlue } }
    cell.border = thinBorder
    cell.font = { bold: true }
  })
  row++

  // 確認データ
  confirmations.forEach((conf) => {
    ws.getCell(row, 1).value = conf.customerName
    ws.getCell(row, 1).border = thinBorder

    ws.getCell(row, 2).value = conf.confirmationRef
    ws.getCell(row, 2).border = thinBorder

    ws.getCell(row, 3).value = conf.bookBalance
    ws.getCell(row, 3).border = thinBorder
    ws.getCell(row, 3).numFmt = "#,##0"

    ws.getCell(row, 4).value = conf.confirmedAmount
    ws.getCell(row, 4).border = thinBorder
    ws.getCell(row, 4).numFmt = "#,##0"

    ws.getCell(row, 5).value = conf.difference
    ws.getCell(row, 5).border = thinBorder
    ws.getCell(row, 5).numFmt = "#,##0"

    ws.getCell(row, 6).value = conf.reason || ""
    ws.getCell(row, 6).border = thinBorder

    row++
  })

  // 合計行
  ws.getCell(row, 1).value = "合計"
  ws.getCell(row, 1).border = thinBorder
  ws.getCell(row, 1).font = { bold: true }
  ws.getCell(row, 1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 2).border = thinBorder
  ws.getCell(row, 2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 3).value = totalBookBalance
  ws.getCell(row, 3).border = thinBorder
  ws.getCell(row, 3).numFmt = "#,##0"
  ws.getCell(row, 3).font = { bold: true }
  ws.getCell(row, 3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 4).value = totalConfirmedAmount
  ws.getCell(row, 4).border = thinBorder
  ws.getCell(row, 4).numFmt = "#,##0"
  ws.getCell(row, 4).font = { bold: true }
  ws.getCell(row, 4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 5).value = totalBookBalance - totalConfirmedAmount
  ws.getCell(row, 5).border = thinBorder
  ws.getCell(row, 5).numFmt = "#,##0"
  ws.getCell(row, 5).font = { bold: true }
  ws.getCell(row, 5).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  ws.getCell(row, 6).border = thinBorder
  ws.getCell(row, 6).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } }

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}
