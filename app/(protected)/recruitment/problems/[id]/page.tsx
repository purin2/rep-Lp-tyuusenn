import { notFound } from "next/navigation";
import { db } from "@/db";
import { problems, testCases } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { AdminHeader } from "@/components/admin-header";

interface PageProps {
	params: Promise<{ id: string }>;
}

export default async function ProblemDetailPage({ params }: PageProps) {
	const { id } = await params;

	const problem = await db.query.problems.findFirst({
		where: eq(problems.id, id),
	});

	if (!problem) {
		notFound();
	}

	const problemTestCases = await db.query.testCases.findMany({
		where: eq(testCases.problemId, id),
		orderBy: [asc(testCases.orderIndex)],
	});

	return (
		<>
			<AdminHeader
				breadcrumbs={[
					{ label: "採用テスト", href: "/recruitment" },
					{ label: "問題管理", href: "/recruitment/problems" },
					{ label: `問題${problem.id}` },
				]}
			/>
			<div className="flex flex-1 flex-col gap-4 p-4 pt-0">
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-4">
						<Button variant="ghost" size="icon" asChild>
							<Link href="/recruitment/problems">
								<ArrowLeft className="h-4 w-4" />
							</Link>
						</Button>
						<div className="flex items-center gap-4">
							<h1 className="text-2xl font-bold">
								問題{problem.id}: {problem.title}
							</h1>
							<Badge variant={problem.isActive ? "default" : "secondary"}>
								{problem.isActive ? "有効" : "無効"}
							</Badge>
							<Badge variant="outline">{problem.points}点</Badge>
						</div>
					</div>
					<Button asChild>
						<Link href={`/recruitment/problems/${problem.id}/edit`}>
							<Pencil className="h-4 w-4 mr-2" />
							編集
						</Link>
					</Button>
				</div>

			<div className="grid grid-cols-2 gap-4">
				{/* 問題文 */}
				<Card>
					<CardHeader>
						<CardTitle>問題文</CardTitle>
					</CardHeader>
					<CardContent className="prose prose-sm dark:prose-invert max-w-none">
						<div
							dangerouslySetInnerHTML={{
								__html: problem.description.replace(/\n/g, "<br />"),
							}}
						/>
					</CardContent>
				</Card>

				{/* 入出力形式 */}
				<div className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>制約</CardTitle>
						</CardHeader>
						<CardContent>
							<pre className="bg-muted p-3 rounded text-sm whitespace-pre-wrap">
								{problem.constraints}
							</pre>
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>入力形式</CardTitle>
						</CardHeader>
						<CardContent>
							<pre className="bg-muted p-3 rounded text-sm">
								{problem.inputFormat}
							</pre>
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>出力形式</CardTitle>
						</CardHeader>
						<CardContent>
							<pre className="bg-muted p-3 rounded text-sm">
								{problem.outputFormat}
							</pre>
						</CardContent>
					</Card>
				</div>
			</div>

			{/* 入出力例 */}
			<Card>
				<CardHeader>
					<CardTitle>入出力例</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="space-y-4">
						{problem.examples.map((example, idx) => (
							<div key={idx} className="grid grid-cols-2 gap-4 pb-4 border-b last:border-0">
								<div>
									<p className="text-sm text-muted-foreground mb-1">
										入力例 {idx + 1}
									</p>
									<pre className="bg-muted p-3 rounded text-sm">
										{example.input}
									</pre>
								</div>
								<div>
									<p className="text-sm text-muted-foreground mb-1">
										出力例 {idx + 1}
									</p>
									<pre className="bg-muted p-3 rounded text-sm">
										{example.output}
									</pre>
								</div>
								{example.explanation && (
									<div className="col-span-2">
										<p className="text-sm text-muted-foreground">
											説明: {example.explanation}
										</p>
									</div>
								)}
							</div>
						))}
					</div>
				</CardContent>
			</Card>

			{/* テストケース */}
			<Card>
				<CardHeader>
					<CardTitle>テストケース</CardTitle>
					<CardDescription>
						自動採点で使用されるテストケース（{problemTestCases.length}件）
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-20">#</TableHead>
								<TableHead>入力</TableHead>
								<TableHead>期待出力</TableHead>
								<TableHead className="w-24">サンプル</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{problemTestCases.map((tc, idx) => (
								<TableRow key={tc.id}>
									<TableCell>{idx + 1}</TableCell>
									<TableCell>
										<pre className="text-xs bg-muted p-2 rounded max-h-20 overflow-auto">
											{tc.input}
										</pre>
									</TableCell>
									<TableCell>
										<pre className="text-xs bg-muted p-2 rounded max-h-20 overflow-auto">
											{tc.expectedOutput}
										</pre>
									</TableCell>
									<TableCell>
										{tc.isSample ? (
											<Badge variant="outline">表示</Badge>
										) : (
											<span className="text-muted-foreground">非表示</span>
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
