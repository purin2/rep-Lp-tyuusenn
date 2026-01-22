"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Download, Plus, Search, Copy, Check, Upload, AlertTriangle, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { CsvImportDialog } from "@/components/csv-import-dialog";

interface Candidate {
	id: string;
	name: string;
	email: string;
	status: string;
	score: number | null;
	autoSubmitted: boolean;
	startedAt: string | null;
	submittedAt: string | null;
	createdAt: string;
}

interface CandidatesResponse {
	candidates: Candidate[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	};
}

export function CandidatesClient() {
	const router = useRouter();
	const [candidates, setCandidates] = useState<Candidate[]>([]);
	const [pagination, setPagination] = useState({
		page: 1,
		limit: 20,
		total: 0,
		totalPages: 0,
	});
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [isLoading, setIsLoading] = useState(true);

	// 招待ダイアログ
	const [showInviteDialog, setShowInviteDialog] = useState(false);
	const [inviteName, setInviteName] = useState("");
	const [inviteEmail, setInviteEmail] = useState("");
	const [isInviting, setIsInviting] = useState(false);
	const [inviteUrl, setInviteUrl] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);

	// CSVインポートダイアログ
	const [showImportDialog, setShowImportDialog] = useState(false);

	// 重複チェック
	const [duplicateWarning, setDuplicateWarning] = useState<{
		isDuplicate: boolean;
		existingName: string | null;
	} | null>(null);
	const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);

	// 候補者一覧を取得
	const fetchCandidates = async () => {
		setIsLoading(true);
		try {
			const params = new URLSearchParams({
				page: pagination.page.toString(),
				limit: pagination.limit.toString(),
			});
			if (search) params.set("search", search);
			if (statusFilter !== "all") params.set("status", statusFilter);

			const response = await fetch(`/api/admin/candidates?${params}`);
			if (response.ok) {
				const data: CandidatesResponse = await response.json();
				setCandidates(data.candidates);
				setPagination(data.pagination);
			}
		} catch (error) {
			console.error("Failed to fetch candidates:", error);
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		fetchCandidates();
	}, [pagination.page, statusFilter]);

	// 検索実行
	const handleSearch = () => {
		setPagination((prev) => ({ ...prev, page: 1 }));
		fetchCandidates();
	};

	// メールアドレス重複チェック（デバウンス付き + AbortController で競合状態対策）
	useEffect(() => {
		// メールアドレスが空または無効な場合はスキップ
		if (!inviteEmail || !inviteEmail.includes("@")) {
			setDuplicateWarning(null);
			return;
		}

		const controller = new AbortController();

		const timeoutId = setTimeout(async () => {
			setIsCheckingDuplicate(true);
			try {
				const response = await fetch(
					`/api/admin/candidates/check-duplicate?email=${encodeURIComponent(inviteEmail)}`,
					{ signal: controller.signal }
				);
				if (response.ok) {
					const data = await response.json();
					setDuplicateWarning({
						isDuplicate: data.duplicate,
						existingName: data.existingName ?? null,
					});
				}
			} catch (error) {
				// AbortError は無視（正常なキャンセル）
				if (error instanceof Error && error.name === "AbortError") {
					return;
				}
				console.error("Failed to check duplicate:", error);
				setDuplicateWarning(null);
			} finally {
				// AbortError の場合は loading 状態を維持（次のリクエストが処理する）
				if (!controller.signal.aborted) {
					setIsCheckingDuplicate(false);
				}
			}
		}, 500);

		return () => {
			clearTimeout(timeoutId);
			controller.abort();
		};
	}, [inviteEmail]);

	// 候補者招待
	const handleInvite = async () => {
		if (!inviteName || !inviteEmail) return;

		setIsInviting(true);
		try {
			const response = await fetch("/api/admin/candidates", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name: inviteName, email: inviteEmail }),
			});

			if (response.ok) {
				const data = await response.json();
				setInviteUrl(data.testUrl);
				toast.success("候補者を招待しました");
				fetchCandidates();
			} else {
				const error = await response.json();
				toast.error(error.message || "招待に失敗しました");
			}
		} catch (error) {
			toast.error("招待に失敗しました");
		} finally {
			setIsInviting(false);
		}
	};

	// URLをコピー
	const handleCopyUrl = async () => {
		if (!inviteUrl) return;
		await navigator.clipboard.writeText(inviteUrl);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	// ダイアログを閉じる
	const handleCloseInviteDialog = () => {
		setShowInviteDialog(false);
		setInviteName("");
		setInviteEmail("");
		setInviteUrl(null);
		setCopied(false);
		setDuplicateWarning(null);
		setIsCheckingDuplicate(false);
	};

	// CSVエクスポート
	const handleExport = async () => {
		try {
			const response = await fetch("/api/admin/candidates/export");
			if (response.ok) {
				const blob = await response.blob();
				const url = window.URL.createObjectURL(blob);
				const a = document.createElement("a");
				a.href = url;
				a.download = `candidates_${new Date().toISOString().slice(0, 10)}.csv`;
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
				window.URL.revokeObjectURL(url);
			}
		} catch (error) {
			toast.error("エクスポートに失敗しました");
		}
	};

	return (
		<div className="space-y-4">
			{/* フィルター */}
			<div className="flex gap-4">
				<div className="relative flex-1 max-w-md">
					<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
					<Input
						placeholder="名前またはメールで検索"
						className="pl-9"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleSearch()}
					/>
				</div>
				<Select value={statusFilter} onValueChange={setStatusFilter}>
					<SelectTrigger className="w-40">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">すべて</SelectItem>
						<SelectItem value="invited">招待済み</SelectItem>
						<SelectItem value="in_progress">受験中</SelectItem>
						<SelectItem value="submitted">提出済み</SelectItem>
					</SelectContent>
				</Select>
				<Button variant="outline" onClick={handleExport}>
					<Download className="mr-2 h-4 w-4" />
					CSV出力
				</Button>
				<Button variant="outline" onClick={() => setShowImportDialog(true)}>
					<Upload className="mr-2 h-4 w-4" />
					CSVインポート
				</Button>
				<Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
					<DialogTrigger asChild>
						<Button>
							<Plus className="mr-2 h-4 w-4" />
							候補者を招待
						</Button>
					</DialogTrigger>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>候補者を招待</DialogTitle>
							<DialogDescription>
								新しい候補者を招待し、テストURLを発行します。
							</DialogDescription>
						</DialogHeader>
						{!inviteUrl ? (
							<>
								<div className="space-y-4 py-4">
									<div className="space-y-2">
										<Label htmlFor="name">名前</Label>
										<Input
											id="name"
											value={inviteName}
											onChange={(e) => setInviteName(e.target.value)}
											placeholder="山田 太郎"
										/>
									</div>
									<div className="space-y-2">
										<Label htmlFor="email">メールアドレス</Label>
										<div className="relative">
											<Input
												id="email"
												type="email"
												value={inviteEmail}
												onChange={(e) => setInviteEmail(e.target.value)}
												placeholder="taro@example.com"
											/>
											{isCheckingDuplicate && (
												<Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
											)}
										</div>
										{duplicateWarning?.isDuplicate && (
											<Alert variant="destructive" className="mt-2">
												<AlertTriangle className="h-4 w-4" />
												<AlertDescription>
													このメールアドレスは既に登録されています
													{duplicateWarning.existingName && (
														<span className="font-medium">（{duplicateWarning.existingName}）</span>
													)}
												</AlertDescription>
											</Alert>
										)}
									</div>
								</div>
								<DialogFooter>
									<Button
										onClick={handleInvite}
										disabled={!inviteName || !inviteEmail || isInviting || isCheckingDuplicate || duplicateWarning?.isDuplicate}
									>
										{isInviting ? "招待中..." : "招待する"}
									</Button>
								</DialogFooter>
							</>
						) : (
							<>
								<div className="space-y-4 py-4">
									<p className="text-sm text-muted-foreground">
										以下のURLを候補者に共有してください。
									</p>
									<div className="flex gap-2">
										<Input value={inviteUrl} readOnly className="font-mono text-sm" />
										<Button
											variant="outline"
											size="icon"
											onClick={handleCopyUrl}
										>
											{copied ? (
												<Check className="h-4 w-4" />
											) : (
												<Copy className="h-4 w-4" />
											)}
										</Button>
									</div>
								</div>
								<DialogFooter>
									<Button onClick={handleCloseInviteDialog}>閉じる</Button>
								</DialogFooter>
							</>
						)}
					</DialogContent>
				</Dialog>
			</div>

			{/* テーブル */}
			<div className="rounded-md border">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>名前</TableHead>
							<TableHead>メール</TableHead>
							<TableHead>ステータス</TableHead>
							<TableHead>スコア</TableHead>
							<TableHead>登録日</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{isLoading ? (
							<TableRow>
								<TableCell colSpan={5} className="text-center py-8">
									読み込み中...
								</TableCell>
							</TableRow>
						) : candidates.length === 0 ? (
							<TableRow>
								<TableCell colSpan={5} className="text-center py-8">
									候補者がいません
								</TableCell>
							</TableRow>
						) : (
							candidates.map((candidate) => (
								<TableRow
									key={candidate.id}
									className="cursor-pointer"
									onClick={() =>
										router.push(`/recruitment/candidates/${candidate.id}`)
									}
								>
									<TableCell className="font-medium">{candidate.name}</TableCell>
									<TableCell>{candidate.email}</TableCell>
									<TableCell>
										<div className="flex items-center gap-1">
											<StatusBadge status={candidate.status} />
											{candidate.autoSubmitted && (
												<span className="text-xs text-orange-600">(自動)</span>
											)}
										</div>
									</TableCell>
									<TableCell>
										{candidate.score !== null ? `${candidate.score}点` : "-"}
									</TableCell>
									<TableCell>
										{new Date(candidate.createdAt).toLocaleDateString("ja-JP")}
									</TableCell>
								</TableRow>
							))
						)}
					</TableBody>
				</Table>
			</div>

			{/* ページネーション */}
			{pagination.totalPages > 1 && (
				<div className="flex items-center justify-between">
					<p className="text-sm text-muted-foreground">
						{pagination.total}件中 {(pagination.page - 1) * pagination.limit + 1}-
						{Math.min(pagination.page * pagination.limit, pagination.total)}件を表示
					</p>
					<div className="flex gap-2">
						<Button
							variant="outline"
							size="sm"
							disabled={pagination.page === 1}
							onClick={() =>
								setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
							}
						>
							前へ
						</Button>
						<Button
							variant="outline"
							size="sm"
							disabled={pagination.page === pagination.totalPages}
							onClick={() =>
								setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
							}
						>
							次へ
						</Button>
					</div>
				</div>
			)}

			{/* CSVインポートダイアログ */}
			<CsvImportDialog
				open={showImportDialog}
				onOpenChange={setShowImportDialog}
				onSuccess={fetchCandidates}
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
