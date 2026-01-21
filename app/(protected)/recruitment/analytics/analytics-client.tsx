"use client";

import { useEffect, useState } from "react";
import {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
	RadarChart,
	PolarGrid,
	PolarAngleAxis,
	PolarRadiusAxis,
	Radar,
	Legend,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Users, TrendingUp, Calculator, BarChart3, AlertCircle } from "lucide-react";

type AnalyticsData = {
	totalCandidates: number;
	submittedCount: number;
	averageScore: number;
	medianScore: number;
	standardDeviation: number;
	scoreDistribution: { range: string; count: number }[];
	problemStats: { problemId: string; title: string; avgScore: number; maxScore: number }[];
	candidateScores: { id: string; name: string; totalScore: number; scores: Record<string, number> }[];
};

export function AnalyticsClient() {
	const [data, setData] = useState<AnalyticsData | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		async function fetchAnalytics() {
			try {
				const response = await fetch("/api/admin/analytics");
				if (!response.ok) {
					throw new Error("データの取得に失敗しました");
				}
				const result = await response.json();
				setData(result);
			} catch (err) {
				setError(err instanceof Error ? err.message : "エラーが発生しました");
			} finally {
				setLoading(false);
			}
		}

		fetchAnalytics();
	}, []);

	if (loading) {
		return <AnalyticsSkeleton />;
	}

	if (error) {
		return (
			<Alert variant="destructive">
				<AlertCircle className="h-4 w-4" />
				<AlertDescription>{error}</AlertDescription>
			</Alert>
		);
	}

	if (!data) {
		return null;
	}

	// レーダーチャート用データ変換
	const radarData = data.problemStats.map((problem) => {
		const result: Record<string, string | number> = {
			problem: problem.problemId,
			fullMark: problem.maxScore,
		};
		// 上位5名の候補者のスコアを追加
		data.candidateScores.slice(0, 5).forEach((candidate) => {
			result[candidate.name] = candidate.scores[problem.problemId] ?? 0;
		});
		return result;
	});

	// 問題別平均スコアの正答率変換
	const problemRateData = data.problemStats.map((problem) => ({
		name: problem.problemId,
		title: problem.title,
		avgScore: problem.avgScore,
		maxScore: problem.maxScore,
		rate: problem.maxScore > 0 ? Math.round((problem.avgScore / problem.maxScore) * 100) : 0,
	}));

	return (
		<div className="flex flex-col gap-6">
			{/* 統計サマリーカード */}
			<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
				<StatCard
					title="受験者数"
					value={`${data.submittedCount} / ${data.totalCandidates}`}
					description="提出済み / 全体"
					icon={<Users className="h-4 w-4" />}
				/>
				<StatCard
					title="平均点"
					value={`${data.averageScore}点`}
					description="提出済み候補者の平均"
					icon={<TrendingUp className="h-4 w-4" />}
				/>
				<StatCard
					title="中央値"
					value={`${data.medianScore}点`}
					description="スコアの中央値"
					icon={<BarChart3 className="h-4 w-4" />}
				/>
				<StatCard
					title="標準偏差"
					value={`${data.standardDeviation}`}
					description="スコアのばらつき"
					icon={<Calculator className="h-4 w-4" />}
				/>
			</div>

			{/* グラフエリア */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{/* スコア分布ヒストグラム */}
				<Card>
					<CardHeader>
						<CardTitle>スコア分布</CardTitle>
						<CardDescription>候補者の総合スコアのヒストグラム</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="h-64">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={data.scoreDistribution}>
									<CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
									<XAxis
										dataKey="range"
										tick={{ fontSize: 12 }}
										className="text-muted-foreground"
										angle={-45}
										textAnchor="end"
										height={60}
									/>
									<YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" />
									<Tooltip
										contentStyle={{
											backgroundColor: "hsl(var(--background))",
											border: "1px solid hsl(var(--border))",
											borderRadius: "8px",
										}}
										formatter={(value: number) => [`${value}人`, "人数"]}
									/>
									<Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
								</BarChart>
							</ResponsiveContainer>
						</div>
					</CardContent>
				</Card>

				{/* 問題別平均スコア */}
				<Card>
					<CardHeader>
						<CardTitle>問題別平均スコア</CardTitle>
						<CardDescription>各問題の平均スコアと配点</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="h-64">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={problemRateData} layout="vertical">
									<CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
									<XAxis type="number" tick={{ fontSize: 12 }} className="text-muted-foreground" />
									<YAxis
										dataKey="name"
										type="category"
										tick={{ fontSize: 12 }}
										className="text-muted-foreground"
										width={60}
									/>
									<Tooltip
										contentStyle={{
											backgroundColor: "hsl(var(--background))",
											border: "1px solid hsl(var(--border))",
											borderRadius: "8px",
										}}
										formatter={(value: number, name: string) => {
											if (name === "avgScore") return [`${value}点`, "平均スコア"];
											if (name === "maxScore") return [`${value}点`, "配点"];
											return [value, name];
										}}
									/>
									<Legend />
									<Bar dataKey="avgScore" name="平均スコア" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
									<Bar dataKey="maxScore" name="配点" fill="hsl(var(--muted))" radius={[0, 4, 4, 0]} />
								</BarChart>
							</ResponsiveContainer>
						</div>
					</CardContent>
				</Card>

				{/* 候補者比較レーダーチャート */}
				{data.candidateScores.length > 0 && data.problemStats.length > 0 && (
					<Card className="lg:col-span-2">
						<CardHeader>
							<CardTitle>候補者比較</CardTitle>
							<CardDescription>上位5名の候補者の問題別スコア比較</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="h-80">
								<ResponsiveContainer width="100%" height="100%">
									<RadarChart data={radarData}>
										<PolarGrid className="stroke-muted" />
										<PolarAngleAxis dataKey="problem" tick={{ fontSize: 12 }} />
										<PolarRadiusAxis tick={{ fontSize: 10 }} />
										{data.candidateScores.slice(0, 5).map((candidate, index) => (
											<Radar
												key={candidate.id}
												name={candidate.name}
												dataKey={candidate.name}
												stroke={RADAR_COLORS[index % RADAR_COLORS.length]}
												fill={RADAR_COLORS[index % RADAR_COLORS.length]}
												fillOpacity={0.2}
											/>
										))}
										<Legend />
										<Tooltip
											contentStyle={{
												backgroundColor: "hsl(var(--background))",
												border: "1px solid hsl(var(--border))",
												borderRadius: "8px",
											}}
										/>
									</RadarChart>
								</ResponsiveContainer>
							</div>
						</CardContent>
					</Card>
				)}
			</div>

			{/* 詳細テーブル */}
			{data.candidateScores.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>候補者スコア詳細</CardTitle>
						<CardDescription>提出済み候補者のスコア一覧（上位20名）</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="overflow-x-auto">
							<table className="w-full text-sm">
								<thead>
									<tr className="border-b">
										<th className="text-left py-2 px-3 font-medium">順位</th>
										<th className="text-left py-2 px-3 font-medium">名前</th>
										<th className="text-right py-2 px-3 font-medium">合計</th>
										{data.problemStats.map((problem) => (
											<th key={problem.problemId} className="text-right py-2 px-3 font-medium">
												{problem.problemId}
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									{data.candidateScores.map((candidate, index) => (
										<tr key={candidate.id} className="border-b hover:bg-muted/50">
											<td className="py-2 px-3">{index + 1}</td>
											<td className="py-2 px-3">{candidate.name}</td>
											<td className="text-right py-2 px-3 font-medium">{candidate.totalScore}</td>
											{data.problemStats.map((problem) => (
												<td key={problem.problemId} className="text-right py-2 px-3">
													{candidate.scores[problem.problemId] ?? "-"}
												</td>
											))}
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}

// 統計カードコンポーネント
function StatCard({
	title,
	value,
	description,
	icon,
}: {
	title: string;
	value: string;
	description: string;
	icon: React.ReactNode;
}) {
	return (
		<Card>
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<CardTitle className="text-sm font-medium">{title}</CardTitle>
				<div className="text-muted-foreground">{icon}</div>
			</CardHeader>
			<CardContent>
				<div className="text-2xl font-bold">{value}</div>
				<p className="text-xs text-muted-foreground">{description}</p>
			</CardContent>
		</Card>
	);
}

// ローディングスケルトン
function AnalyticsSkeleton() {
	return (
		<div className="flex flex-col gap-6">
			<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
				{[...Array(4)].map((_, i) => (
					<Card key={i}>
						<CardHeader className="pb-2">
							<Skeleton className="h-4 w-20" />
						</CardHeader>
						<CardContent>
							<Skeleton className="h-8 w-24 mb-1" />
							<Skeleton className="h-3 w-32" />
						</CardContent>
					</Card>
				))}
			</div>
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{[...Array(2)].map((_, i) => (
					<Card key={i}>
						<CardHeader>
							<Skeleton className="h-5 w-32" />
							<Skeleton className="h-4 w-48" />
						</CardHeader>
						<CardContent>
							<Skeleton className="h-64 w-full" />
						</CardContent>
					</Card>
				))}
			</div>
		</div>
	);
}

// レーダーチャート用カラー
const RADAR_COLORS = [
	"hsl(var(--primary))",
	"hsl(221, 83%, 53%)",
	"hsl(142, 71%, 45%)",
	"hsl(38, 92%, 50%)",
	"hsl(0, 84%, 60%)",
];
