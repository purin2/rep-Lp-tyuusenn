"use client"

import { useState, useEffect } from "react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { getClients } from "../clients/actions"
import { getFiscalYears, getAuditMateriality } from "./actions"
import { AccountProcedures } from "./account-procedures"

const STORAGE_KEY = "shubi_selected_client"

type Client = {
  id: string
  name: string
}

type FiscalYear = {
  id: string
  year: number
}

type AccountItem = {
  id: string
  name: string
  selected: boolean
}

// 現時点では現金預金と売掛金のみ対応
const AVAILABLE_ACCOUNTS: AccountItem[] = [
  { id: "cash", name: "現金預金", selected: false },
  { id: "accounts_receivable", name: "売掛金", selected: false },
]

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ja-JP").format(amount)
}

export default function AuditPapersPage() {
  const [step, setStep] = useState<"select" | "procedures">("select")
  const [clients, setClients] = useState<Client[]>([])
  const [fiscalYearList, setFiscalYearList] = useState<FiscalYear[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [selectedFiscalYearId, setSelectedFiscalYearId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [accounts, setAccounts] = useState<AccountItem[]>(AVAILABLE_ACCOUNTS)
  const [performanceMateriality, setPerformanceMateriality] = useState<number | null>(null)

  const selectedAccounts = accounts.filter((a) => a.selected)

  // Load clients on mount
  useEffect(() => {
    async function loadClients() {
      const data = await getClients()
      setClients(data)

      const savedClientId = localStorage.getItem(STORAGE_KEY)
      if (savedClientId && data.some((c) => c.id === savedClientId)) {
        setSelectedClientId(savedClientId)
      } else if (data.length > 0) {
        setSelectedClientId(data[0].id)
      }

      setIsLoading(false)
    }
    loadClients()
  }, [])

  // Load fiscal years when client changes
  useEffect(() => {
    async function loadFiscalYears() {
      if (!selectedClientId) {
        setFiscalYearList([])
        setSelectedFiscalYearId(null)
        return
      }

      const data = await getFiscalYears(selectedClientId)
      setFiscalYearList(data)

      if (data.length > 0) {
        setSelectedFiscalYearId(data[0].id)
      } else {
        setSelectedFiscalYearId(null)
      }
    }
    loadFiscalYears()
  }, [selectedClientId])

  // Load materiality when fiscal year changes
  useEffect(() => {
    async function loadMateriality() {
      if (!selectedClientId || !selectedFiscalYearId) {
        setPerformanceMateriality(null)
        return
      }

      const materialityData = await getAuditMateriality(selectedClientId, selectedFiscalYearId)
      const pmValue = materialityData?.performanceMateriality
        ? Number(materialityData.performanceMateriality)
        : null
      setPerformanceMateriality(pmValue)
    }
    loadMateriality()
  }, [selectedClientId, selectedFiscalYearId])

  const handleClientChange = (clientId: string) => {
    setSelectedClientId(clientId)
    localStorage.setItem(STORAGE_KEY, clientId)
  }

  const handleAccountToggle = (id: string) => {
    setAccounts((prev) =>
      prev.map((account) =>
        account.id === id ? { ...account, selected: !account.selected } : account
      )
    )
  }

  const handleNext = () => {
    if (selectedAccounts.length > 0) {
      setStep("procedures")
    }
  }

  const handleBack = () => {
    setStep("select")
  }

  if (isLoading) {
    return (
      <>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/dashboard">ダッシュボード</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>監査調書</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center">
          <p className="text-muted-foreground">読み込み中...</p>
        </div>
      </>
    )
  }

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
        <div className="flex items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink href="/dashboard">ダッシュボード</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>監査調書</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        {step === "select" ? (
          <Card>
            <CardHeader>
              <CardTitle>勘定科目の選択</CardTitle>
              <CardDescription>
                調書を作成する勘定科目を選択してください。
                {performanceMateriality !== null && (
                  <span className="ml-2 text-primary">
                    (手続実施上の重要性: {formatCurrency(performanceMateriality)}円)
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Client and Fiscal Year Selection */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="client">クライアント</Label>
                  <Select
                    value={selectedClientId || ""}
                    onValueChange={handleClientChange}
                  >
                    <SelectTrigger id="client">
                      <SelectValue placeholder="クライアントを選択" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fiscalYear">会計年度</Label>
                  <Select
                    value={selectedFiscalYearId || ""}
                    onValueChange={setSelectedFiscalYearId}
                    disabled={fiscalYearList.length === 0}
                  >
                    <SelectTrigger id="fiscalYear">
                      <SelectValue placeholder={fiscalYearList.length === 0 ? "データなし" : "会計年度を選択"} />
                    </SelectTrigger>
                    <SelectContent>
                      {fiscalYearList.map((fy) => (
                        <SelectItem key={fy.id} value={fy.id}>
                          {fy.year}年度
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {selectedClientId && selectedFiscalYearId ? (
                <>
                  <Separator />
                  {performanceMateriality === null && (
                    <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
                      手続実施上の重要性が設定されていません。監査設定ページで設定してください。
                    </div>
                  )}
                  <div className="space-y-4">
                    {accounts.map((account) => (
                      <div
                        key={account.id}
                        className="flex items-center space-x-3 rounded-lg border p-4"
                      >
                        <Checkbox
                          id={account.id}
                          checked={account.selected}
                          onCheckedChange={() => handleAccountToggle(account.id)}
                        />
                        <Label
                          htmlFor={account.id}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {account.name}
                        </Label>
                      </div>
                    ))}
                  </div>

                  {selectedAccounts.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      <span className="text-sm text-muted-foreground">選択中:</span>
                      {selectedAccounts.map((account) => (
                        <Badge key={account.id} variant="secondary">
                          {account.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button onClick={handleNext} disabled={selectedAccounts.length === 0}>
                      次へ ({selectedAccounts.length}件選択)
                    </Button>
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-center text-sm text-yellow-800">
                  {!selectedClientId
                    ? "クライアントを選択してください"
                    : "会計年度を選択してください"}
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <AccountProcedures
            selectedAccounts={selectedAccounts}
            clientId={selectedClientId!}
            fiscalYearId={selectedFiscalYearId!}
            clientName={clients.find((c) => c.id === selectedClientId)?.name || ""}
            fiscalYear={fiscalYearList.find((fy) => fy.id === selectedFiscalYearId)?.year || 0}
            onBack={handleBack}
          />
        )}
      </div>
    </>
  )
}
