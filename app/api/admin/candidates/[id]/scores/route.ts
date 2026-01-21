import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { candidates, submissions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
	setManualScore,
	updateCandidateTotalScore,
	getCandidateScores,
	getProblemPoints,
} from "@/lib/services/scoring-service";
import { z } from "zod";

const updateScoresSchema = z.object({
	scores: z.array(
		z.object({
			problemId: z.string(),
			score: z.number().min(0),
		})
	),
});

// PUT /api/admin/candidates/[id]/scores - 手動スコア保存
export async function PUT(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const { id } = await params;

	// 候補者を確認
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, id),
	});

	if (!candidate) {
		return NextResponse.json(
			{ error: "NOT_FOUND", message: "候補者が見つかりません。" },
			{ status: 404 }
		);
	}

	// リクエストボディをパース
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "INVALID_REQUEST", message: "リクエストボディが不正です。" },
			{ status: 400 }
		);
	}

	const parseResult = updateScoresSchema.safeParse(body);
	if (!parseResult.success) {
		return NextResponse.json(
			{
				error: "VALIDATION_ERROR",
				message: "入力内容が不正です。",
				details: parseResult.error.issues,
			},
			{ status: 400 }
		);
	}

	const { scores } = parseResult.data;

	// 各問題のスコアを更新
	for (const { problemId, score } of scores) {
		// 配点範囲をチェック
		const maxPoints = getProblemPoints(problemId);
		if (score > maxPoints) {
			return NextResponse.json(
				{
					error: "INVALID_SCORE",
					message: `問題${problemId}のスコアは${maxPoints}点以下である必要があります。`,
				},
				{ status: 400 }
			);
		}

		// 回答を取得または作成
		let submission = await db.query.submissions.findFirst({
			where: and(
				eq(submissions.candidateId, id),
				eq(submissions.problemId, problemId)
			),
		});

		if (submission) {
			// 既存の回答を更新
			await setManualScore(submission.id, score);
		} else {
			// 回答がない場合は新規作成
			const [newSubmission] = await db
				.insert(submissions)
				.values({
					candidateId: id,
					problemId,
					code: "",
					language: "none",
					score,
				})
				.returning();
			submission = newSubmission;
		}
	}

	// 合計スコアを更新
	await updateCandidateTotalScore(id);

	// 更新後のスコア情報を取得
	const scoresResult = await getCandidateScores(id);

	return NextResponse.json({
		success: true,
		scores: scoresResult.success ? scoresResult.data : null,
	});
}

// GET /api/admin/candidates/[id]/scores - スコア情報取得
export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const { id } = await params;

	const scoresResult = await getCandidateScores(id);

	if (!scoresResult.success) {
		return NextResponse.json(
			{ error: scoresResult.error.type, message: "スコア情報の取得に失敗しました。" },
			{ status: 404 }
		);
	}

	return NextResponse.json(scoresResult.data);
}
