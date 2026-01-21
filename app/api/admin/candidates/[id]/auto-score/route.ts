import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { runAutoScore } from "@/lib/services/auto-scoring-service";
import { db } from "@/db";
import { candidates, submissions } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * POST /api/admin/candidates/[id]/auto-score
 * 指定候補者の全回答を自動採点
 */
export async function POST(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	// 管理者認証チェック
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	try {
		const { id } = await params;

		// 候補者の存在確認
		const [candidate] = await db
			.select()
			.from(candidates)
			.where(eq(candidates.id, id));

		if (!candidate) {
			return NextResponse.json(
				{ error: "Candidate not found" },
				{ status: 404 }
			);
		}

		// Judge0 API設定確認
		if (!process.env.JUDGE0_API_KEY) {
			return NextResponse.json(
				{
					error: "Auto-scoring is not configured",
					message: "JUDGE0_API_KEY environment variable is not set"
				},
				{ status: 503 }
			);
		}

		// 自動採点を実行
		const result = await runAutoScore(id);

		// 候補者の合計スコアを更新
		await db
			.update(candidates)
			.set({ score: result.totalScore })
			.where(eq(candidates.id, id));

		return NextResponse.json({
			success: true,
			candidateId: id,
			candidateName: candidate.name,
			totalScore: result.totalScore,
			maxScore: result.maxScore,
			problemResults: result.problemResults.map((pr) => ({
				problemId: pr.problemId,
				title: pr.title,
				earnedPoints: pr.earnedPoints,
				maxPoints: pr.maxPoints,
				passedCount: pr.passedCount,
				totalCount: pr.totalCount,
			})),
			executedAt: result.executedAt,
		});
	} catch (error) {
		console.error("Auto-scoring error:", error);
		return NextResponse.json(
			{
				error: "Auto-scoring failed",
				message: error instanceof Error ? error.message : "Unknown error"
			},
			{ status: 500 }
		);
	}
}

/**
 * GET /api/admin/candidates/[id]/auto-score
 * 最新の自動採点結果を取得（詳細テストケース結果付き）
 */
export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	// 管理者認証チェック
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	try {
		const { id } = await params;

		// 候補者情報を取得
		const [candidate] = await db
			.select()
			.from(candidates)
			.where(eq(candidates.id, id));

		if (!candidate) {
			return NextResponse.json(
				{ error: "Candidate not found" },
				{ status: 404 }
			);
		}

		// submissions から auto_score を集計
		const candidateSubmissions = await db
			.select()
			.from(submissions)
			.where(eq(submissions.candidateId, id));

		const autoScoreByProblem: Record<string, number | null> = {};
		for (const sub of candidateSubmissions) {
			autoScoreByProblem[sub.problemId] = sub.autoScore;
		}

		const totalAutoScore = candidateSubmissions.reduce(
			(sum, sub) => sum + (sub.autoScore || 0),
			0
		);

		return NextResponse.json({
			candidateId: id,
			candidateName: candidate.name,
			totalScore: candidate.score,
			totalAutoScore,
			submissionCount: candidateSubmissions.length,
			autoScoreByProblem,
		});
	} catch (error) {
		console.error("Get auto-score error:", error);
		return NextResponse.json(
			{ error: "Failed to get auto-score" },
			{ status: 500 }
		);
	}
}
