"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, AlertTriangle, Info } from "lucide-react";
import { BasicInfoForm } from "./basic-info-form";

interface TestStartClientProps {
	token: string;
	candidateName: string;
	basicInfoSubmitted?: boolean;
}

export function TestStartClient({ token, candidateName, basicInfoSubmitted = false }: TestStartClientProps) {
	const router = useRouter();
	const [agreed, setAgreed] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [showAgreement, setShowAgreement] = useState(basicInfoSubmitted);

	const handleStartTest = async () => {
		if (!agreed) return;

		setIsLoading(true);
		setError(null);

		try {
			const response = await fetch(`/api/test/${token}/start`, {
				method: "POST",
			});

			if (!response.ok) {
				const data = await response.json();
				throw new Error(data.message || "テストの開始に失敗しました");
			}

			router.push(`/test/${token}/exam`);
		} catch (err) {
			setError(err instanceof Error ? err.message : "テストの開始に失敗しました");
			setIsLoading(false);
		}
	};

	// 基本情報入力完了時のコールバック
	const handleBasicInfoComplete = () => {
		setShowAgreement(true);
	};

	// 基本情報未入力の場合は基本情報フォームを表示
	if (!showAgreement) {
		return (
			<BasicInfoForm
				token={token}
				candidateName={candidateName}
				onComplete={handleBasicInfoComplete}
			/>
		);
	}

	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<Card className="w-full max-w-2xl">
				<CardHeader className="text-center">
					<CardTitle className="text-2xl">プログラミング採用テスト</CardTitle>
					<CardDescription>
						{candidateName}さん、テストを開始する前に以下の注意事項をご確認ください。
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					{/* 注意事項 */}
					<div className="space-y-4">
						<Alert>
							<Clock className="h-4 w-4" />
							<AlertDescription>
								<strong>制限時間: 100分</strong>
								<br />
								テスト開始後、100分が経過すると自動的に提出されます。
								一度開始すると中断できません。
							</AlertDescription>
						</Alert>

						<Alert>
							<Info className="h-4 w-4" />
							<AlertDescription>
								<strong>AI使用について</strong>
								<br />
								ChatGPT、GitHub Copilotなどのツールの使用は許可されています。
								ただし、回答の理解と説明ができることが重要です。
							</AlertDescription>
						</Alert>

						<Alert variant="destructive">
							<AlertTriangle className="h-4 w-4" />
							<AlertDescription>
								<strong>注意事項</strong>
								<br />
								• 問題内容の外部への流出は固く禁止されています
								<br />
								• 他者との共同作業は禁止されています
								<br />
								• タブ切り替え等の操作は記録されます
							</AlertDescription>
						</Alert>
					</div>

					{/* 問題概要 */}
					<div className="rounded-lg border p-4">
						<h3 className="font-semibold mb-2">問題構成</h3>
						<p className="text-sm text-muted-foreground">
							7問のアルゴリズム問題（A〜G）に取り組んでいただきます。
						</p>
						<ul className="text-sm text-muted-foreground mt-2 space-y-1">
							<li>• A, B: 基礎問題（各100点）</li>
							<li>• C, D: 標準問題（各150点）</li>
							<li>• E, F, G: 応用問題（各200点）</li>
							<li>• 合計: 1100点満点</li>
						</ul>
					</div>

					{/* 同意チェックボックス */}
					<div className="flex items-start space-x-3">
						<Checkbox
							id="agree"
							checked={agreed}
							onCheckedChange={(checked) => setAgreed(checked === true)}
						/>
						<label
							htmlFor="agree"
							className="text-sm leading-relaxed cursor-pointer"
						>
							上記の注意事項を確認し、テストを開始することに同意します。
							問題内容を外部に流出させないことを約束します。
						</label>
					</div>

					{/* エラー表示 */}
					{error && (
						<Alert variant="destructive">
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}

					{/* 開始ボタン */}
					<Button
						className="w-full"
						size="lg"
						disabled={!agreed || isLoading}
						onClick={handleStartTest}
					>
						{isLoading ? "開始中..." : "テストを開始する"}
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
