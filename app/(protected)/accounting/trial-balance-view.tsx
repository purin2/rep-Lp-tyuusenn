"use client"

import { useState, useEffect } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getTrialBalance } from "./actions"

type TrialBalanceViewProps = {
  clientId: string
  fiscalYearId: string
}

type TrialBalanceRow = {
  accountCode: string
  accountName: string
  debitAmount: number
  creditAmount: number
  balance: number
}

function formatNumber(num: number): string {
  if (num === 0) return "-"
  return num.toLocaleString("ja-JP")
}

export function TrialBalanceView({ clientId, fiscalYearId }: TrialBalanceViewProps) {
  const [data, setData] = useState<TrialBalanceRow[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      const result = await getTrialBalance(clientId, fiscalYearId)
      setData(result)
      setIsLoading(false)
    }
    loadData()
  }, [clientId, fiscalYearId])

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-muted-foreground">読み込み中...</p>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-muted-foreground">試算表データがありません</p>
      </div>
    )
  }

  // Calculate totals
  const totals = data.reduce(
    (acc, row) => ({
      debit: acc.debit + row.debitAmount,
      credit: acc.credit + row.creditAmount,
    }),
    { debit: 0, credit: 0 }
  )

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between shrink-0">
        <div className="text-sm text-muted-foreground">
          {data.length.toLocaleString()}件の勘定科目
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">借方・貸方差額:</span>
          <span className={totals.debit === totals.credit ? "text-green-600" : "text-red-600 font-medium"}>
            {formatNumber(Math.abs(totals.debit - totals.credit))}
            {totals.debit === totals.credit ? " (一致)" : " (不一致)"}
          </span>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-auto rounded-md border">
        <Table>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="bg-muted hover:bg-muted">
              <TableHead className="w-[100px] bg-muted">コード</TableHead>
              <TableHead className="min-w-[200px] bg-muted">勘定科目</TableHead>
              <TableHead className="text-right w-[150px] bg-muted">借方金額</TableHead>
              <TableHead className="text-right w-[150px] bg-muted">貸方金額</TableHead>
              <TableHead className="text-right w-[150px] bg-muted">残高</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, idx) => {
              const isSummary = row.accountName.includes("計") || row.accountName.includes("合計")
              return (
                <TableRow
                  key={idx}
                  className={isSummary ? "bg-muted/30 font-medium" : ""}
                >
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {row.accountCode || "-"}
                  </TableCell>
                  <TableCell className="font-medium">{row.accountName}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(row.debitAmount)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(row.creditAmount)}
                  </TableCell>
                  <TableCell
                    className={`text-right tabular-nums font-medium ${
                      row.balance < 0 ? "text-red-600" : ""
                    }`}
                  >
                    {formatNumber(row.balance)}
                  </TableCell>
                </TableRow>
              )
            })}
            {/* Totals row */}
            <TableRow className="bg-primary/10 font-bold">
              <TableCell></TableCell>
              <TableCell>合計</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(totals.debit)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(totals.credit)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(totals.debit - totals.credit)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
