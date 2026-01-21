import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { candidates, submissions, type Submission } from "@/db/schema";
import type { Result } from "./token-service";

// ============================================
// Types
// ============================================

export type SubmissionError =
	| { type: "CANDIDATE_NOT_FOUND" }
	| { type: "ALREADY_SUBMITTED" }
	| { type: "TIME_EXPIRED" }
	| { type: "NOT_STARTED" };

export interface DraftSubmission {
	problemId: string;
	code: string;
	language: string;
}

// テスト制限時間（100分 = 6000秒）
const TEST_DURATION_SECONDS = 100 * 60;

// ============================================
// Submission Service
// ============================================

/**
 * 回答をドラフト保存する（自動保存用）
 */
export async function saveDraft(
	candidateId: string,
	drafts: DraftSubmission[]
): Promise<Result<void, SubmissionError>> {
	// 候補者を取得
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, candidateId),
	});

	if (!candidate) {
		return { success: false, error: { type: "CANDIDATE_NOT_FOUND" } };
	}

	// 提出済みチェック
	if (candidate.status === "submitted") {
		return { success: false, error: { type: "ALREADY_SUBMITTED" } };
	}

	// テスト未開始チェック
	if (candidate.status === "invited" || !candidate.startedAt) {
		return { success: false, error: { type: "NOT_STARTED" } };
	}

	// 制限時間チェック
	const elapsedSeconds = Math.floor(
		(Date.now() - candidate.startedAt.getTime()) / 1000
	);
	if (elapsedSeconds > TEST_DURATION_SECONDS) {
		return { success: false, error: { type: "TIME_EXPIRED" } };
	}

	// 各問題の回答を保存（upsert）
	for (const draft of drafts) {
		const existing = await db.query.submissions.findFirst({
			where: and(
				eq(submissions.candidateId, candidateId),
				eq(submissions.problemId, draft.problemId)
			),
		});

		if (existing) {
			// 更新
			await db
				.update(submissions)
				.set({
					code: draft.code,
					language: draft.language,
					updatedAt: new Date(),
				})
				.where(eq(submissions.id, existing.id));
		} else {
			// 新規作成
			await db.insert(submissions).values({
				candidateId,
				problemId: draft.problemId,
				code: draft.code,
				language: draft.language,
			});
		}
	}

	return { success: true, data: undefined };
}

/**
 * 候補者の全回答を取得
 */
export async function getSubmissions(
	candidateId: string
): Promise<Result<Submission[], SubmissionError>> {
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, candidateId),
	});

	if (!candidate) {
		return { success: false, error: { type: "CANDIDATE_NOT_FOUND" } };
	}

	const result = await db.query.submissions.findMany({
		where: eq(submissions.candidateId, candidateId),
	});

	return { success: true, data: result };
}

/**
 * テストを最終提出する
 */
export async function submitAll(
	candidateId: string
): Promise<Result<void, SubmissionError>> {
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, candidateId),
	});

	if (!candidate) {
		return { success: false, error: { type: "CANDIDATE_NOT_FOUND" } };
	}

	// 提出済みチェック
	if (candidate.status === "submitted") {
		return { success: false, error: { type: "ALREADY_SUBMITTED" } };
	}

	// テスト未開始チェック
	if (candidate.status === "invited" || !candidate.startedAt) {
		return { success: false, error: { type: "NOT_STARTED" } };
	}

	const now = new Date();

	// 全回答の提出時刻を更新
	await db
		.update(submissions)
		.set({
			submittedAt: now,
		})
		.where(eq(submissions.candidateId, candidateId));

	// 候補者のステータスを更新
	await db
		.update(candidates)
		.set({
			status: "submitted",
			submittedAt: now,
		})
		.where(eq(candidates.id, candidateId));

	return { success: true, data: undefined };
}

/**
 * 候補者の特定問題の回答を取得
 */
export async function getSubmission(
	candidateId: string,
	problemId: string
): Promise<Submission | null> {
	const result = await db.query.submissions.findFirst({
		where: and(
			eq(submissions.candidateId, candidateId),
			eq(submissions.problemId, problemId)
		),
	});

	return result ?? null;
}

/**
 * 時間切れによる自動提出
 */
export async function autoSubmitOnTimeout(
	candidateId: string
): Promise<Result<void, SubmissionError>> {
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, candidateId),
	});

	if (!candidate) {
		return { success: false, error: { type: "CANDIDATE_NOT_FOUND" } };
	}

	// 既に提出済みならスキップ
	if (candidate.status === "submitted") {
		return { success: true, data: undefined };
	}

	// テスト未開始ならエラー
	if (candidate.status === "invited" || !candidate.startedAt) {
		return { success: false, error: { type: "NOT_STARTED" } };
	}

	// 制限時間を超過しているか確認
	const elapsedSeconds = Math.floor(
		(Date.now() - candidate.startedAt.getTime()) / 1000
	);

	if (elapsedSeconds < TEST_DURATION_SECONDS) {
		// まだ時間内なら通常の提出として処理
		return submitAll(candidateId);
	}

	// 時間切れ提出
	return submitAll(candidateId);
}
