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
import { getMonthlyBalances } from "./actions"
import { cn } from "@/lib/utils"

type MonthlyTrendViewProps = {
  clientId: string
  fiscalYearId: string
}

type MonthlyRow = {
  type: "header" | "data" | "subtotal"
  accountType?: string
  label?: string
  accountCode: string
  accountName: string
  months: Record<number, { debit: number; credit: number; balance: number }>
}

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

function formatNumber(num: number): string {
  if (num === 0) return "-"
  return num.toLocaleString("ja-JP")
}

export function MonthlyTrendView({ clientId, fiscalYearId }: MonthlyTrendViewProps) {
  const [data, setData] = useState<MonthlyRow[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      const result = await getMonthlyBalances(clientId, fiscalYearId)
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
        <p className="text-muted-foreground">月次推移表データがありません</p>
      </div>
    )
  }

  // Count actual data rows (excluding headers and subtotals)
  const dataRowCount = data.filter(row => row.type === "data").length

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="text-sm text-muted-foreground shrink-0">
        {dataRowCount.toLocaleString()}件の勘定科目
      </div>
      <div className="flex-1 min-h-0 overflow-auto rounded-md border">
        <Table>
          <TableHeader className="sticky top-0 z-20">
            <TableRow className="bg-muted hover:bg-muted">
              <TableHead className="sticky left-0 z-30 bg-muted min-w-[200px] w-[200px]">
                勘定科目
              </TableHead>
              {MONTHS.map((month) => (
                <TableHead
                  key={month}
                  className="text-right min-w-[100px] w-[100px] bg-muted"
                >
                  {month}月
                </TableHead>
              ))}
              <TableHead className="text-right min-w-[120px] w-[120px] font-bold bg-muted">
                合計
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, idx) => {
              // Calculate cumulative balance (last month with data)
              const lastMonth = [...MONTHS].reverse().find(m => row.months[m]?.balance !== undefined)
              const cumulativeBalance = lastMonth ? row.months[lastMonth]?.balance || 0 : 0

              // Header row style
              if (row.type === "header") {
                return (
                  <TableRow
                    key={`header-${idx}`}
                    className="bg-primary/10 hover:bg-primary/10 border-t-2 border-primary/30"
                  >
                    <TableCell
                      className="sticky left-0 z-10 bg-primary/10 font-bold text-primary"
                      colSpan={MONTHS.length + 2}
                    >
                      {row.accountName}
                    </TableCell>
                  </TableRow>
                )
              }

              // Subtotal row style
              if (row.type === "subtotal") {
                return (
                  <TableRow
                    key={`subtotal-${idx}`}
                    className="bg-muted/60 hover:bg-muted/60 font-semibold border-b-2 border-muted-foreground/20"
                  >
                    <TableCell className="sticky left-0 z-10 bg-muted/60 font-semibold pl-4">
                      {row.accountName}
                    </TableCell>
                    {MONTHS.map((month) => (
                      <TableCell key={month} className="text-right tabular-nums">
                        {formatNumber(row.months[month]?.balance || 0)}
                      </TableCell>
                    ))}
                    <TableCell className="text-right tabular-nums font-bold">
                      {formatNumber(cumulativeBalance)}
                    </TableCell>
                  </TableRow>
                )
              }

              // Regular data row
              return (
                <TableRow
                  key={idx}
                  className={cn(
                    "hover:bg-muted/30",
                    row.accountName.includes("計") && "bg-muted/20 font-medium"
                  )}
                >
                  <TableCell className="sticky left-0 z-10 bg-background font-medium pl-6">
                    {row.accountName}
                  </TableCell>
                  {MONTHS.map((month) => (
                    <TableCell key={month} className="text-right tabular-nums">
                      {formatNumber(row.months[month]?.balance || 0)}
                    </TableCell>
                  ))}
                  <TableCell className="text-right tabular-nums font-bold">
                    {formatNumber(cumulativeBalance)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
