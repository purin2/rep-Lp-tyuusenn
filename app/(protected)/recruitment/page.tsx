import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq, desc, count, avg } from "drizzle-orm";
import { Users, UserCheck, Clock, Trophy } from "lucide-react";
import Link from "next/link";
import { AdminHeader } from "@/components/admin-header";

export default async function RecruitmentDashboardPage() {
	// 統計データを取得
	const [totalResult] = await db.select({ count: count() }).from(candidates);
	const totalCandidates = totalResult?.count ?? 0;

	// ステータス別カウント
	const statusCounts = await db
		.select({
			status: candidates.status,
			count: count(),
		})
		.from(candidates)
		.groupBy(candidates.status);

	const statusMap = statusCounts.reduce(
		(acc, { status, count }) => {
			acc[status] = count;
			return acc;
		},
		{} as Record<string, number>
	);

	const invited = statusMap["invited"] ?? 0;
	const inProgress = statusMap["in_progress"] ?? 0;
	const submitted = statusMap["submitted"] ?? 0;

	// 平均点（提出済みのみ）
	const [avgResult] = await db
		.select({ average: avg(candidates.score) })
		.from(candidates)
		.where(eq(candidates.status, "submitted"));
	const averageScore = avgResult?.average
		? Math.round(parseFloat(avgResult.average.toString()))
		: null;

	// 最近の候補者
	const recentCandidates = await db.query.candidates.findMany({
		orderBy: [desc(candidates.createdAt)],
		limit: 5,
	});

	return (
		<>
			<AdminHeader
				breadcrumbs={[
					{ label: "採用テスト", href: "/recruitment" },
					{ label: "ダッシュボード" },
				]}
			/>
			<div className="flex flex-1 flex-col gap-4 p-4 pt-0">
				<div className="flex items-center justify-between">
					<h1 className="text-2xl font-bold">採用テスト ダッシュボード</h1>
				</div>

				{/* 統計カード */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">総候補者数</CardTitle>
						<Users className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{totalCandidates}</div>
						<p className="text-xs text-muted-foreground">
							招待済み: {invited}名
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">受験中</CardTitle>
						<Clock className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{inProgress}</div>
						<p className="text-xs text-muted-foreground">
							現在テスト受験中
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">提出済み</CardTitle>
						<UserCheck className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{submitted}</div>
						<p className="text-xs text-muted-foreground">
							採点待ち・採点済み
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">平均点</CardTitle>
						<Trophy className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">
							{averageScore !== null ? `${averageScore}点` : "-"}
						</div>
						<p className="text-xs text-muted-foreground">
							満点: 1100点
						</p>
					</CardContent>
				</Card>
			</div>

			{/* 最近の候補者 */}
			<Card>
				<CardHeader>
					<CardTitle>最近の候補者</CardTitle>
					<CardDescription>
						直近で登録された候補者
					</CardDescription>
				</CardHeader>
				<CardContent>
					{recentCandidates.length === 0 ? (
						<p className="text-muted-foreground text-center py-4">
							候補者がまだいません
						</p>
					) : (
						<div className="space-y-4">
							{recentCandidates.map((candidate) => (
								<div
									key={candidate.id}
									className="flex items-center justify-between"
								>
									<div className="flex items-center gap-4">
										<div>
											<Link
												href={`/recruitment/candidates/${candidate.id}`}
												className="font-medium hover:underline"
											>
												{candidate.name}
											</Link>
											<p className="text-sm text-muted-foreground">
												{candidate.email}
											</p>
										</div>
									</div>
									<div className="flex items-center gap-4">
										<StatusBadge status={candidate.status} />
										{candidate.score !== null && (
											<span className="text-sm font-medium">
												{candidate.score}点
											</span>
										)}
									</div>
								</div>
							))}
						</div>
					)}
				</CardContent>
			</Card>
			</div>
		</>
	);
}

function StatusBadge({ status }: { status: string }) {
	const variants: Record<string, "default" | "secondary" | "outline"> = {
		invited: "outline",
		in_progress: "secondary",
		submitted: "default",
	};

	const labels: Record<string, string> = {
		invited: "招待済み",
		in_progress: "受験中",
		submitted: "提出済み",
	};

	return (
		<Badge variant={variants[status] ?? "outline"}>
			{labels[status] ?? status}
		</Badge>
	);
}
