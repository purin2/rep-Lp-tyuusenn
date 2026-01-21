"use client";

import { useState, useEffect, useCallback, useReducer } from "react";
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
import { cn } from "@/lib/utils";
import { Clock, Save, Send, CheckCircle, Circle } from "lucide-react";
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
}

type ExamAction =
	| { type: "SELECT_PROBLEM"; problemId: string }
	| { type: "UPDATE_CODE"; problemId: string; code: string }
	| { type: "UPDATE_LANGUAGE"; problemId: string; language: string }
	| { type: "TICK_TIMER" }
	| { type: "SET_SAVE_STATUS"; status: ExamState["saveStatus"] }
	| { type: "START_SUBMIT" }
	| { type: "SUBMIT_COMPLETE" };

const LANGUAGES = [
	{ value: "javascript", label: "JavaScript" },
	{ value: "typescript", label: "TypeScript" },
	{ value: "python", label: "Python" },
	{ value: "java", label: "Java" },
	{ value: "cpp", label: "C++" },
	{ value: "go", label: "Go" },
	{ value: "rust", label: "Rust" },
];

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
		case "SET_SAVE_STATUS":
			return { ...state, saveStatus: action.status };
		case "START_SUBMIT":
			return { ...state, isSubmitting: true };
		case "SUBMIT_COMPLETE":
			return { ...state, isSubmitting: false };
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

	// タイマー
	useEffect(() => {
		const timer = setInterval(() => {
			dispatch({ type: "TICK_TIMER" });
		}, 1000);

		return () => clearInterval(timer);
	}, []);

	// 時間切れ自動提出
	useEffect(() => {
		if (state.remainingSeconds <= 0 && !state.isSubmitting) {
			handleSubmit();
		}
	}, [state.remainingSeconds, state.isSubmitting]);

	// 自動保存（30秒ごと）
	useEffect(() => {
		const saveInterval = setInterval(async () => {
			await handleSave();
		}, 30000);

		return () => clearInterval(saveInterval);
	}, [state.submissions]);

	// 不正検知イベントリスナー
	useEffect(() => {
		const handleVisibilityChange = () => {
			const eventType = document.hidden ? "visibility_hidden" : "visibility_visible";
			logActivity(eventType);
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
	}, [logActivity]);

	// 保存処理
	const handleSave = async () => {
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
	};

	// 提出処理
	const handleSubmit = async () => {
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
	};

	// 残り時間をフォーマット
	const formatTime = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
	};

	// 回答済みかどうかを判定
	const hasAnswer = (problemId: string) => {
		const submission = state.submissions[problemId];
		return submission?.code?.trim().length > 0;
	};

	return (
		<div className="flex h-screen flex-col">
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
						{state.saveStatus === "saved" && "保存完了"}
						{state.saveStatus === "error" && (
							<span className="text-destructive">保存エラー</span>
						)}
						{state.saveStatus === "idle" && "未保存"}
					</div>

					{/* タイマー */}
					<div
						className={cn(
							"flex items-center gap-2 font-mono text-lg font-bold",
							state.remainingSeconds <= 600 && "text-destructive"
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
				<div className="flex w-1/2 flex-col border-r">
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
					<ScrollArea className="flex-1 p-4">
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

								<div className="prose prose-sm dark:prose-invert max-w-none">
									<div
										dangerouslySetInnerHTML={{
											__html: currentProblem.description.replace(/\n/g, "<br />"),
										}}
									/>
								</div>

								<div>
									<h3 className="font-semibold mb-2">制約</h3>
									<pre className="bg-muted p-3 rounded text-sm whitespace-pre-wrap">
										{currentProblem.constraints}
									</pre>
								</div>

								<div>
									<h3 className="font-semibold mb-2">入力形式</h3>
									<pre className="bg-muted p-3 rounded text-sm">
										{currentProblem.inputFormat}
									</pre>
								</div>

								<div>
									<h3 className="font-semibold mb-2">出力形式</h3>
									<pre className="bg-muted p-3 rounded text-sm">
										{currentProblem.outputFormat}
									</pre>
								</div>

								<div>
									<h3 className="font-semibold mb-2">入出力例</h3>
									{currentProblem.examples.map((example, idx) => (
										<div key={idx} className="mb-4">
											<div className="grid grid-cols-2 gap-4">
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
											</div>
											{example.explanation && (
												<p className="text-sm text-muted-foreground mt-2">
													説明: {example.explanation}
												</p>
											)}
										</div>
									))}
								</div>
							</div>
						)}
					</ScrollArea>
				</div>

				{/* 右側: コードエディタ */}
				<div className="flex w-1/2 flex-col">
					{/* エディタヘッダー */}
					<div className="flex items-center justify-between border-b p-2">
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
							<SelectTrigger className="w-40">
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

						<Button variant="outline" size="sm" onClick={handleSave}>
							<Save className="mr-2 h-4 w-4" />
							保存
						</Button>
					</div>

					{/* Monaco Editor */}
					<div className="flex-1">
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
							theme="vs-dark"
							options={{
								minimap: { enabled: false },
								fontSize: 14,
								tabSize: 2,
								automaticLayout: true,
								scrollBeyondLastLine: false,
							}}
						/>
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
