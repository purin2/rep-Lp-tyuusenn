"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Download, FileSpreadsheet, Loader2, PackageCheck, SquareCheck, Square } from "lucide-react"
import JSZip from "jszip"

type AccountItem = {
  id: string
  name: string
  selected: boolean
}

type AuditPaper = {
  id: string
  name: string
  description: string
  required: boolean
}

// 現金預金の調書体系
const cashPapers: AuditPaper[] = [
  { id: "a-1-0", name: "手続書", description: "現預金の監査手続きの方針を記載", required: true },
  { id: "a-1-1", name: "リード", description: "個別調書の取りまとめ", required: true },
  { id: "a-1-2", name: "預金増減", description: "前期・当期の残高比較分析", required: true },
  { id: "a-1-3", name: "外貨換算の検討", description: "外貨資産の換算レート検証", required: false },
  { id: "a-1-4", name: "簡易CF分析", description: "PL/BSからの簡易CFで異常検出", required: true },
  { id: "a-1-5", name: "残高確認手続き", description: "預金先への確認状発送・回収", required: true },
]

// 売掛金の調書体系
const arPapers: AuditPaper[] = [
  { id: "a-2-0", name: "手続書", description: "売掛金の監査手続きの方針を記載", required: true },
  { id: "a-2-1", name: "リード", description: "個別調書の取りまとめ", required: true },
  { id: "a-2-2", name: "増減分析", description: "取引先別の残高増減分析", required: true },
  { id: "a-2-3", name: "実在性検討", description: "残高確認状による帳簿残高の検証", required: true },
  { id: "a-2-4", name: "関係会社売掛金", description: "関連会社への売掛金残高検証", required: false },
]

const papersByAccount: Record<string, AuditPaper[]> = {
  cash: cashPapers,
  accounts_receivable: arPapers,
}

type AccountProceduresProps = {
  selectedAccounts: AccountItem[]
  clientId: string
  fiscalYearId: string
  clientName: string
  fiscalYear: number
  onBack: () => void
}

