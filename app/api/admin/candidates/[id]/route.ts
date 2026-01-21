import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { candidates, submissions, activityLogs } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCandidateScores } from "@/lib/services/scoring-service";
import { processExpiredCandidate } from "@/lib/services/token-service";

// GET /api/admin/candidates/[id] - 候補者詳細取得
export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const { id } = await params;

	// 時間切れの場合は自動提出処理
	try {
		await processExpiredCandidate(id);
	} catch (error) {
		console.error("Failed to process expired candidate:", error);
	}

	// 候補者を取得
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, id),
	});

	if (!candidate) {
		return NextResponse.json(
			{ error: "NOT_FOUND", message: "候補者が見つかりません。" },
			{ status: 404 }
		);
	}

	// 回答を取得
	const candidateSubmissions = await db.query.submissions.findMany({
		where: eq(submissions.candidateId, id),
	});

	// 採点情報を取得
	const scoresResult = await getCandidateScores(id);
	const scores = scoresResult.success ? scoresResult.data : null;

	// 不正検知ログを取得
	const logs = await db.query.activityLogs.findMany({
		where: eq(activityLogs.candidateId, id),
		orderBy: [desc(activityLogs.createdAt)],
		limit: 100,
	});

	return NextResponse.json({
		candidate: {
			id: candidate.id,
			name: candidate.name,
			email: candidate.email,
			status: candidate.status,
			score: candidate.score,
			autoSubmitted: candidate.autoSubmitted,
			startedAt: candidate.startedAt,
			submittedAt: candidate.submittedAt,
			tokenExpiresAt: candidate.tokenExpiresAt,
			createdAt: candidate.createdAt,
		},
		submissions: candidateSubmissions.map((s) => ({
			id: s.id,
			problemId: s.problemId,
			code: s.code,
			language: s.language,
			score: s.score,
			autoScore: s.autoScore,
			submittedAt: s.submittedAt,
			updatedAt: s.updatedAt,
		})),
		scores,
		activityLogs: logs.map((l) => ({
			id: l.id,
			eventType: l.eventType,
			eventData: l.eventData,
			createdAt: l.createdAt,
		})),
	});
}

// DELETE /api/admin/candidates/[id] - 候補者削除
export async function DELETE(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const { id } = await params;

	// 候補者を取得
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, id),
	});

	if (!candidate) {
		return NextResponse.json(
			{ error: "NOT_FOUND", message: "候補者が見つかりません。" },
			{ status: 404 }
		);
	}

	// 候補者を削除（cascade削除で関連データも削除される）
	await db.delete(candidates).where(eq(candidates.id, id));

	return NextResponse.json({ success: true });
}
