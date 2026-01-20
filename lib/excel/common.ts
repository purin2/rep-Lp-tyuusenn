import * as XLSX from "xlsx"

export type PaperContext = {
  clientName: string
  fiscalYear: number
  fiscalPeriod: number // 第N期
  paperId: string
  paperName: string
  preparer?: string
  reviewer?: string
  completedDate?: Date
  reviewedDate?: Date
  materialityBase?: number // 重要性の基準値
  performanceMateriality?: number // 手続実施上の重要性
  trivialThreshold?: number // 僅少許容額
}

/**
 * 日付をシリアル値に変換（Excelで使用される形式）
 */
export function dateToSerial(date: Date): number {
  // Excel epoch is 1899-12-30
  const excelEpoch = new Date(1899, 11, 30)
  const diffMs = date.getTime() - excelEpoch.getTime()
  return Math.floor(diffMs / (24 * 60 * 60 * 1000))
}

/**
 * 日付を "YYYY/MM/DD" 形式の文字列に変換
 */
export function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}/${m}/${d}`
}

/**
 * 金額を千円単位で表示
 */
export function formatAmountInThousands(amount: number): number {
  return Math.round(amount / 1000)
}

/**
 * 共通ヘッダーを設定
 * 会社名、決算期、調書番号、項目、実施者、査閲者、完了日、査閲日
 */
export function setCommonHeader(
  ws: XLSX.WorkSheet,
  ctx: PaperContext,
  startRow: number = 0
): number {
  // Row 0: 会社名、決算期、調書番号
  ws[XLSX.utils.encode_cell({ r: startRow, c: 0 })] = { v: "会社名", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 1 })] = { v: ctx.clientName, t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 3 })] = { v: "決算期", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 4 })] = { v: `第${ctx.fiscalPeriod}期`, t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 5 })] = { v: "調書\n番号", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 6 })] = { v: ctx.paperId, t: "s" }

  // Row 1: ファイル名
  ws[XLSX.utils.encode_cell({ r: startRow + 1, c: 0 })] = {
    v: `${ctx.clientName} ${ctx.paperId} ${ctx.paperName}`,
    t: "s",
  }

  // Row 2: 項目、実施者、査閲者
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 0 })] = { v: "項　 目", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 1 })] = { v: ctx.paperName, t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 3 })] = { v: "実施者", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 4 })] = { v: ctx.preparer || "", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 5 })] = { v: "査閲者", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 6 })] = { v: ctx.reviewer || "", t: "s" }

  // Row 3: 完了日、査閲日
  ws[XLSX.utils.encode_cell({ r: startRow + 3, c: 3 })] = { v: "完了日", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 3, c: 4 })] = {
    v: ctx.completedDate ? dateToSerial(ctx.completedDate) : "",
    t: ctx.completedDate ? "n" : "s",
    z: "yyyy/mm/dd",
  }
  ws[XLSX.utils.encode_cell({ r: startRow + 3, c: 5 })] = { v: "査閲日", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 3, c: 6 })] = {
    v: ctx.reviewedDate ? dateToSerial(ctx.reviewedDate) : "",
    t: ctx.reviewedDate ? "n" : "s",
    z: "yyyy/mm/dd",
  }

  return startRow + 4
}

/**
 * 会社名：、決算期：形式のヘッダーを設定（a-1-1〜a-1-5用）
 */
export function setAlternativeHeader(
  ws: XLSX.WorkSheet,
  ctx: PaperContext,
  startRow: number = 0
): number {
  // Row 0: 会社名：、決算期：、調書番号
  ws[XLSX.utils.encode_cell({ r: startRow, c: 1 })] = { v: "会社名：", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 3 })] = { v: ctx.clientName, t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 4 })] = {
    v: `決算期：${ctx.fiscalYear}/${9}月期（第${ctx.fiscalPeriod}期）`,
    t: "s",
  }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 5 })] = { v: "調書\n番号", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 6 })] = { v: ctx.paperId, t: "s" }

  // Row 1: ファイル名
  ws[XLSX.utils.encode_cell({ r: startRow + 1, c: 0 })] = {
    v: `${ctx.clientName} ${ctx.paperId} ${ctx.paperName}`,
    t: "s",
  }

  // Row 2: 項目：、実施者、査閲者
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 1 })] = { v: "項目：", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 3 })] = { v: ctx.paperName, t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 4 })] = { v: `実施者：${ctx.preparer || ""}`, t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 5 })] = { v: `査閲者：${ctx.reviewer || ""}`, t: "s" }

  // Row 3: 完了日、査閲日
  ws[XLSX.utils.encode_cell({ r: startRow + 3, c: 4 })] = {
    v: `完了日：${ctx.completedDate ? formatDate(ctx.completedDate) : ""}`,
    t: "s",
  }
  ws[XLSX.utils.encode_cell({ r: startRow + 3, c: 5 })] = {
    v: `査閲日：${ctx.reviewedDate ? formatDate(ctx.reviewedDate) : ""}`,
    t: "s",
  }

  return startRow + 4
}

/**
 * 監査目的・監査結果セクションを設定
 */
export function setAuditPurposeAndResult(
  ws: XLSX.WorkSheet,
  startRow: number,
  purpose: string,
  result: string
): number {
  ws[XLSX.utils.encode_cell({ r: startRow, c: 0 })] = { v: `監査目的：\n${purpose}`, t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 1, c: 0 })] = { v: `監査結果：\n${result}`, t: "s" }
  return startRow + 2
}

/**
 * 重要性の基準値セクションを設定
 */
export function setMaterialitySection(
  ws: XLSX.WorkSheet,
  startRow: number,
  ctx: PaperContext
): number {
  ws[XLSX.utils.encode_cell({ r: startRow, c: 0 })] = { v: "計画時の重要性の基準値", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 1 })] = {
    v: ctx.materialityBase ? formatAmountInThousands(ctx.materialityBase) : 0,
    t: "n",
  }
  ws[XLSX.utils.encode_cell({ r: startRow, c: 2 })] = { v: "千円", t: "s" }

  ws[XLSX.utils.encode_cell({ r: startRow + 1, c: 0 })] = { v: "手続実施上の重要性", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 1, c: 1 })] = {
    v: ctx.performanceMateriality ? formatAmountInThousands(ctx.performanceMateriality) : 0,
    t: "n",
  }
  ws[XLSX.utils.encode_cell({ r: startRow + 1, c: 2 })] = { v: "千円", t: "s" }

  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 0 })] = { v: "僅少許容額", t: "s" }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 1 })] = {
    v: ctx.trivialThreshold ? formatAmountInThousands(ctx.trivialThreshold) : 0,
    t: "n",
  }
  ws[XLSX.utils.encode_cell({ r: startRow + 2, c: 2 })] = { v: "千円", t: "s" }

  return startRow + 3
}

/**
 * ワークシートの範囲を設定
 */
export function setSheetRange(ws: XLSX.WorkSheet, maxRow: number, maxCol: number): void {
  ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxRow, c: maxCol } })
}

/**
 * 新しいワークブックを作成
 */
export function createWorkbook(): XLSX.WorkBook {
  return XLSX.utils.book_new()
}

/**
 * ワークブックにシートを追加
 */
export function addSheet(wb: XLSX.WorkBook, ws: XLSX.WorkSheet, sheetName: string): void {
  XLSX.utils.book_append_sheet(wb, ws, sheetName)
}

/**
 * ワークブックをバッファに変換
 */
export function workbookToBuffer(wb: XLSX.WorkBook): Buffer {
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer
}
