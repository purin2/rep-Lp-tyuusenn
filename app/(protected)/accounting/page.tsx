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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getClients } from "../clients/actions"
import { getFiscalYears } from "./actions"
import { MonthlyTrendView } from "./monthly-trend-view"
import { TrialBalanceView } from "./trial-balance-view"
import { JournalView } from "./journal-view"
import { SubsidiaryView } from "./subsidiary-view"

const STORAGE_KEY = "shubi_selected_client"

type Client = {
  id: string
  name: string
}

type FiscalYear = {
  id: string
  year: number
}

export default function AccountingPage() {
  const [activeTab, setActiveTab] = useState<string>("monthly_trend")
  const [clients, setClients] = useState<Client[]>([])
  const [fiscalYearList, setFiscalYearList] = useState<FiscalYear[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [selectedFiscalYearId, setSelectedFiscalYearId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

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

  const handleClientChange = (clientId: string) => {
    setSelectedClientId(clientId)
    localStorage.setItem(STORAGE_KEY, clientId)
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
                  <BreadcrumbPage>会計データ</BreadcrumbPage>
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
                <BreadcrumbPage>会計データ</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0 min-h-0 overflow-hidden">
        <Card className="flex flex-col min-h-0 flex-1 overflow-hidden">
          <CardHeader className="shrink-0">
            <CardTitle>会計データ閲覧</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-6 min-h-0 flex-1 overflow-hidden">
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

            {/* Data Views */}
            {selectedClientId && selectedFiscalYearId ? (
              <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0">
                <div className="shrink-0 overflow-x-auto">
                  <TabsList className="inline-flex w-auto min-w-full">
                    <TabsTrigger value="monthly_trend" className="flex-1 min-w-[100px]">月次推移表</TabsTrigger>
                    <TabsTrigger value="trial_balance" className="flex-1 min-w-[100px]">試算表</TabsTrigger>
                    <TabsTrigger value="journal" className="flex-1 min-w-[100px]">仕訳帳</TabsTrigger>
                    <TabsTrigger value="subsidiary" className="flex-1 min-w-[100px]">補助科目内訳</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="monthly_trend" className="mt-4 flex-1 min-h-0 data-[state=active]:flex data-[state=active]:flex-col">
                  <MonthlyTrendView
                    clientId={selectedClientId}
                    fiscalYearId={selectedFiscalYearId}
                  />
                </TabsContent>
                <TabsContent value="trial_balance" className="mt-4 flex-1 min-h-0 data-[state=active]:flex data-[state=active]:flex-col">
                  <TrialBalanceView
                    clientId={selectedClientId}
                    fiscalYearId={selectedFiscalYearId}
                  />
                </TabsContent>
                <TabsContent value="journal" className="mt-4 flex-1 min-h-0 data-[state=active]:flex data-[state=active]:flex-col">
                  <JournalView
                    clientId={selectedClientId}
                    fiscalYearId={selectedFiscalYearId}
                  />
                </TabsContent>
                <TabsContent value="subsidiary" className="mt-4 flex-1 min-h-0 data-[state=active]:flex data-[state=active]:flex-col">
                  <SubsidiaryView
                    clientId={selectedClientId}
                    fiscalYearId={selectedFiscalYearId}
                  />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-center text-sm text-yellow-800">
                {!selectedClientId
                  ? "クライアントを選択してください"
                  : "会計データがありません。インプットページからデータをアップロードしてください。"}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
