import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";

export default function AnalyticsPage() {
	return (
		<div className="flex flex-1 flex-col gap-4 p-4">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">分析</h1>
			</div>

			<Alert>
				<Info className="h-4 w-4" />
				<AlertDescription>
					分析・可視化機能はPhase 3で実装予定です。
					スコア分布、問題別正答率、候補者比較などの機能が追加されます。
				</AlertDescription>
			</Alert>

			<div className="grid grid-cols-2 gap-4">
				<Card>
					<CardHeader>
						<CardTitle>スコア分布</CardTitle>
						<CardDescription>
							候補者の総合スコアのヒストグラム
						</CardDescription>
					</CardHeader>
					<CardContent className="h-64 flex items-center justify-center text-muted-foreground">
						Phase 3で実装予定
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>問題別正答率</CardTitle>
						<CardDescription>
							各問題の正答率を棒グラフで表示
						</CardDescription>
					</CardHeader>
					<CardContent className="h-64 flex items-center justify-center text-muted-foreground">
						Phase 3で実装予定
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>候補者比較</CardTitle>
						<CardDescription>
							複数候補者のスコアをレーダーチャートで比較
						</CardDescription>
					</CardHeader>
					<CardContent className="h-64 flex items-center justify-center text-muted-foreground">
						Phase 3で実装予定
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>統計情報</CardTitle>
						<CardDescription>
							平均点、中央値、標準偏差などの統計
						</CardDescription>
					</CardHeader>
					<CardContent className="h-64 flex items-center justify-center text-muted-foreground">
						Phase 3で実装予定
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
