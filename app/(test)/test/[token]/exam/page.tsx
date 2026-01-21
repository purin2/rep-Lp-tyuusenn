import { notFound, redirect } from "next/navigation";
import { getTestSession } from "@/lib/services/token-service";
import { getSubmissions } from "@/lib/services/submission-service";
import { db } from "@/db";
import { problems } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ExamClient } from "./exam-client";

interface PageProps {
	params: Promise<{ token: string }>;
}

export default async function ExamPage({ params }: PageProps) {
	const { token } = await params;

	// セッションを取得
	const sessionResult = await getTestSession(token);

	if (!sessionResult.success) {
		const error = sessionResult.error;

		if (error.type === "INVALID_TOKEN") {
			notFound();
		}

		if (error.type === "ALREADY_SUBMITTED") {
			redirect(`/test/${token}/complete`);
		}

		if (error.type === "NOT_STARTED") {
			redirect(`/test/${token}`);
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
						</p>
					</div>
				</div>
			);
		}

		// Handle any other error types
		notFound();
	}

	const session = sessionResult.data;

	// 残り時間が0以下の場合は自動提出
	if (session.remainingSeconds <= 0) {
		// 自動提出処理はクライアントサイドで行う
		redirect(`/test/${token}/complete`);
	}

	// 問題一覧を取得
	const problemList = await db.query.problems.findMany({
		where: eq(problems.isActive, true),
		orderBy: [asc(problems.orderIndex)],
	});

	// 既存の回答を取得
	const submissionsResult = await getSubmissions(session.candidateId);
	const existingSubmissions = submissionsResult.success ? submissionsResult.data : [];

	// 回答をマップに変換
	const submissionMap = Object.fromEntries(
		existingSubmissions.map((s) => [
			s.problemId,
			{ code: s.code, language: s.language },
		])
	);

	return (
		<ExamClient
			token={token}
			session={session}
			problems={problemList}
			initialSubmissions={submissionMap}
		/>
	);
}
