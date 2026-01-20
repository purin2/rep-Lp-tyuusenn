"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Users, Upload, FileSpreadsheet, ClipboardList, Settings2, UserCog } from "lucide-react"

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const STORAGE_KEY = "shubi_selected_client"

const navItems = [
  {
    title: "ダッシュボード",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "インプット",
    url: "/input",
    icon: Upload,
  },
  {
    title: "会計データ",
    url: "/accounting",
    icon: FileSpreadsheet,
  },
  {
    title: "監査調書",
    url: "/audit-papers",
    icon: ClipboardList,
  },
  {
    title: "監査設定",
    url: "/audit-settings",
    icon: Settings2,
  },
]

const globalNavItems = [
  {
    title: "ユーザー一覧",
    url: "/users",
    icon: Users,
  },
]

export function NavSimple() {
  const pathname = usePathname()
  const [clientId, setClientId] = React.useState<string | null>(null)

  React.useEffect(() => {
    const savedClientId = localStorage.getItem(STORAGE_KEY)
    setClientId(savedClientId)

    // Listen for storage changes
    const handleStorage = () => {
      setClientId(localStorage.getItem(STORAGE_KEY))
    }
    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  }, [])

  const clientNavItems = clientId
    ? [
        {
          title: "チームメンバー",
          url: `/clients/${clientId}/members`,
          icon: UserCog,
        },
      ]
    : []

  return (
    <>
      <SidebarGroup>
        <SidebarGroupLabel>クライアント</SidebarGroupLabel>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.url}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.url}
                tooltip={item.title}
              >
                <Link href={item.url}>
                  <item.icon />
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          {clientNavItems.map((item) => (
            <SidebarMenuItem key={item.url}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.url}
                tooltip={item.title}
              >
                <Link href={item.url}>
                  <item.icon />
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup>
        <SidebarGroupLabel>システム</SidebarGroupLabel>
        <SidebarMenu>
          {globalNavItems.map((item) => (
            <SidebarMenuItem key={item.url}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.url}
                tooltip={item.title}
              >
                <Link href={item.url}>
                  <item.icon />
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
    </>
  )
}