export function AccountProcedures({
  selectedAccounts,
  clientId,
  fiscalYearId,
  clientName,
  fiscalYear,
  onBack,
}: AccountProceduresProps) {
  const [downloadingPaper, setDownloadingPaper] = useState<string | null>(null)
  const [isDownloadingAll, setIsDownloadingAll] = useState(false)
  const [checkedPapers, setCheckedPapers] = useState<Record<string, Set<string>>>(() => {
    const initial: Record<string, Set<string>> = {}
    selectedAccounts.forEach((account) => {
      initial[account.id] = new Set<string>()
    })
    return initial
  })

  const handleTogglePaper = (accountId: string, paperId: string) => {
    setCheckedPapers((prev) => {
      const newSet = new Set(prev[accountId])
      if (newSet.has(paperId)) {
        newSet.delete(paperId)
      } else {
        newSet.add(paperId)
      }
      return { ...prev, [accountId]: newSet }
    })
  }

  const handleSelectAll = (accountId: string) => {
    const papers = papersByAccount[accountId] || []
    setCheckedPapers((prev) => {
      const currentSet = prev[accountId]
      const allSelected = papers.every((p) => currentSet.has(p.id))
      if (allSelected) {
        // 全解除
        return { ...prev, [accountId]: new Set<string>() }
      } else {
        // 全選択
        return { ...prev, [accountId]: new Set(papers.map((p) => p.id)) }
      }
    })
  }

  const getSelectedCount = (accountId: string): number => {
    return checkedPapers[accountId]?.size || 0
  }

  const getTotalSelectedCount = (): number => {
    return Object.values(checkedPapers).reduce((sum, set) => sum + set.size, 0)
  }

  const handleDownload = async (accountId: string, paperId: string, paperName: string) => {
    setDownloadingPaper(paperId)
    try {
      const params = new URLSearchParams({
        paperId,
        clientId,
        fiscalYearId,
        clientName,
        fiscalYear: String(fiscalYear),
      })
      const response = await fetch(`/api/audit-papers/download?${params}`)

      if (!response.ok) {
        throw new Error("ダウンロードに失敗しました")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${clientName} ${paperId} ${paperName}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error("Download error:", error)
      alert("ダウンロードに失敗しました")
    } finally {
      setDownloadingPaper(null)
    }
  }

  const handleDownloadSelected = async (accountId: string) => {
    const selectedPaperIds = Array.from(checkedPapers[accountId] || [])
    if (selectedPaperIds.length === 0) return

    setIsDownloadingAll(true)
    try {
      const papers = papersByAccount[accountId] || []
      const zip = new JSZip()

      for (const paperId of selectedPaperIds) {
        const paper = papers.find((p) => p.id === paperId)
        if (!paper) continue

        const params = new URLSearchParams({
          paperId,
          clientId,
          fiscalYearId,
          clientName,
          fiscalYear: String(fiscalYear),
        })
        const response = await fetch(`/api/audit-papers/download?${params}`)

        if (!response.ok) {
          console.error(`Failed to download ${paperId}`)
          continue
        }

        const blob = await response.blob()
        const fileName = `${clientName} ${paperId} ${paper.name}.xlsx`
        zip.file(fileName, blob)
      }

      const zipBlob = await zip.generateAsync({ type: "blob" })
      const url = window.URL.createObjectURL(zipBlob)
      const a = document.createElement("a")
      a.href = url
      const accountName = selectedAccounts.find((acc) => acc.id === accountId)?.name || accountId
      a.download = `${clientName}_${accountName}_調書.zip`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error("Download error:", error)
      alert("ダウンロードに失敗しました")
    } finally {
      setIsDownloadingAll(false)
    }
  }

  const handleDownloadAll = async () => {
    const totalSelected = getTotalSelectedCount()
    if (totalSelected === 0) return

    setIsDownloadingAll(true)
    try {
      const zip = new JSZip()

      for (const account of selectedAccounts) {
        const selectedPaperIds = Array.from(checkedPapers[account.id] || [])
        if (selectedPaperIds.length === 0) continue

        const papers = papersByAccount[account.id] || []
        const folder = zip.folder(account.name)

        for (const paperId of selectedPaperIds) {
          const paper = papers.find((p) => p.id === paperId)
          if (!paper) continue

          const params = new URLSearchParams({
            paperId,
            clientId,
            fiscalYearId,
            clientName,
            fiscalYear: String(fiscalYear),
          })
          const response = await fetch(`/api/audit-papers/download?${params}`)

          if (!response.ok) {
            console.error(`Failed to download ${paperId}`)
            continue
          }

          const blob = await response.blob()
          const fileName = `${clientName} ${paperId} ${paper.name}.xlsx`
          folder?.file(fileName, blob)
        }
      }

      const zipBlob = await zip.generateAsync({ type: "blob" })
      const url = window.URL.createObjectURL(zipBlob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${clientName}_監査調書.zip`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error("Download error:", error)
      alert("ダウンロードに失敗しました")
    } finally {
      setIsDownloadingAll(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>監査調書のダウンロード</CardTitle>
            <CardDescription>
              各勘定科目の監査調書をダウンロードできます。
              <span className="ml-2 text-primary">
                ({clientName} / {fiscalYear}年度)
              </span>
            </CardDescription>
          </div>
          {getTotalSelectedCount() > 0 && (
            <Button
              onClick={handleDownloadAll}
              disabled={isDownloadingAll}
            >
              {isDownloadingAll ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <PackageCheck className="mr-2 h-4 w-4" />
              )}
              選択した調書を一括ダウンロード ({getTotalSelectedCount()}件)
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <Tabs defaultValue={selectedAccounts[0]?.id}>
          <TabsList>
            {selectedAccounts.map((account) => (
              <TabsTrigger key={account.id} value={account.id}>
                {account.name}
                {getSelectedCount(account.id) > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {getSelectedCount(account.id)}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          {selectedAccounts.map((account) => {
            const papers = papersByAccount[account.id] || []
            const allSelected = papers.length > 0 && papers.every((p) => checkedPapers[account.id]?.has(p.id))
            const someSelected = papers.some((p) => checkedPapers[account.id]?.has(p.id))

            return (
              <TabsContent key={account.id} value={account.id} className="mt-4">
                {/* 全選択/解除とまとめてダウンロードボタン */}
                <div className="mb-4 flex items-center justify-between rounded-lg border border-dashed bg-muted/50 p-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSelectAll(account.id)}
                    className="gap-2"
                  >
                    {allSelected ? (
                      <SquareCheck className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                    {allSelected ? "全て解除" : "全て選択"}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownloadSelected(account.id)}
                    disabled={!someSelected || isDownloadingAll}
                  >
                    {isDownloadingAll ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    選択した調書をダウンロード ({getSelectedCount(account.id)}件)
                  </Button>
                </div>

                <div className="max-h-[calc(100vh-500px)] space-y-3 overflow-y-auto pr-2">
                  {papers.map((paper) => {
                    const isChecked = checkedPapers[account.id]?.has(paper.id)

                    return (
                      <div
                        key={paper.id}
                        className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
                          isChecked ? "border-primary bg-primary/5" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            id={`${account.id}-${paper.id}`}
                            checked={isChecked}
                            onCheckedChange={() => handleTogglePaper(account.id, paper.id)}
                          />
                          <FileSpreadsheet className="h-5 w-5 text-green-600" />
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm text-muted-foreground">
                                {paper.id}
                              </span>
                              <span className="font-medium">{paper.name}</span>
                              {!paper.required && (
                                <Badge variant="outline" className="text-xs">
                                  省略可
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {paper.description}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(account.id, paper.id, paper.name)}
                          disabled={downloadingPaper === paper.id || isDownloadingAll}
                        >
                          {downloadingPaper === paper.id ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="mr-2 h-4 w-4" />
                          )}
                          ダウンロード
                        </Button>
                      </div>
                    )
                  })}
                </div>
              </TabsContent>
            )
          })}
        </Tabs>

        <div className="flex justify-start">
          <Button variant="outline" onClick={onBack}>
            戻る
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
