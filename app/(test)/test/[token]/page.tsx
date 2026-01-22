import { notFound, redirect } from "next/navigation";
import { validateToken, isExpired, processExpiredCandidate } from "@/lib/services/token-service";
import { TestStartClient } from "./test-start-client";

interface PageProps {
	params: Promise<{ token: string }>;
}

export default async function TestStartPage({ params }: PageProps) {
	const { token } = await params;

	// トークンを検証
	const result = await validateToken(token);

	if (!result.success) {
		const error = result.error;

		if (error.type === "INVALID_TOKEN") {
			notFound();
		}

		if (error.type === "EXPIRED_TOKEN") {
			return (
				<div className="flex min-h-screen items-center justify-center">
					<div className="max-w-md text-center">
						<h1 className="text-2xl font-bold text-destructive mb-4">
							リンクの有効期限切れ
						</h1>
						<p className="text-muted-foreground">
							このテストリンクは有効期限が切れています。
							管理者にお問い合わせください。
						</p>
					</div>
				</div>
			);
		}

		if (error.type === "ALREADY_SUBMITTED") {
			redirect(`/test/${token}/complete`);
		}

		// Handle any other error types
		notFound();
	}

	const candidate = result.data;

	// 時間切れの場合は自動提出して完了画面へリダイレクト
	if (candidate.status === "in_progress" && isExpired(candidate)) {
		await processExpiredCandidate(candidate.id);
		redirect(`/test/${token}/complete`);
	}

	// 既にテスト進行中の場合は試験画面にリダイレクト
	if (candidate.status === "in_progress") {
		redirect(`/test/${token}/exam`);
	}

	// 基本情報が入力済みかどうかを確認
	const basicInfoSubmitted = candidate.basicInfoSubmittedAt !== null;

	return (
		<TestStartClient
			token={token}
			candidateName={candidate.name}
			basicInfoSubmitted={basicInfoSubmitted}
		/>
	);
}
