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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { ChevronRight } from "lucide-react"
import { getSubsidiaryAccounts } from "./actions"

type SubsidiaryViewProps = {
  clientId: string
  fiscalYearId: string
}

type SubsidiaryData = {
  accountCode: string
  accountName: string
  subsidiaries: {
    subAccountCode: string
    subAccountName: string
    balance: number
  }[]
  total: number
}

function formatNumber(num: number): string {
  if (num === 0) return "-"
  return num.toLocaleString("ja-JP")
}

function SubsidiaryAccountRow({ account }: { account: SubsidiaryData }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <TableRow className="cursor-pointer hover:bg-muted/50 bg-muted/30">
          <TableCell className="font-mono text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <ChevronRight
                className={`h-4 w-4 transition-transform ${isOpen ? "rotate-90" : ""}`}
              />
              {account.accountCode}
            </div>
          </TableCell>
          <TableCell className="font-medium">{account.accountName}</TableCell>
          <TableCell className="text-right tabular-nums font-medium">
            {formatNumber(account.total)}
          </TableCell>
          <TableCell className="text-sm text-muted-foreground">
            {account.subsidiaries.length}件
          </TableCell>
        </TableRow>
      </CollapsibleTrigger>
      <CollapsibleContent asChild>
        <>
          {account.subsidiaries.map((sub, idx) => (
            <TableRow key={idx} className="bg-background">
              <TableCell className="font-mono text-sm text-muted-foreground pl-10">
                {sub.subAccountCode}
              </TableCell>
              <TableCell className="pl-6">{sub.subAccountName}</TableCell>
              <TableCell
                className={`text-right tabular-nums ${
                  sub.balance < 0 ? "text-red-600" : ""
                }`}
              >
                {formatNumber(sub.balance)}
              </TableCell>
              <TableCell></TableCell>
            </TableRow>
          ))}
        </>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function SubsidiaryView({ clientId, fiscalYearId }: SubsidiaryViewProps) {
  const [data, setData] = useState<SubsidiaryData[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      const result = await getSubsidiaryAccounts(clientId, fiscalYearId)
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
        <p className="text-muted-foreground">補助科目内訳データがありません</p>
      </div>
    )
  }

  // Calculate grand total
  const grandTotal = data.reduce((sum, account) => sum + account.total, 0)
  const totalSubsidiaries = data.reduce(
    (sum, account) => sum + account.subsidiaries.length,
    0
  )

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{data.length}件の勘定科目</span>
          <span>・</span>
          <span>{totalSubsidiaries}件の補助科目</span>
        </div>
        <div className="text-sm text-muted-foreground">
          クリックで展開
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-auto rounded-md border">
        <Table>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="bg-muted hover:bg-muted">
              <TableHead className="w-[120px] bg-muted">コード</TableHead>
              <TableHead className="min-w-[200px] bg-muted">科目名</TableHead>
              <TableHead className="text-right w-[150px] bg-muted">残高</TableHead>
              <TableHead className="w-[100px] bg-muted">補助科目数</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((account, idx) => (
              <SubsidiaryAccountRow key={idx} account={account} />
            ))}
            {/* Grand total row */}
            <TableRow className="bg-primary/10 font-bold">
              <TableCell></TableCell>
              <TableCell>総合計</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(grandTotal)}
              </TableCell>
              <TableCell className="text-muted-foreground font-normal">
                {totalSubsidiaries}件
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
