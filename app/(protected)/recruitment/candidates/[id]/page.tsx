import { notFound } from "next/navigation";
import { db } from "@/db";
import { candidates, submissions, activityLogs, problems } from "@/db/schema";
import { eq, desc, asc } from "drizzle-orm";
import { CandidateDetailClient } from "./candidate-detail-client";
import { AdminHeader } from "@/components/admin-header";

interface PageProps {
	params: Promise<{ id: string }>;
}

export default async function CandidateDetailPage({ params }: PageProps) {
	const { id } = await params;

	// 候補者を取得
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, id),
	});

	if (!candidate) {
		notFound();
	}

	// 回答を取得
	const candidateSubmissions = await db.query.submissions.findMany({
		where: eq(submissions.candidateId, id),
	});

	// 問題一覧を取得
	const problemList = await db.query.problems.findMany({
		orderBy: [asc(problems.orderIndex)],
	});

	// 不正検知ログを取得
	const logs = await db.query.activityLogs.findMany({
		where: eq(activityLogs.candidateId, id),
		orderBy: [desc(activityLogs.createdAt)],
		limit: 100,
	});

	return (
		<>
			<AdminHeader
				breadcrumbs={[
					{ label: "採用テスト", href: "/recruitment" },
					{ label: "候補者管理", href: "/recruitment/candidates" },
					{ label: candidate.name },
				]}
			/>
			<CandidateDetailClient
				candidate={candidate}
				submissions={candidateSubmissions}
				problems={problemList}
				activityLogs={logs}
			/>
		</>
	);
}
