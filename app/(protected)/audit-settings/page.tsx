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
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getClients } from "../clients/actions"
import { getFiscalYears, getAuditMateriality, saveAuditMateriality } from "./actions"

const STORAGE_KEY = "shubi_selected_client"

type Client = {
  id: string
  name: string
}

type FiscalYear = {
  id: string
  year: number
}

export default function AuditSettingsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [fiscalYearList, setFiscalYearList] = useState<FiscalYear[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [selectedFiscalYearId, setSelectedFiscalYearId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const [materialityBase, setMaterialityBase] = useState<string>("")
  const [performanceMateriality, setPerformanceMateriality] = useState<string>("")
  const [trivialThreshold, setTrivialThreshold] = useState<string>("")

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

  // Load materiality settings when fiscal year changes
  useEffect(() => {
    async function loadMateriality() {
      if (!selectedClientId || !selectedFiscalYearId) {
        setMaterialityBase("")
        setPerformanceMateriality("")
        setTrivialThreshold("")
        return
      }

      const data = await getAuditMateriality(selectedClientId, selectedFiscalYearId)
      if (data) {
        setMaterialityBase(data.materialityBase ?? "")
        setPerformanceMateriality(data.performanceMateriality ?? "")
        setTrivialThreshold(data.trivialThreshold ?? "")
      } else {
        setMaterialityBase("")
        setPerformanceMateriality("")
        setTrivialThreshold("")
      }
    }
    loadMateriality()
  }, [selectedClientId, selectedFiscalYearId])

  const handleClientChange = (clientId: string) => {
    setSelectedClientId(clientId)
    localStorage.setItem(STORAGE_KEY, clientId)
  }

  const handleSave = async () => {
    if (!selectedClientId || !selectedFiscalYearId) return

    setIsSaving(true)
    try {
      await saveAuditMateriality({
        clientId: selectedClientId,
        fiscalYearId: selectedFiscalYearId,
        materialityBase,
        performanceMateriality,
        trivialThreshold,
      })
    } finally {
      setIsSaving(false)
    }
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
                  <BreadcrumbPage>監査設定</BreadcrumbPage>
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
                <BreadcrumbPage>監査設定</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        <Card>
          <CardHeader>
            <CardTitle>重要性の基準値設定</CardTitle>
            <CardDescription>
              監査における重要性の基準値を設定します。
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
                <div className="grid gap-6 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="materialityBase">重要性の基準値</Label>
                    <Input
                      id="materialityBase"
                      type="number"
                      placeholder="例: 10000000"
                      value={materialityBase}
                      onChange={(e) => setMaterialityBase(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      財務諸表全体に対する重要性の基準値
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="performanceMateriality">手続実施上の重要性</Label>
                    <Input
                      id="performanceMateriality"
                      type="number"
                      placeholder="例: 7500000"
                      value={performanceMateriality}
                      onChange={(e) => setPerformanceMateriality(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      個別の監査手続を実施する際の基準値
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="trivialThreshold">僅少許容額</Label>
                    <Input
                      id="trivialThreshold"
                      type="number"
                      placeholder="例: 500000"
                      value={trivialThreshold}
                      onChange={(e) => setTrivialThreshold(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      明らかに僅少として扱う金額の閾値
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving ? "保存中..." : "保存"}
                  </Button>
                </div>
              </>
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
