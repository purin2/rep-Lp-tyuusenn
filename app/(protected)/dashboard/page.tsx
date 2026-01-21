export const dynamic = "force-dynamic"

import { AdminHeader } from "@/components/admin-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { UserPlus, Users } from "lucide-react"
import { db } from "@/db"
import { users, candidates } from "@/db/schema"
import { count } from "drizzle-orm"

export default async function DashboardPage() {
  const [[usersCount], [candidatesCount]] = await Promise.all([
    db.select({ count: count() }).from(users),
    db.select({ count: count() }).from(candidates),
  ])

  return (
    <>
      <AdminHeader
        breadcrumbs={[
          { label: "ダッシュボード", href: "/dashboard" },
          { label: "概要" },
        ]}
      />
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                候補者数
              </CardTitle>
              <UserPlus className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{candidatesCount.count}</div>
              <CardDescription>登録済み候補者</CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                ユーザー数
              </CardTitle>
              <Users className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{usersCount.count}</div>
              <CardDescription>登録済みユーザー</CardDescription>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
