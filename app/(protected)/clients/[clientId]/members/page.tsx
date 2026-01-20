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
import { getClient, getClientMembers, getAllUsers } from "./actions"
import { MembersTable } from "./members-table"
import { AddMemberDialog } from "./add-member-dialog"
import { notFound } from "next/navigation"

type Props = {
  params: Promise<{ clientId: string }>
}

export default async function ClientMembersPage({ params }: Props) {
  const { clientId } = await params

  const [client, members, allUsers] = await Promise.all([
    getClient(clientId),
    getClientMembers(clientId),
    getAllUsers(),
  ])

  if (!client) {
    notFound()
  }

  // Get users not already assigned to this client (for any role)
  const assignedUserIds = new Set(members.map((m) => m.userId))
  const availableUsers = allUsers.filter((u) => !assignedUserIds.has(u.id))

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
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink href="#">
                  {client.name}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>チームメンバー</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{client.name} - チームメンバー</CardTitle>
              <CardDescription>
                このクライアントにアサインされているメンバーを管理します
              </CardDescription>
            </div>
            <AddMemberDialog
              clientId={clientId}
              availableUsers={availableUsers}
            />
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                メンバーがアサインされていません。
              </p>
            ) : (
              <MembersTable
                members={members}
                clientId={clientId}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
