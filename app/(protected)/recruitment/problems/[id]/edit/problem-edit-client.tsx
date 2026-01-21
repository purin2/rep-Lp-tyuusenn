"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Save, Plus, Trash2, AlertCircle } from "lucide-react";
import type { Problem } from "@/db/schema";

type Example = {
	input: string;
	output: string;
	explanation?: string;
};

interface ProblemEditClientProps {
	problem: Problem;
}

export function ProblemEditClient({ problem }: ProblemEditClientProps) {
	const router = useRouter();
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// フォーム状態
	const [title, setTitle] = useState(problem.title);
	const [description, setDescription] = useState(problem.description);
	const [constraints, setConstraints] = useState(problem.constraints);
	const [inputFormat, setInputFormat] = useState(problem.inputFormat);
	const [outputFormat, setOutputFormat] = useState(problem.outputFormat);
	const [points, setPoints] = useState(problem.points);
	const [isActive, setIsActive] = useState(problem.isActive);
	const [examples, setExamples] = useState<Example[]>(problem.examples);

	const handleSave = async () => {
		setSaving(true);
		setError(null);

		try {
			const response = await fetch(`/api/admin/problems/${problem.id}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					title,
					description,
					constraints,
					inputFormat,
					outputFormat,
					points,
					isActive,
					examples,
				}),
			});

			if (!response.ok) {
				const data = await response.json();
				throw new Error(data.message || "保存に失敗しました");
			}

			router.push(`/recruitment/problems/${problem.id}`);
			router.refresh();
		} catch (err) {
			setError(err instanceof Error ? err.message : "エラーが発生しました");
		} finally {
			setSaving(false);
		}
	};

	const addExample = () => {
		setExamples([...examples, { input: "", output: "", explanation: "" }]);
	};

	const updateExample = (index: number, field: keyof Example, value: string) => {
		const newExamples = [...examples];
		newExamples[index] = { ...newExamples[index], [field]: value };
		setExamples(newExamples);
	};

	const removeExample = (index: number) => {
		setExamples(examples.filter((_, i) => i !== index));
	};

	return (
		<div className="flex flex-1 flex-col gap-4 p-4">
			{/* ヘッダー */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-4">
					<Button variant="ghost" size="icon" asChild>
						<Link href={`/recruitment/problems/${problem.id}`}>
							<ArrowLeft className="h-4 w-4" />
						</Link>
					</Button>
					<h1 className="text-2xl font-bold">
						問題{problem.id}を編集
					</h1>
				</div>
				<div className="flex items-center gap-2">
					<Button variant="outline" asChild>
						<Link href={`/recruitment/problems/${problem.id}`}>
							キャンセル
						</Link>
					</Button>
					<Button onClick={handleSave} disabled={saving}>
						<Save className="h-4 w-4 mr-2" />
						{saving ? "保存中..." : "保存"}
					</Button>
				</div>
			</div>

			{error && (
				<Alert variant="destructive">
					<AlertCircle className="h-4 w-4" />
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			)}

			{/* タブ */}
			<Tabs defaultValue="basic" className="flex-1">
				<TabsList>
					<TabsTrigger value="basic">基本情報</TabsTrigger>
					<TabsTrigger value="examples">入出力例</TabsTrigger>
				</TabsList>

				{/* 基本情報タブ */}
				<TabsContent value="basic" className="space-y-4">
					<div className="grid grid-cols-2 gap-4">
						{/* 左カラム：フォーム */}
						<div className="space-y-4">
							<Card>
								<CardHeader>
									<CardTitle>基本設定</CardTitle>
								</CardHeader>
								<CardContent className="space-y-4">
									<div className="space-y-2">
										<Label htmlFor="title">タイトル</Label>
										<Input
											id="title"
											value={title}
											onChange={(e) => setTitle(e.target.value)}
											placeholder="問題のタイトル"
										/>
									</div>

									<div className="grid grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label htmlFor="points">配点</Label>
											<Input
												id="points"
												type="number"
												value={points}
												onChange={(e) => setPoints(parseInt(e.target.value) || 0)}
												min={0}
											/>
										</div>
										<div className="space-y-2">
											<Label>ステータス</Label>
											<div className="flex items-center space-x-2 pt-2">
												<Switch
													id="isActive"
													checked={isActive}
													onCheckedChange={setIsActive}
												/>
												<Label htmlFor="isActive" className="font-normal">
													{isActive ? "有効" : "無効"}
												</Label>
											</div>
										</div>
									</div>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>問題文</CardTitle>
								</CardHeader>
								<CardContent>
									<Textarea
										value={description}
										onChange={(e) => setDescription(e.target.value)}
										placeholder="問題の説明文"
										className="min-h-[200px] font-mono text-sm"
									/>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>制約</CardTitle>
								</CardHeader>
								<CardContent>
									<Textarea
										value={constraints}
										onChange={(e) => setConstraints(e.target.value)}
										placeholder="制約条件"
										className="min-h-[100px] font-mono text-sm"
									/>
								</CardContent>
							</Card>

							<div className="grid grid-cols-2 gap-4">
								<Card>
									<CardHeader>
										<CardTitle>入力形式</CardTitle>
									</CardHeader>
									<CardContent>
										<Textarea
											value={inputFormat}
											onChange={(e) => setInputFormat(e.target.value)}
											placeholder="入力形式の説明"
											className="min-h-[80px] font-mono text-sm"
										/>
									</CardContent>
								</Card>

								<Card>
									<CardHeader>
										<CardTitle>出力形式</CardTitle>
									</CardHeader>
									<CardContent>
										<Textarea
											value={outputFormat}
											onChange={(e) => setOutputFormat(e.target.value)}
											placeholder="出力形式の説明"
											className="min-h-[80px] font-mono text-sm"
										/>
									</CardContent>
								</Card>
							</div>
						</div>

						{/* 右カラム：プレビュー */}
						<Card>
							<CardHeader>
								<CardTitle>プレビュー</CardTitle>
							</CardHeader>
							<CardContent className="space-y-4">
								<div>
									<h3 className="font-semibold mb-2">問題文</h3>
									<div className="prose prose-sm dark:prose-invert max-w-none bg-muted p-4 rounded">
										<div
											dangerouslySetInnerHTML={{
												__html: description.replace(/\n/g, "<br />"),
											}}
										/>
									</div>
								</div>

								<div>
									<h3 className="font-semibold mb-2">制約</h3>
									<pre className="bg-muted p-3 rounded text-sm whitespace-pre-wrap">
										{constraints || "(未設定)"}
									</pre>
								</div>

								<div className="grid grid-cols-2 gap-4">
									<div>
										<h3 className="font-semibold mb-2">入力形式</h3>
										<pre className="bg-muted p-3 rounded text-sm">
											{inputFormat || "(未設定)"}
										</pre>
									</div>
									<div>
										<h3 className="font-semibold mb-2">出力形式</h3>
										<pre className="bg-muted p-3 rounded text-sm">
											{outputFormat || "(未設定)"}
										</pre>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</TabsContent>

				{/* 入出力例タブ */}
				<TabsContent value="examples" className="space-y-4">
					<Card>
						<CardHeader className="flex flex-row items-center justify-between">
							<CardTitle>入出力例</CardTitle>
							<Button onClick={addExample} size="sm">
								<Plus className="h-4 w-4 mr-2" />
								例を追加
							</Button>
						</CardHeader>
						<CardContent className="space-y-6">
							{examples.length === 0 ? (
								<p className="text-muted-foreground text-center py-8">
									入出力例がありません。「例を追加」ボタンで追加してください。
								</p>
							) : (
								examples.map((example, index) => (
									<div key={index} className="border rounded-lg p-4 space-y-4">
										<div className="flex items-center justify-between">
											<h4 className="font-medium">例 {index + 1}</h4>
											<Button
												variant="ghost"
												size="sm"
												onClick={() => removeExample(index)}
												className="text-destructive hover:text-destructive"
											>
												<Trash2 className="h-4 w-4" />
											</Button>
										</div>

										<div className="grid grid-cols-2 gap-4">
											<div className="space-y-2">
												<Label>入力</Label>
												<Textarea
													value={example.input}
													onChange={(e) => updateExample(index, "input", e.target.value)}
													placeholder="入力値"
													className="font-mono text-sm min-h-[100px]"
												/>
											</div>
											<div className="space-y-2">
												<Label>出力</Label>
												<Textarea
													value={example.output}
													onChange={(e) => updateExample(index, "output", e.target.value)}
													placeholder="期待される出力"
													className="font-mono text-sm min-h-[100px]"
												/>
											</div>
										</div>

										<div className="space-y-2">
											<Label>説明（オプション）</Label>
											<Textarea
												value={example.explanation || ""}
												onChange={(e) => updateExample(index, "explanation", e.target.value)}
												placeholder="この例についての説明"
												className="text-sm"
											/>
										</div>
									</div>
								))
							)}
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}
