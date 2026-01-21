import { eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates, submissions, problems } from "@/db/schema";
import type { Result } from "./token-service";

// ============================================
// Types
// ============================================

export type ScoringError =
	| { type: "SUBMISSION_NOT_FOUND" }
	| { type: "CANDIDATE_NOT_FOUND" }
	| { type: "INVALID_SCORE"; max: number }
	| { type: "PROBLEM_NOT_FOUND" };

export interface ScoreInput {
	problemId: string;
	score: number;
}

export interface CandidateScores {
	candidateId: string;
	totalScore: number;
	maxPossibleScore: number;
	problemScores: {
		problemId: string;
		problemTitle: string;
		maxPoints: number;
		score: number | null;
		autoScore: number | null;
		isGraded: boolean;
	}[];
}

// 問題別配点
const PROBLEM_POINTS: Record<string, number> = {
	A: 100,
	B: 100,
	C: 150,
	D: 150,
	E: 200,
	F: 200,
	G: 200,
};

// 合計満点
const MAX_TOTAL_SCORE = 1100;

// ============================================
// Scoring Service
// ============================================

/**
 * 手動スコアを設定する
 */
export async function setManualScore(
	submissionId: string,
	score: number
): Promise<Result<void, ScoringError>> {
	// 回答を取得
	const submission = await db.query.submissions.findFirst({
		where: eq(submissions.id, submissionId),
	});

	if (!submission) {
		return { success: false, error: { type: "SUBMISSION_NOT_FOUND" } };
	}

	// 問題の配点を取得
	const problem = await db.query.problems.findFirst({
		where: eq(problems.id, submission.problemId),
	});

	const maxPoints = problem?.points ?? PROBLEM_POINTS[submission.problemId] ?? 0;

	// スコア範囲チェック
	if (score < 0 || score > maxPoints) {
		return { success: false, error: { type: "INVALID_SCORE", max: maxPoints } };
	}

	// スコアを更新
	await db
		.update(submissions)
		.set({
			score,
			updatedAt: new Date(),
		})
		.where(eq(submissions.id, submissionId));

	// 候補者の合計スコアを更新
	await updateCandidateTotalScore(submission.candidateId);

	return { success: true, data: undefined };
}

/**
 * 複数問題のスコアを一括設定する
 */
export async function setMultipleScores(
	candidateId: string,
	scores: ScoreInput[]
): Promise<Result<void, ScoringError>> {
	// 候補者を確認
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, candidateId),
	});

	if (!candidate) {
		return { success: false, error: { type: "CANDIDATE_NOT_FOUND" } };
	}

	for (const { problemId, score } of scores) {
		// 回答を取得（または作成）
		let submission = await db.query.submissions.findFirst({
			where: eq(submissions.candidateId, candidateId),
		});

		// 回答がない場合は問題の配点で検証
		const problem = await db.query.problems.findFirst({
			where: eq(problems.id, problemId),
		});

		const maxPoints = problem?.points ?? PROBLEM_POINTS[problemId] ?? 0;

		// スコア範囲チェック
		if (score < 0 || score > maxPoints) {
			return { success: false, error: { type: "INVALID_SCORE", max: maxPoints } };
		}

		// 回答がある場合は更新
		submission = await db.query.submissions.findFirst({
			where: eq(submissions.candidateId, candidateId),
		});

		if (submission) {
			await db
				.update(submissions)
				.set({
					score,
					updatedAt: new Date(),
				})
				.where(
					eq(submissions.id, submission.id)
				);
		}
	}

	// 合計スコアを更新
	await updateCandidateTotalScore(candidateId);

	return { success: true, data: undefined };
}

/**
 * 候補者の合計スコアを計算して更新する
 */
export async function updateCandidateTotalScore(
	candidateId: string
): Promise<Result<number, ScoringError>> {
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, candidateId),
	});

	if (!candidate) {
		return { success: false, error: { type: "CANDIDATE_NOT_FOUND" } };
	}

	// 全回答を取得
	const candidateSubmissions = await db.query.submissions.findMany({
		where: eq(submissions.candidateId, candidateId),
	});

	// 合計スコアを計算（手動スコアを優先、なければ自動スコア）
	let totalScore = 0;
	for (const submission of candidateSubmissions) {
		const score = submission.score ?? submission.autoScore ?? 0;
		totalScore += score;
	}

	// 候補者のスコアを更新
	await db
		.update(candidates)
		.set({ score: totalScore })
		.where(eq(candidates.id, candidateId));

	return { success: true, data: totalScore };
}

/**
 * 候補者の採点状況を取得する
 */
export async function getCandidateScores(
	candidateId: string
): Promise<Result<CandidateScores, ScoringError>> {
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, candidateId),
	});

	if (!candidate) {
		return { success: false, error: { type: "CANDIDATE_NOT_FOUND" } };
	}

	// 全問題を取得
	const allProblems = await db.query.problems.findMany({
		orderBy: (problems, { asc }) => [asc(problems.orderIndex)],
	});

	// 候補者の回答を取得
	const candidateSubmissions = await db.query.submissions.findMany({
		where: eq(submissions.candidateId, candidateId),
	});

	// 回答をマップに変換
	const submissionMap = new Map(
		candidateSubmissions.map((s) => [s.problemId, s])
	);

	// 問題別スコア情報を構築
	const problemScores = allProblems.map((problem) => {
		const submission = submissionMap.get(problem.id);
		return {
			problemId: problem.id,
			problemTitle: problem.title,
			maxPoints: problem.points,
			score: submission?.score ?? null,
			autoScore: submission?.autoScore ?? null,
			isGraded: submission?.score !== null || submission?.autoScore !== null,
		};
	});

	// 合計スコアを計算
	let totalScore = 0;
	for (const ps of problemScores) {
		totalScore += ps.score ?? ps.autoScore ?? 0;
	}

	return {
		success: true,
		data: {
			candidateId,
			totalScore,
			maxPossibleScore: MAX_TOTAL_SCORE,
			problemScores,
		},
	};
}

/**
 * 問題の配点を取得
 */
export function getProblemPoints(problemId: string): number {
	return PROBLEM_POINTS[problemId] ?? 0;
}

/**
 * 最大合計スコアを取得
 */
export function getMaxTotalScore(): number {
	return MAX_TOTAL_SCORE;
}
