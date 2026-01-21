import { notFound } from "next/navigation";
import { validateToken } from "@/lib/services/token-service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";

interface PageProps {
	params: Promise<{ token: string }>;
}

export default async function TestCompletePage({ params }: PageProps) {
	const { token } = await params;

	// トークンを検証（存在確認のみ）
	const result = await validateToken(token);

	// 完全に無効なトークンの場合のみ404
	if (!result.success && result.error.type === "INVALID_TOKEN") {
		notFound();
	}

	// 提出済み以外の状態でも完了画面を表示
	// （時間切れで自動提出された場合など）

	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<Card className="w-full max-w-md text-center">
				<CardHeader>
					<div className="flex justify-center mb-4">
						<CheckCircle2 className="h-16 w-16 text-green-500" />
					</div>
					<CardTitle className="text-2xl">テスト提出完了</CardTitle>
					<CardDescription>
						お疲れ様でした。テストの提出が完了しました。
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<p className="text-muted-foreground">
						採点結果は後日ご連絡いたします。
					</p>
					<p className="text-sm text-muted-foreground">
						このページは閉じても問題ありません。
					</p>
				</CardContent>
			</Card>
		</div>
	);
}
