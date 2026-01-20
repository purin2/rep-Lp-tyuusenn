"use client"

import { useRouter } from "next/navigation"
import { useActionState } from "react"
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { createClient } from "../actions"

type ActionState = {
  error?: string
  success?: boolean
} | null

export default function NewClientPage() {
  const router = useRouter()

  const [state, formAction, isPending] = useActionState(
    async (_prevState: ActionState, formData: FormData) => {
      const result = await createClient(formData)
      if (result.error) {
        return { error: result.error }
      }
      if (result.success && result.client) {
        localStorage.setItem("shubi_selected_client", result.client.id)
        router.push("/dashboard")
      }
      return { success: true }
    },
    null
  )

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
                <BreadcrumbLink href="/dashboard">
                  ダッシュボード
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>新規クライアント作成</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle>新規クライアント作成</CardTitle>
            <CardDescription>
              監査クライアントの情報を入力してください
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">クライアント名</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="株式会社サンプル"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fiscalYearEndMonth">決算月</Label>
                <Select name="fiscalYearEndMonth" required>
                  <SelectTrigger>
                    <SelectValue placeholder="決算月を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                      <SelectItem key={month} value={String(month)}>
                        {month}月
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="auditType">監査種別</Label>
                <Select name="auditType" required>
                  <SelectTrigger>
                    <SelectValue placeholder="監査種別を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="companies_act">会社法監査</SelectItem>
                    <SelectItem value="fiel">金商法監査</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {state?.error && (
                <p className="text-sm text-red-500">{state.error}</p>
              )}

              <div className="flex gap-2">
                <Button type="submit" disabled={isPending}>
                  {isPending ? "作成中..." : "作成"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                >
                  キャンセル
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
