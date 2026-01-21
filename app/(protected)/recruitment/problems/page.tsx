import { db } from "@/db";
import { problems } from "@/db/schema";
import { asc } from "drizzle-orm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import Link from "next/link";
import { AdminHeader } from "@/components/admin-header";

export default async function ProblemsPage() {
	const problemList = await db.query.problems.findMany({
		orderBy: [asc(problems.orderIndex)],
	});

	return (
		<>
			<AdminHeader
				breadcrumbs={[
					{ label: "採用テスト", href: "/recruitment" },
					{ label: "問題管理" },
				]}
			/>
			<div className="flex flex-1 flex-col gap-4 p-4 pt-0">
				<div className="flex items-center justify-between">
					<h1 className="text-2xl font-bold">問題管理</h1>
				</div>

				<Card>
				<CardHeader>
					<CardTitle>問題一覧</CardTitle>
					<CardDescription>
						テストで出題される問題の一覧です。問題の追加・編集は管理者のみ可能です。
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-20">ID</TableHead>
								<TableHead>タイトル</TableHead>
								<TableHead className="w-24">配点</TableHead>
								<TableHead className="w-24">ステータス</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{problemList.map((problem) => (
								<TableRow key={problem.id}>
									<TableCell className="font-medium">
										<Link
											href={`/recruitment/problems/${problem.id}`}
											className="hover:underline"
										>
											{problem.id}
										</Link>
									</TableCell>
									<TableCell>
										<Link
											href={`/recruitment/problems/${problem.id}`}
											className="hover:underline"
										>
											{problem.title}
										</Link>
									</TableCell>
									<TableCell>{problem.points}点</TableCell>
									<TableCell>
										{problem.isActive ? (
											<Badge>有効</Badge>
										) : (
											<Badge variant="secondary">無効</Badge>
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
			</div>
		</>
	);
}
