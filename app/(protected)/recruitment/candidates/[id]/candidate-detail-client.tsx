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
import { Progress } from "@/components/ui/progress";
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
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	ArrowLeft,
	Save,
	Trash2,
	AlertTriangle,
	Play,
	CheckCircle,
	XCircle,
	ChevronDown,
	Loader2,
	Zap,
	ExternalLink,
	Mail,
	Edit,
} from "lucide-react";
import { toast } from "sonner";
import type { Candidate, Submission, Problem, ActivityLog } from "@/db/schema";
import { EmailStatusBadge } from "@/components/email-status-badge";
import { ProfileEditForm } from "@/components/profile-edit-form";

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

interface AutoScoreResult {
	success: boolean;
	candidateId: string;
	candidateName: string;
	totalScore: number;
	maxScore: number;
	problemResults: {
		problemId: string;
		title: string;
		earnedPoints: number;
		maxPoints: number;
		passedCount: number;
		totalCount: number;
	}[];
	executedAt: string;
}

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
	const [isAutoScoring, setIsAutoScoring] = useState(false);
	const [autoScoreResult, setAutoScoreResult] = useState<AutoScoreResult | null>(null);
	const [isProfileEditOpen, setIsProfileEditOpen] = useState(false);
	const [isResendingEmail, setIsResendingEmail] = useState(false);

	// 回答をマップに変換
	const submissionMap = Object.fromEntries(
		submissions.map((s) => [s.problemId, s])
	);

	// 自動採点を実行
	const handleAutoScore = async () => {
		setIsAutoScoring(true);
		try {
			const response = await fetch(`/api/admin/candidates/${candidate.id}/auto-score`, {
				method: "POST",
			});

			if (response.ok) {
				const result = await response.json();
				setAutoScoreResult(result);
				// 自動採点結果をスコアに反映
				result.problemResults.forEach((pr: AutoScoreResult["problemResults"][0]) => {
					setScores((prev) => ({
						...prev,
						[pr.problemId]: pr.earnedPoints,
					}));
				});
				toast.success("自動採点が完了しました");
				router.refresh();
			} else {
				const error = await response.json();
				toast.error(error.message || "自動採点に失敗しました");
			}
		} catch (error) {
			toast.error("自動採点に失敗しました");
		} finally {
			setIsAutoScoring(false);
		}
	};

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

	// メール再送信
	const handleResendEmail = async () => {
		setIsResendingEmail(true);
		try {
			const response = await fetch(`/api/admin/candidates/${candidate.id}/resend-email`, {
				method: "POST",
			});

			if (response.ok) {
				toast.success("メールを再送信しました");
				router.refresh();
			} else {
				const error = await response.json();
				toast.error(error.message || "メール送信に失敗しました");
			}
		} catch (error) {
			toast.error("メール送信に失敗しました");
		} finally {
			setIsResendingEmail(false);
		}
	};

	// 性別ラベルを取得
	const getGenderLabel = (gender: string | null) => {
		if (!gender) return "-";
		const labels: Record<string, string> = {
			male: "男性",
			female: "女性",
			other: "その他",
			prefer_not_to_say: "回答しない",
		};
		return labels[gender] ?? gender;
	};

	// 合計スコアを計算
	const totalScore = Object.values(scores).reduce((sum, s) => sum + s, 0);
	const maxScore = problems.reduce((sum, p) => sum + p.points, 0);

	// 自動採点スコア合計
	const totalAutoScore = submissions.reduce((sum, s) => sum + (s.autoScore ?? 0), 0);

	const currentSubmission = submissionMap[selectedProblem];
	const currentProblem = problems.find((p) => p.id === selectedProblem);

	// 自動採点結果から現在の問題の結果を取得
	const currentAutoResult = autoScoreResult?.problemResults.find(
		(pr) => pr.problemId === selectedProblem
	);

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
					{candidate.autoSubmitted && (
						<Badge variant="outline" className="text-orange-600 border-orange-600">
							自動提出
						</Badge>
					)}
				</div>
				<div className="flex gap-2">
					<Button
						variant="outline"
						onClick={handleAutoScore}
						disabled={isAutoScoring || candidate.status !== "submitted"}
					>
						{isAutoScoring ? (
							<>
								<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								採点中...
							</>
						) : (
							<>
								<Zap className="mr-2 h-4 w-4" />
								自動採点を実行
							</>
						)}
					</Button>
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
								<span className="text-muted-foreground">名前</span>
								<span>{candidate.name}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">メール</span>
								<span className="truncate max-w-[180px]">{candidate.email}</span>
							</div>
							{candidate.age && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">年齢</span>
									<span>{candidate.age}歳</span>
								</div>
							)}
							{candidate.gender && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">性別</span>
									<span>{getGenderLabel(candidate.gender)}</span>
								</div>
							)}
							{candidate.phone && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">電話番号</span>
									<span>{candidate.phone}</span>
								</div>
							)}
							<div className="border-t pt-2 mt-2">
								<div className="flex justify-between">
									<span className="text-muted-foreground">登録日</span>
									<span>{formatDate(candidate.createdAt)}</span>
								</div>
							</div>
						</CardContent>
					</Card>

					{/* テスト情報 */}
					<Card>
						<CardHeader>
							<CardTitle>テスト情報</CardTitle>
						</CardHeader>
						<CardContent className="space-y-2 text-sm">
							<div className="flex justify-between items-center">
								<span className="text-muted-foreground">ステータス</span>
								<StatusBadge status={candidate.status} />
							</div>
							{candidate.score !== null && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">スコア</span>
									<span className="font-medium">{candidate.score}点</span>
								</div>
							)}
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
							{candidate.autoSubmitted && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">提出方法</span>
									<Badge variant="outline" className="text-orange-600 border-orange-600">
										自動提出
									</Badge>
								</div>
							)}
						</CardContent>
					</Card>

					{/* メール送信状況 */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Mail className="h-4 w-4" />
								メール送信
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-3 text-sm">
							<div className="flex justify-between items-center">
								<span className="text-muted-foreground">ステータス</span>
								<EmailStatusBadge
									status={candidate.emailStatus ?? "not_sent"}
									sentAt={candidate.emailSentAt}
								/>
							</div>
							{candidate.emailSentAt && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">送信日時</span>
									<span>{formatDate(candidate.emailSentAt)}</span>
								</div>
							)}
							<Button
								variant="outline"
								size="sm"
								className="w-full"
								onClick={handleResendEmail}
								disabled={isResendingEmail}
							>
								{isResendingEmail ? (
									<>
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
										送信中...
									</>
								) : (
									<>
										<Mail className="mr-2 h-4 w-4" />
										招待メールを再送信
									</>
								)}
							</Button>
						</CardContent>
					</Card>

					{/* 追加情報 */}
					<Card>
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle>追加情報</CardTitle>
							<Button
								variant="ghost"
								size="sm"
								onClick={() => setIsProfileEditOpen(true)}
							>
								<Edit className="h-4 w-4" />
							</Button>
						</CardHeader>
						<CardContent className="space-y-3 text-sm">
							{candidate.career && (
								<div>
									<span className="text-muted-foreground block mb-1">経歴</span>
									<p className="whitespace-pre-wrap text-xs bg-muted p-2 rounded">
										{candidate.career}
									</p>
								</div>
							)}
							{candidate.notes && (
								<div>
									<span className="text-muted-foreground block mb-1">メモ</span>
									<p className="whitespace-pre-wrap text-xs bg-muted p-2 rounded">
										{candidate.notes}
									</p>
								</div>
							)}
							{candidate.sourceUrl && (
								<div>
									<span className="text-muted-foreground block mb-1">候補者ページ</span>
									<a
										href={candidate.sourceUrl}
										target="_blank"
										rel="noopener noreferrer"
										className="text-blue-600 hover:underline flex items-center gap-1 text-xs"
									>
										<ExternalLink className="h-3 w-3" />
										リンクを開く
									</a>
								</div>
							)}
							{!candidate.career && !candidate.notes && !candidate.sourceUrl && (
								<p className="text-muted-foreground text-center py-2">
									追加情報はありません
								</p>
							)}
						</CardContent>
					</Card>

					{/* スコア */}
					<Card>
						<CardHeader>
							<CardTitle>採点</CardTitle>
							<CardDescription className="space-y-1">
								<div className="flex justify-between">
									<span>手動スコア:</span>
									<span className="font-medium">{totalScore} / {maxScore} 点</span>
								</div>
								{totalAutoScore > 0 && (
									<div className="flex justify-between text-blue-600">
										<span>自動スコア:</span>
										<span className="font-medium">{totalAutoScore} / {maxScore} 点</span>
									</div>
								)}
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							{problems.map((problem) => {
								const submission = submissionMap[problem.id];
								const autoScore = submission?.autoScore;
								const problemAutoResult = autoScoreResult?.problemResults.find(
									(pr) => pr.problemId === problem.id
								);

								return (
									<Collapsible key={problem.id}>
										<div className="space-y-2">
											<div className="flex items-center justify-between">
												<Label className="flex items-center gap-2">
													問題{problem.id}
													{problemAutoResult && (
														<Badge
															variant={problemAutoResult.passedCount === problemAutoResult.totalCount ? "default" : "secondary"}
															className="text-xs"
														>
															{problemAutoResult.passedCount}/{problemAutoResult.totalCount}
														</Badge>
													)}
												</Label>
												<span className="text-xs text-muted-foreground">
													/ {problem.points}点
												</span>
											</div>
											<div className="flex items-center gap-2">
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
													className="flex-1"
												/>
												{autoScore !== null && autoScore !== undefined && (
													<CollapsibleTrigger asChild>
														<Button variant="ghost" size="sm" className="px-2">
															<span className="text-xs text-blue-600 mr-1">
																自動: {autoScore}
															</span>
															<ChevronDown className="h-3 w-3" />
														</Button>
													</CollapsibleTrigger>
												)}
											</div>
											{problemAutoResult && (
												<CollapsibleContent>
													<div className="mt-2 p-2 bg-muted rounded text-xs space-y-1">
														<div className="flex justify-between">
															<span>テストケース:</span>
															<span>
																{problemAutoResult.passedCount} / {problemAutoResult.totalCount} 通過
															</span>
														</div>
														<Progress
															value={(problemAutoResult.passedCount / problemAutoResult.totalCount) * 100}
															className="h-1"
														/>
													</div>
												</CollapsibleContent>
											)}
										</div>
									</Collapsible>
								);
							})}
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
								{problems.map((problem) => {
									const submission = submissionMap[problem.id];
									const hasAutoScore = submission?.autoScore !== null && submission?.autoScore !== undefined;
									const autoResult = autoScoreResult?.problemResults.find(
										(pr) => pr.problemId === problem.id
									);
									const isPerfect = autoResult && autoResult.passedCount === autoResult.totalCount;

									return (
										<Button
											key={problem.id}
											variant={selectedProblem === problem.id ? "default" : "outline"}
											size="sm"
											onClick={() => setSelectedProblem(problem.id)}
											className="relative"
										>
											{problem.id}
											{submission?.code && (
												<span className="ml-1 text-xs">*</span>
											)}
											{hasAutoScore && (
												<span className="absolute -top-1 -right-1">
													{isPerfect ? (
														<CheckCircle className="h-3 w-3 text-green-500" />
													) : (
														<XCircle className="h-3 w-3 text-orange-500" />
													)}
												</span>
											)}
										</Button>
									);
								})}
							</div>

							{/* 自動採点結果サマリー */}
							{currentAutoResult && (
								<Card className="bg-muted/50">
									<CardContent className="py-3">
										<div className="flex items-center justify-between">
											<div className="flex items-center gap-4">
												<div className="flex items-center gap-2">
													{currentAutoResult.passedCount === currentAutoResult.totalCount ? (
														<CheckCircle className="h-5 w-5 text-green-500" />
													) : (
														<XCircle className="h-5 w-5 text-orange-500" />
													)}
													<span className="font-medium">
														テストケース: {currentAutoResult.passedCount} / {currentAutoResult.totalCount} 通過
													</span>
												</div>
												<Progress
													value={(currentAutoResult.passedCount / currentAutoResult.totalCount) * 100}
													className="w-32 h-2"
												/>
											</div>
											<div className="text-sm">
												<span className="text-muted-foreground">自動スコア: </span>
												<span className="font-bold text-blue-600">
													{currentAutoResult.earnedPoints} / {currentAutoResult.maxPoints}点
												</span>
											</div>
										</div>
									</CardContent>
								</Card>
							)}

							{/* 回答表示 */}
							{currentSubmission?.code ? (
								<Card>
									<CardHeader className="py-2">
										<div className="flex items-center justify-between">
											<CardTitle className="text-sm">
												{currentProblem?.title}
											</CardTitle>
											<div className="flex items-center gap-2">
												<Badge variant="outline">
													{currentSubmission.language}
												</Badge>
												{currentSubmission.autoScore !== null && (
													<Badge variant="secondary">
														自動: {currentSubmission.autoScore}点
													</Badge>
												)}
											</div>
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

			{/* プロフィール編集ダイアログ */}
			<ProfileEditForm
				candidate={candidate}
				open={isProfileEditOpen}
				onOpenChange={setIsProfileEditOpen}
				onSuccess={() => router.refresh()}
			/>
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

// Note: ProfileEditForm is imported at the top of the file
