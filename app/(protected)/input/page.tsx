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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FileUploader } from "./file-uploader"
import { getClients } from "../clients/actions"

const STORAGE_KEY = "shubi_selected_client"

const documentTypes = [
  {
    id: "monthly_trend",
    label: "月次推移表",
    description: "月次の勘定科目残高推移データ",
  },
  {
    id: "journal",
    label: "仕訳帳",
    description: "仕訳明細データ（日付、勘定科目、借方/貸方金額）",
  },
  {
    id: "trial_balance",
    label: "試算表",
    description: "試算表データ（勘定科目、残高）",
  },
  {
    id: "subsidiary",
    label: "補助科目内訳書",
    description: "補助科目の内訳データ",
  },
] as const

type Client = {
  id: string
  name: string
}

export default function InputPage() {
  const [activeTab, setActiveTab] = useState<string>("monthly_trend")
  const [clients, setClients] = useState<Client[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [fiscalYear, setFiscalYear] = useState<number>(new Date().getFullYear())
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadClients() {
      const data = await getClients()
      setClients(data)

      // Restore from localStorage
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

  const handleClientChange = (clientId: string) => {
    setSelectedClientId(clientId)
    localStorage.setItem(STORAGE_KEY, clientId)
  }

  // Generate fiscal year options (current year +/- 5 years)
  const currentYear = new Date().getFullYear()
  const yearOptions = Array.from({ length: 11 }, (_, i) => currentYear - 5 + i)

  if (isLoading) {
    return (
      <>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/dashboard">ダッシュボード</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>インプット</BreadcrumbPage>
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
          <Separator
            orientation="vertical"
            className="mr-2 data-[orientation=vertical]:h-4"
          />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink href="/dashboard">ダッシュボード</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>インプット</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        <Card>
          <CardHeader>
            <CardTitle>データインプット</CardTitle>
            <CardDescription>
              会計データファイル（CSV/Excel）をアップロードして、自動でDBに取り込みます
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
                  value={String(fiscalYear)}
                  onValueChange={(v) => setFiscalYear(Number(v))}
                >
                  <SelectTrigger id="fiscalYear">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}年度
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Document Type Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4">
                {documentTypes.map((doc) => (
                  <TabsTrigger key={doc.id} value={doc.id}>
                    {doc.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {documentTypes.map((doc) => (
                <TabsContent key={doc.id} value={doc.id} className="mt-4">
                  <FileUploader
                    documentType={doc.id}
                    title={doc.label}
                    description={doc.description}
                    clientId={selectedClientId}
                    fiscalYear={fiscalYear}
                  />
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
