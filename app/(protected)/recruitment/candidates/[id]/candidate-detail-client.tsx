"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Save, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import type { Candidate, Submission, Problem, ActivityLog } from "@/db/schema";

// Monaco Editorを動的インポート
const MonacoEditor = dynamic(
	() => import("@monaco-editor/react").then((mod) => mod.default),
	{ ssr: false, loading: () => <div className="h-full bg-muted animate-pulse" /> }
);

interface Props {
	candidate: Candidate;
	submissions: Submission[];
	problems: Problem[];
	activityLogs: ActivityLog[];
}

const PROBLEM_POINTS: Record<string, number> = {
	A: 100, B: 100, C: 150, D: 150, E: 200, F: 200, G: 200,
};

export function CandidateDetailClient({
	candidate,
	submissions,
	problems,
	activityLogs,
}: Props) {
	const router = useRouter();
	const [scores, setScores] = useState<Record<string, number>>(() => {
		const initial: Record<string, number> = {};
		submissions.forEach((s) => {
			if (s.score !== null) {
				initial[s.problemId] = s.score;
			}
		});
		return initial;
	});
	const [isSaving, setIsSaving] = useState(false);
	const [selectedProblem, setSelectedProblem] = useState(problems[0]?.id ?? "A");

	// 回答をマップに変換
	const submissionMap = Object.fromEntries(
		submissions.map((s) => [s.problemId, s])
	);

	// スコアを保存
	const handleSaveScores = async () => {
		setIsSaving(true);
		try {
			const scoreData = Object.entries(scores).map(([problemId, score]) => ({
				problemId,
				score,
			}));

			const response = await fetch(`/api/admin/candidates/${candidate.id}/scores`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ scores: scoreData }),
			});

			if (response.ok) {
				toast.success("スコアを保存しました");
				router.refresh();
			} else {
				const error = await response.json();
				toast.error(error.message || "保存に失敗しました");
			}
		} catch (error) {
			toast.error("保存に失敗しました");
		} finally {
			setIsSaving(false);
		}
	};

	// 候補者を削除
	const handleDelete = async () => {
		try {
			const response = await fetch(`/api/admin/candidates/${candidate.id}`, {
				method: "DELETE",
			});

			if (response.ok) {
				toast.success("候補者を削除しました");
				router.push("/recruitment/candidates");
			} else {
				toast.error("削除に失敗しました");
			}
		} catch (error) {
			toast.error("削除に失敗しました");
		}
	};

	// 合計スコアを計算
	const totalScore = Object.values(scores).reduce((sum, s) => sum + s, 0);
	const maxScore = Object.values(PROBLEM_POINTS).reduce((sum, p) => sum + p, 0);

	const currentSubmission = submissionMap[selectedProblem];
	const currentProblem = problems.find((p) => p.id === selectedProblem);

	return (
		<div className="flex flex-1 flex-col gap-4 p-4">
			{/* ヘッダー */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-4">
					<Button variant="ghost" size="icon" onClick={() => router.back()}>
						<ArrowLeft className="h-4 w-4" />
					</Button>
					<div>
						<h1 className="text-2xl font-bold">{candidate.name}</h1>
						<p className="text-muted-foreground">{candidate.email}</p>
					</div>
					<StatusBadge status={candidate.status} />
				</div>
				<div className="flex gap-2">
					<Button onClick={handleSaveScores} disabled={isSaving}>
						<Save className="mr-2 h-4 w-4" />
						{isSaving ? "保存中..." : "スコアを保存"}
					</Button>
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button variant="destructive">
								<Trash2 className="mr-2 h-4 w-4" />
								削除
							</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>候補者を削除しますか？</AlertDialogTitle>
								<AlertDialogDescription>
									この操作は取り消せません。候補者の全データ（回答、ログ）が削除されます。
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>キャンセル</AlertDialogCancel>
								<AlertDialogAction onClick={handleDelete}>削除する</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</div>
			</div>

			{/* メインコンテンツ */}
			<div className="grid grid-cols-3 gap-4">
				{/* 左側: 基本情報とスコア */}
				<div className="space-y-4">
					{/* 基本情報 */}
					<Card>
						<CardHeader>
							<CardTitle>基本情報</CardTitle>
						</CardHeader>
						<CardContent className="space-y-2 text-sm">
							<div className="flex justify-between">
								<span className="text-muted-foreground">登録日</span>
								<span>{formatDate(candidate.createdAt)}</span>
							</div>
							{candidate.startedAt && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">開始日時</span>
									<span>{formatDate(candidate.startedAt)}</span>
								</div>
							)}
							{candidate.submittedAt && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">提出日時</span>
									<span>{formatDate(candidate.submittedAt)}</span>
								</div>
							)}
						</CardContent>
					</Card>

					{/* スコア */}
					<Card>
						<CardHeader>
							<CardTitle>採点</CardTitle>
							<CardDescription>
								合計: {totalScore} / {maxScore} 点
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							{problems.map((problem) => (
								<div key={problem.id} className="space-y-2">
									<div className="flex items-center justify-between">
										<Label>問題{problem.id}</Label>
										<span className="text-xs text-muted-foreground">
											/ {problem.points}点
										</span>
									</div>
									<Input
										type="number"
										min={0}
										max={problem.points}
										value={scores[problem.id] ?? ""}
										onChange={(e) => {
											const value = parseInt(e.target.value) || 0;
											setScores((prev) => ({
												...prev,
												[problem.id]: Math.min(Math.max(0, value), problem.points),
											}));
										}}
									/>
								</div>
							))}
						</CardContent>
					</Card>
				</div>

				{/* 右側: 回答とログ */}
				<div className="col-span-2">
					<Tabs defaultValue="submissions">
						<TabsList>
							<TabsTrigger value="submissions">回答</TabsTrigger>
							<TabsTrigger value="logs">
								不正検知ログ
								{activityLogs.length > 0 && (
									<Badge variant="destructive" className="ml-2">
										{activityLogs.length}
									</Badge>
								)}
							</TabsTrigger>
						</TabsList>

						<TabsContent value="submissions" className="space-y-4">
							{/* 問題選択 */}
							<div className="flex gap-2">
								{problems.map((problem) => (
									<Button
										key={problem.id}
										variant={selectedProblem === problem.id ? "default" : "outline"}
										size="sm"
										onClick={() => setSelectedProblem(problem.id)}
									>
										{problem.id}
										{submissionMap[problem.id]?.code && (
											<span className="ml-1 text-xs">*</span>
										)}
									</Button>
								))}
							</div>

							{/* 回答表示 */}
							{currentSubmission?.code ? (
								<Card>
									<CardHeader className="py-2">
										<div className="flex items-center justify-between">
											<CardTitle className="text-sm">
												{currentProblem?.title}
											</CardTitle>
											<Badge variant="outline">
												{currentSubmission.language}
											</Badge>
										</div>
									</CardHeader>
									<CardContent className="p-0">
										<div className="h-96">
											<MonacoEditor
												height="100%"
												language={currentSubmission.language}
												value={currentSubmission.code}
												theme="vs-dark"
												options={{
													readOnly: true,
													minimap: { enabled: false },
													fontSize: 13,
												}}
											/>
										</div>
									</CardContent>
								</Card>
							) : (
								<Card>
									<CardContent className="py-8 text-center text-muted-foreground">
										この問題の回答はありません
									</CardContent>
								</Card>
							)}
						</TabsContent>

						<TabsContent value="logs">
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<AlertTriangle className="h-4 w-4 text-destructive" />
										不正検知ログ
									</CardTitle>
									<CardDescription>
										タブ切り替えやコピー＆ペースト操作の記録
									</CardDescription>
								</CardHeader>
								<CardContent>
									{activityLogs.length === 0 ? (
										<p className="text-center text-muted-foreground py-4">
											ログがありません
										</p>
									) : (
										<ScrollArea className="h-96">
											<div className="space-y-2">
												{activityLogs.map((log) => (
													<div
														key={log.id}
														className="flex items-center justify-between py-2 border-b last:border-0"
													>
														<div>
															<span className="font-medium">
																{getEventLabel(log.eventType)}
															</span>
															{log.eventData && (
																<span className="text-sm text-muted-foreground ml-2">
																	{JSON.stringify(log.eventData)}
																</span>
															)}
														</div>
														<span className="text-sm text-muted-foreground">
															{formatDate(log.createdAt)}
														</span>
													</div>
												))}
											</div>
										</ScrollArea>
									)}
								</CardContent>
							</Card>
						</TabsContent>
					</Tabs>
				</div>
			</div>
		</div>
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

function formatDate(date: Date | string): string {
	return new Date(date).toLocaleString("ja-JP", {
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
	});
}

function getEventLabel(eventType: string): string {
	const labels: Record<string, string> = {
		tab_blur: "タブから離脱",
		tab_focus: "タブに復帰",
		window_blur: "ウィンドウから離脱",
		window_focus: "ウィンドウに復帰",
		copy: "コピー",
		paste: "ペースト",
		cut: "カット",
		visibility_hidden: "画面非表示",
		visibility_visible: "画面表示",
	};
	return labels[eventType] ?? eventType;
}
