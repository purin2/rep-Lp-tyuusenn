"use client"

import { useState, useEffect, useRef } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { getJournalEntries } from "./actions"

type JournalViewProps = {
  clientId: string
  fiscalYearId: string
}

type JournalEntry = {
  id: string
  entryDate: string | null
  entryNumber: string | null
  accountCode: string
  accountName: string
  subAccountCode: string | null
  subAccountName: string | null
  debitAmount: number
  creditAmount: number
  description: string | null
}

const PAGE_SIZE = 50

function formatNumber(num: number): string {
  if (num === 0) return "-"
  return num.toLocaleString("ja-JP")
}

function formatDate(date: string | null): string {
  if (!date) return "-"
  return new Date(date).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
}

export function JournalView({ clientId, fiscalYearId }: JournalViewProps) {
  const [data, setData] = useState<JournalEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const prevClientId = useRef(clientId)
  const prevFiscalYearId = useRef(fiscalYearId)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      const result = await getJournalEntries(
        clientId,
        fiscalYearId,
        PAGE_SIZE + 1,
        page * PAGE_SIZE
      )
      setHasMore(result.length > PAGE_SIZE)
      setData(result.slice(0, PAGE_SIZE))
      setIsLoading(false)
    }
    loadData()
  }, [clientId, fiscalYearId, page])

  // Reset page when client/fiscal year changes
  useEffect(() => {
    if (prevClientId.current !== clientId || prevFiscalYearId.current !== fiscalYearId) {
      setPage(0)
      prevClientId.current = clientId
      prevFiscalYearId.current = fiscalYearId
    }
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
        <p className="text-muted-foreground">仕訳帳データがありません</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between shrink-0">
        <div className="text-sm text-muted-foreground">
          {page * PAGE_SIZE + 1} - {page * PAGE_SIZE + data.length}件目を表示
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            <ChevronLeft className="h-4 w-4" />
            前へ
          </Button>
          <span className="text-sm text-muted-foreground">
            ページ {page + 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => p + 1)}
            disabled={!hasMore}
          >
            次へ
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-auto rounded-md border">
        <Table>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="bg-muted hover:bg-muted">
              <TableHead className="w-[100px] bg-muted">日付</TableHead>
              <TableHead className="w-[80px] bg-muted">伝票番号</TableHead>
              <TableHead className="w-[80px] bg-muted">コード</TableHead>
              <TableHead className="min-w-[150px] bg-muted">勘定科目</TableHead>
              <TableHead className="w-[80px] bg-muted">補助コード</TableHead>
              <TableHead className="min-w-[120px] bg-muted">補助科目</TableHead>
              <TableHead className="text-right w-[120px] bg-muted">借方金額</TableHead>
              <TableHead className="text-right w-[120px] bg-muted">貸方金額</TableHead>
              <TableHead className="min-w-[200px] bg-muted">摘要</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((entry, idx) => (
              <TableRow key={entry.id || idx}>
                <TableCell className="font-mono text-sm">
                  {formatDate(entry.entryDate)}
                </TableCell>
                <TableCell className="font-mono text-sm text-muted-foreground">
                  {entry.entryNumber || "-"}
                </TableCell>
                <TableCell className="font-mono text-sm text-muted-foreground">
                  {entry.accountCode || "-"}
                </TableCell>
                <TableCell className="font-medium">{entry.accountName}</TableCell>
                <TableCell className="font-mono text-sm text-muted-foreground">
                  {entry.subAccountCode || "-"}
                </TableCell>
                <TableCell>{entry.subAccountName || "-"}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(entry.debitAmount)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(entry.creditAmount)}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {entry.description || "-"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
