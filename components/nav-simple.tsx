"use client";

import {
	BarChart3,
	ClipboardCheck,
	Code,
	UserPlus,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/sidebar";

const recruitmentNavItems = [
	{
		title: "テスト概要",
		url: "/recruitment",
		icon: ClipboardCheck,
	},
	{
		title: "候補者管理",
		url: "/recruitment/candidates",
		icon: UserPlus,
	},
	{
		title: "問題管理",
		url: "/recruitment/problems",
		icon: Code,
	},
	{
		title: "分析",
		url: "/recruitment/analytics",
		icon: BarChart3,
	},
];

export function NavSimple() {
	const pathname = usePathname();

	return (
		<SidebarGroup>
			<SidebarGroupLabel>採用テスト</SidebarGroupLabel>
			<SidebarMenu>
				{recruitmentNavItems.map((item) => (
					<SidebarMenuItem key={item.url}>
						<SidebarMenuButton
							asChild
							isActive={pathname === item.url || pathname.startsWith(item.url + "/")}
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
	);
}
