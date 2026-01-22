"use client";

import { useState, useEffect, useCallback, useReducer, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import {
	Clock,
	Save,
	Send,
	CheckCircle,
	Circle,
	AlertTriangle,
	Sun,
	Moon,
	Plus,
	Minus,
} from "lucide-react";
import type { TestSession } from "@/lib/services/token-service";
import type { Problem } from "@/db/schema";

// Monaco Editorを動的インポート（SSR無効化）
const MonacoEditor = dynamic(
	() => import("@monaco-editor/react").then((mod) => mod.default),
	{ ssr: false, loading: () => <div className="h-full bg-muted animate-pulse" /> }
);

interface ExamClientProps {
	token: string;
	session: TestSession;
	problems: Problem[];
	initialSubmissions: Record<string, { code: string; language: string }>;
}

interface ExamState {
	currentProblemId: string;
	submissions: Record<string, { code: string; language: string }>;
	remainingSeconds: number;
	saveStatus: "idle" | "saving" | "saved" | "error";
	isSubmitting: boolean;
	// UI設定
	editorFontSize: number;
	editorTheme: "vs-dark" | "light";
	// 警告表示フラグ
	shown10MinWarning: boolean;
	shown5MinWarning: boolean;
	showTimeWarning: "10min" | "5min" | null;
}

type ExamAction =
	| { type: "SELECT_PROBLEM"; problemId: string }
	| { type: "UPDATE_CODE"; problemId: string; code: string }
	| { type: "UPDATE_LANGUAGE"; problemId: string; language: string }
	| { type: "TICK_TIMER" }
	| { type: "SYNC_TIMER"; remainingSeconds: number }
	| { type: "SET_SAVE_STATUS"; status: ExamState["saveStatus"] }
	| { type: "START_SUBMIT" }
	| { type: "SUBMIT_COMPLETE" }
	| { type: "SET_FONT_SIZE"; size: number }
	| { type: "TOGGLE_THEME" }
	| { type: "SHOW_10MIN_WARNING" }
	| { type: "SHOW_5MIN_WARNING" }
	| { type: "DISMISS_TIME_WARNING" };

const LANGUAGES = [
	{ value: "javascript", label: "JavaScript" },
	{ value: "typescript", label: "TypeScript" },
	{ value: "python", label: "Python" },
	{ value: "java", label: "Java" },
	{ value: "cpp", label: "C++" },
	{ value: "go", label: "Go" },
	{ value: "rust", label: "Rust" },
];

const EDITOR_FONT_SIZE = {
	MIN: 12,
	MAX: 24,
	DEFAULT: 14,
} as const;

function examReducer(state: ExamState, action: ExamAction): ExamState {
	switch (action.type) {
		case "SELECT_PROBLEM":
			return { ...state, currentProblemId: action.problemId };
		case "UPDATE_CODE":
			return {
				...state,
				submissions: {
					...state.submissions,
					[action.problemId]: {
						...state.submissions[action.problemId],
						code: action.code,
					},
				},
				saveStatus: "idle",
			};
		case "UPDATE_LANGUAGE":
			return {
				...state,
				submissions: {
					...state.submissions,
					[action.problemId]: {
						...state.submissions[action.problemId],
						language: action.language,
					},
				},
			};
		case "TICK_TIMER":
			return {
				...state,
				remainingSeconds: Math.max(0, state.remainingSeconds - 1),
			};
		case "SYNC_TIMER":
			return {
				...state,
				remainingSeconds: Math.max(0, action.remainingSeconds),
			};
		case "SET_SAVE_STATUS":
			return { ...state, saveStatus: action.status };
		case "START_SUBMIT":
			return { ...state, isSubmitting: true };
		case "SUBMIT_COMPLETE":
			return { ...state, isSubmitting: false };
		case "SET_FONT_SIZE":
			return { ...state, editorFontSize: action.size };
		case "TOGGLE_THEME":
			return {
				...state,
				editorTheme: state.editorTheme === "vs-dark" ? "light" : "vs-dark",
			};
		case "SHOW_10MIN_WARNING":
			return { ...state, shown10MinWarning: true, showTimeWarning: "10min" };
		case "SHOW_5MIN_WARNING":
			return { ...state, shown5MinWarning: true, showTimeWarning: "5min" };
		case "DISMISS_TIME_WARNING":
			return { ...state, showTimeWarning: null };
		default:
			return state;
	}
}

export function ExamClient({
	token,
	session,
	problems,
	initialSubmissions,
}: ExamClientProps) {
	const router = useRouter();
	const [showSubmitDialog, setShowSubmitDialog] = useState(false);
	const scrollAreaRef = useRef<HTMLDivElement>(null);

	// 初期状態を設定
	const initialState: ExamState = {
		currentProblemId: problems[0]?.id ?? "A",
		submissions: Object.fromEntries(
			problems.map((p) => [
				p.id,
				initialSubmissions[p.id] ?? { code: "", language: "javascript" },
			])
		),
		remainingSeconds: session.remainingSeconds,
		saveStatus: "idle",
		isSubmitting: false,
		editorFontSize: EDITOR_FONT_SIZE.DEFAULT,
		editorTheme: "vs-dark",
		shown10MinWarning: session.remainingSeconds <= 600,
		shown5MinWarning: session.remainingSeconds <= 300,
		showTimeWarning: null,
	};

	const [state, dispatch] = useReducer(examReducer, initialState);

	const currentProblem = problems.find((p) => p.id === state.currentProblemId);
	const currentSubmission = state.submissions[state.currentProblemId];

	// 不正検知ログを送信
	const logActivity = useCallback(
		async (eventType: string, eventData?: Record<string, unknown>) => {
			try {
				await fetch(`/api/test/${token}/activity`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ eventType, eventData }),
				});
			} catch {
				// エラーは無視
			}
		},
		[token]
	);

	// サーバーからタイマーを同期
	const syncTimerFromServer = useCallback(async () => {
		try {
			const response = await fetch(`/api/test/${token}/session`);
			if (response.ok) {
				const data = await response.json();
				dispatch({ type: "SYNC_TIMER", remainingSeconds: data.remainingSeconds });
				// 時間切れの場合は既存の自動提出ロジック（useEffect）が処理する
			}
		} catch {
			// エラーは無視（タイマーは継続）
		}
	}, [token]);

	// 保存処理
	const handleSave = useCallback(async () => {
		dispatch({ type: "SET_SAVE_STATUS", status: "saving" });

		try {
			const submissions = Object.entries(state.submissions).map(
				([problemId, data]) => ({
					problemId,
					code: data.code,
					language: data.language,
				})
			);

			const response = await fetch(`/api/test/${token}/save`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ submissions }),
			});

			if (response.ok) {
				dispatch({ type: "SET_SAVE_STATUS", status: "saved" });
			} else {
				dispatch({ type: "SET_SAVE_STATUS", status: "error" });
			}
		} catch {
			dispatch({ type: "SET_SAVE_STATUS", status: "error" });
		}
	}, [token, state.submissions]);

	// 提出処理
	const handleSubmit = useCallback(async () => {
		dispatch({ type: "START_SUBMIT" });
		setShowSubmitDialog(false);

		try {
			// まず保存
			await handleSave();

			// 提出
			const response = await fetch(`/api/test/${token}/submit`, {
				method: "POST",
			});

			if (response.ok) {
				router.push(`/test/${token}/complete`);
			} else {
				dispatch({ type: "SUBMIT_COMPLETE" });
			}
		} catch {
			dispatch({ type: "SUBMIT_COMPLETE" });
		}
	}, [token, router, handleSave]);

	// タイマー
	useEffect(() => {
		const timer = setInterval(() => {
			dispatch({ type: "TICK_TIMER" });
		}, 1000);

		return () => clearInterval(timer);
	}, []);

	// 時間警告チェック
	useEffect(() => {
		// 10分警告
		if (state.remainingSeconds <= 600 && state.remainingSeconds > 300 && !state.shown10MinWarning) {
			dispatch({ type: "SHOW_10MIN_WARNING" });
		}
		// 5分警告
		if (state.remainingSeconds <= 300 && !state.shown5MinWarning) {
			dispatch({ type: "SHOW_5MIN_WARNING" });
		}
	}, [state.remainingSeconds, state.shown10MinWarning, state.shown5MinWarning]);

	// 時間切れ自動提出（意図的なsetState呼び出し）
	useEffect(() => {
		if (state.remainingSeconds <= 0 && !state.isSubmitting) {
			// eslint-disable-next-line react-hooks/set-state-in-effect
			handleSubmit();
		}
	}, [state.remainingSeconds, state.isSubmitting, handleSubmit]);

	// 問題切替時のスクロールリセット
	useEffect(() => {
		if (scrollAreaRef.current) {
			scrollAreaRef.current.scrollTop = 0;
		}
	}, [state.currentProblemId]);

	// 自動保存（30秒ごと）
	useEffect(() => {
		const saveInterval = setInterval(async () => {
			await handleSave();
		}, 30000);

		return () => clearInterval(saveInterval);
	}, [handleSave]);

	// 不正検知イベントリスナーとタイマー同期
	useEffect(() => {
		const handleVisibilityChange = () => {
			const eventType = document.hidden ? "visibility_hidden" : "visibility_visible";
			logActivity(eventType);
			// ページが表示状態に戻った時にタイマーを同期
			if (!document.hidden) {
				syncTimerFromServer();
			}
		};

		const handleBlur = () => {
			logActivity("window_blur");
		};

		const handleCopy = (e: ClipboardEvent) => {
			logActivity("copy", { target: (e.target as HTMLElement)?.tagName });
		};

		const handlePaste = (e: ClipboardEvent) => {
			logActivity("paste", { target: (e.target as HTMLElement)?.tagName });
		};

		document.addEventListener("visibilitychange", handleVisibilityChange);
		window.addEventListener("blur", handleBlur);
		document.addEventListener("copy", handleCopy);
		document.addEventListener("paste", handlePaste);

		return () => {
			document.removeEventListener("visibilitychange", handleVisibilityChange);
			window.removeEventListener("blur", handleBlur);
			document.removeEventListener("copy", handleCopy);
			document.removeEventListener("paste", handlePaste);
		};
	}, [logActivity, syncTimerFromServer]);

	// 残り時間をフォーマット
	const formatTime = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
	};

	// タイマーの色を取得
	const getTimerColor = () => {
		if (state.remainingSeconds <= 300) return "text-red-500 animate-pulse"; // 5分以下
		if (state.remainingSeconds <= 600) return "text-orange-500"; // 10分以下
		return "";
	};

	// 回答済みかどうかを判定
	const hasAnswer = (problemId: string) => {
		const submission = state.submissions[problemId];
		return submission?.code?.trim().length > 0;
	};

	// フォントサイズ変更
	const changeFontSize = (delta: number) => {
		const newSize = Math.max(
			EDITOR_FONT_SIZE.MIN,
			Math.min(EDITOR_FONT_SIZE.MAX, state.editorFontSize + delta)
		);
		dispatch({ type: "SET_FONT_SIZE", size: newSize });
	};

	return (
		<div className="flex h-screen flex-col">
			{/* 時間警告アラート */}
			{state.showTimeWarning && (
				<Alert
					variant="destructive"
					className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 w-auto max-w-md animate-in fade-in slide-in-from-top-2"
				>
					<AlertTriangle className="h-4 w-4" />
					<AlertTitle>
						{state.showTimeWarning === "10min" ? "残り10分です" : "残り5分です！"}
					</AlertTitle>
					<AlertDescription className="flex items-center justify-between gap-4">
						<span>
							{state.showTimeWarning === "10min"
								? "そろそろ回答を整理しましょう。"
								: "まもなく時間切れです。提出の準備をしてください。"}
						</span>
						<Button
							variant="outline"
							size="sm"
							onClick={() => dispatch({ type: "DISMISS_TIME_WARNING" })}
						>
							OK
						</Button>
					</AlertDescription>
				</Alert>
			)}

			{/* ヘッダー */}
			<header className="flex items-center justify-between border-b px-4 py-2">
				<div className="flex items-center gap-4">
					<h1 className="font-semibold">プログラミングテスト</h1>
					<span className="text-sm text-muted-foreground">
						{session.candidateName}
					</span>
				</div>

				<div className="flex items-center gap-4">
					{/* 保存ステータス */}
					<div className="flex items-center gap-2 text-sm text-muted-foreground">
						<Save className="h-4 w-4" />
						{state.saveStatus === "saving" && "保存中..."}
						{state.saveStatus === "saved" && (
							<span className="text-green-500">保存完了</span>
						)}
						{state.saveStatus === "error" && (
							<span className="text-destructive">保存エラー</span>
						)}
						{state.saveStatus === "idle" && "自動保存"}
					</div>

					{/* タイマー */}
					<div
						className={cn(
							"flex items-center gap-2 font-mono text-lg font-bold px-3 py-1 rounded",
							getTimerColor(),
							state.remainingSeconds <= 600 && "bg-destructive/10"
						)}
					>
						<Clock className="h-5 w-5" />
						{formatTime(state.remainingSeconds)}
					</div>

					{/* 提出ボタン */}
					<Button onClick={() => setShowSubmitDialog(true)} disabled={state.isSubmitting}>
						<Send className="mr-2 h-4 w-4" />
						提出
					</Button>
				</div>
			</header>

			{/* メインコンテンツ */}
			<div className="flex flex-1 overflow-hidden">
				{/* 左側: 問題一覧と問題文 */}
				<div className="flex w-1/2 flex-col border-r overflow-hidden">
					{/* 問題タブ */}
					<div className="border-b p-2">
						<Tabs
							value={state.currentProblemId}
							onValueChange={(value) =>
								dispatch({ type: "SELECT_PROBLEM", problemId: value })
							}
						>
							<TabsList className="w-full justify-start">
								{problems.map((problem) => (
									<TabsTrigger
										key={problem.id}
										value={problem.id}
										className="flex items-center gap-2"
									>
										{hasAnswer(problem.id) ? (
											<CheckCircle className="h-4 w-4 text-green-500" />
										) : (
											<Circle className="h-4 w-4" />
										)}
										{problem.id}
									</TabsTrigger>
								))}
							</TabsList>
						</Tabs>
					</div>

					{/* 問題文 */}
					<div className="flex-1 min-h-0 overflow-hidden">
						<ScrollArea className="h-full" viewportRef={scrollAreaRef}>
							<div className="p-4">
								{currentProblem && (
							<div className="space-y-4">
								<div>
									<h2 className="text-xl font-bold">
										問題{currentProblem.id}: {currentProblem.title}
									</h2>
									<Badge variant="outline" className="mt-1">
										{currentProblem.points}点
									</Badge>
								</div>

								<Separator />

								{/* 問題文 */}
								<div className="prose prose-sm dark:prose-invert max-w-none">
									<div
										dangerouslySetInnerHTML={{
											__html: currentProblem.description.replace(/\n/g, "<br />"),
										}}
									/>
								</div>

								{/* 制約 */}
								<div className="bg-muted/50 rounded-lg p-4">
									<h3 className="font-semibold mb-2 flex items-center gap-2">
										<span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded">
											制約
										</span>
									</h3>
									<pre className="text-sm whitespace-pre-wrap font-mono">
										{currentProblem.constraints}
									</pre>
								</div>

								{/* 入出力形式 */}
								<div className="grid grid-cols-2 gap-4">
									<div className="bg-muted/50 rounded-lg p-4">
										<h3 className="font-semibold mb-2 flex items-center gap-2">
											<span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded">
												入力
											</span>
										</h3>
										<pre className="text-sm font-mono">
											{currentProblem.inputFormat}
										</pre>
									</div>
									<div className="bg-muted/50 rounded-lg p-4">
										<h3 className="font-semibold mb-2 flex items-center gap-2">
											<span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded">
												出力
											</span>
										</h3>
										<pre className="text-sm font-mono">
											{currentProblem.outputFormat}
										</pre>
									</div>
								</div>

								{/* 入出力例 */}
								<div>
									<h3 className="font-semibold mb-3">入出力例</h3>
									{currentProblem.examples.map((example, idx) => (
										<div key={idx} className="mb-4 border rounded-lg overflow-hidden">
											<div className="bg-muted/50 px-3 py-1 text-sm font-medium border-b">
												例 {idx + 1}
											</div>
											<div className="grid grid-cols-2 divide-x">
												<div className="p-3">
													<p className="text-xs text-muted-foreground mb-1 uppercase tracking-wide">
														入力
													</p>
													<pre className="bg-muted p-2 rounded text-sm font-mono">
														{example.input}
													</pre>
												</div>
												<div className="p-3">
													<p className="text-xs text-muted-foreground mb-1 uppercase tracking-wide">
														出力
													</p>
													<pre className="bg-muted p-2 rounded text-sm font-mono">
														{example.output}
													</pre>
												</div>
											</div>
											{example.explanation && (
												<div className="px-3 py-2 bg-muted/30 border-t">
													<p className="text-sm text-muted-foreground">
														<span className="font-medium">説明:</span> {example.explanation}
													</p>
												</div>
											)}
										</div>
									))}
								</div>
								</div>
							)}
							</div>
						</ScrollArea>
					</div>
				</div>

				{/* 右側: コードエディタ */}
				<div className="flex w-1/2 flex-col overflow-hidden">
					{/* エディタヘッダー */}
					<div className="flex items-center justify-between border-b p-2 gap-2">
						<div className="flex items-center gap-2">
							{/* 言語選択 */}
							<Select
								value={currentSubmission?.language ?? "javascript"}
								onValueChange={(value) =>
									dispatch({
										type: "UPDATE_LANGUAGE",
										problemId: state.currentProblemId,
										language: value,
									})
								}
							>
								<SelectTrigger className="w-36">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{LANGUAGES.map((lang) => (
										<SelectItem key={lang.value} value={lang.value}>
											{lang.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>

							{/* フォントサイズ */}
							<div className="flex items-center gap-1 border rounded-md">
								<Button
									variant="ghost"
									size="icon"
									className="h-8 w-8"
									onClick={() => changeFontSize(-2)}
									disabled={state.editorFontSize <= EDITOR_FONT_SIZE.MIN}
								>
									<Minus className="h-3 w-3" />
								</Button>
								<span className="text-xs w-8 text-center">{state.editorFontSize}</span>
								<Button
									variant="ghost"
									size="icon"
									className="h-8 w-8"
									onClick={() => changeFontSize(2)}
									disabled={state.editorFontSize >= EDITOR_FONT_SIZE.MAX}
								>
									<Plus className="h-3 w-3" />
								</Button>
							</div>

							{/* テーマ切り替え */}
							<Button
								variant="ghost"
								size="icon"
								className="h-8 w-8"
								onClick={() => dispatch({ type: "TOGGLE_THEME" })}
							>
								{state.editorTheme === "vs-dark" ? (
									<Sun className="h-4 w-4" />
								) : (
									<Moon className="h-4 w-4" />
								)}
							</Button>
						</div>

						<Button variant="outline" size="sm" onClick={handleSave}>
							<Save className="mr-2 h-4 w-4" />
							保存
						</Button>
					</div>

					{/* Monaco Editor */}
					<div className="flex-1 min-h-0">
						<MonacoEditor
							height="100%"
							language={getMonacoLanguage(currentSubmission?.language ?? "javascript")}
							value={currentSubmission?.code ?? ""}
							onChange={(value) =>
								dispatch({
									type: "UPDATE_CODE",
									problemId: state.currentProblemId,
									code: value ?? "",
								})
							}
							theme={state.editorTheme}
							options={{
								minimap: { enabled: false },
								fontSize: state.editorFontSize,
								tabSize: 2,
								automaticLayout: true,
								scrollBeyondLastLine: false,
								wordWrap: "on",
								lineNumbers: "on",
								renderLineHighlight: "line",
								cursorBlinking: "smooth",
								smoothScrolling: true,
							}}
						/>
					</div>

					{/* エディタフッター */}
					<div className="border-t px-3 py-1.5 flex items-center justify-between text-xs text-muted-foreground">
						<span>
							{state.editorTheme === "vs-dark" ? "ダーク" : "ライト"}テーマ
						</span>
						<span>
							{state.saveStatus === "saved" && "✓ 保存済み"}
							{state.saveStatus === "saving" && "保存中..."}
							{state.saveStatus === "idle" && "30秒ごとに自動保存"}
							{state.saveStatus === "error" && "⚠ 保存エラー"}
						</span>
					</div>
				</div>
			</div>

			{/* 提出確認ダイアログ */}
			<AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>テストを提出しますか？</AlertDialogTitle>
						<AlertDialogDescription>
							提出後は回答を変更できません。
							<br />
							残り時間: {formatTime(state.remainingSeconds)}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<div className="my-4 space-y-2">
						{problems.map((problem) => (
							<div key={problem.id} className="flex items-center gap-2 text-sm">
								{hasAnswer(problem.id) ? (
									<CheckCircle className="h-4 w-4 text-green-500" />
								) : (
									<Circle className="h-4 w-4 text-muted-foreground" />
								)}
								<span>問題{problem.id}: {problem.title}</span>
								{!hasAnswer(problem.id) && (
									<Badge variant="outline" className="text-orange-500 border-orange-500">
										未回答
									</Badge>
								)}
							</div>
						))}
					</div>
					<AlertDialogFooter>
						<AlertDialogCancel>キャンセル</AlertDialogCancel>
						<AlertDialogAction onClick={handleSubmit}>
							提出する
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

function getMonacoLanguage(language: string): string {
	const map: Record<string, string> = {
		javascript: "javascript",
		typescript: "typescript",
		python: "python",
		java: "java",
		cpp: "cpp",
		go: "go",
		rust: "rust",
	};
	return map[language] ?? "plaintext";
}
