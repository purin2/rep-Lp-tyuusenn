export const dynamic = "force-dynamic"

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
import { getUsers, getCurrentUserWithRole } from "./actions"
import { UsersTable } from "./users-table"
import { CreateUserDialog } from "./create-user-dialog"

export default async function UsersPage() {
  const [userList, currentUser] = await Promise.all([
    getUsers(),
    getCurrentUserWithRole(),
  ])

  const isOwner = currentUser?.role === "owner"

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
                <BreadcrumbPage>ユーザー一覧</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>ユーザー一覧</CardTitle>
              <CardDescription>
                システムに登録されているユーザーを管理します
              </CardDescription>
            </div>
            {isOwner && <CreateUserDialog />}
          </CardHeader>
          <CardContent>
            {userList.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                ユーザーがいません。
              </p>
            ) : (
              <UsersTable
                users={userList}
                currentUserId={currentUser?.id}
                isOwner={isOwner}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
