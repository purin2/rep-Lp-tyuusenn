/**
 * 自動採点サービス
 * 候補者の提出コードをテストケースで実行し、スコアを計算する
 */

import { db } from "@/db";
import { submissions, testCases, problems } from "@/db/schema";
import { eq, sum } from "drizzle-orm";
import { runTestCase, type ExecutionResult } from "./judge-service";

/**
 * 全問題の合計配点を取得
 */
async function getTotalMaxScore(): Promise<number> {
	const result = await db
		.select({ total: sum(problems.points) })
		.from(problems)
		.where(eq(problems.isActive, true));
	return Number(result[0]?.total) || 0;
}

export interface TestCaseResult {
	testCaseId: string;
	input: string;
	expectedOutput: string;
	actualOutput?: string;
	passed: boolean;
	status: ExecutionResult["status"];
	time?: string;
	memory?: number;
	isSample: boolean;
}

export interface ProblemScoreResult {
	problemId: string;
	title: string;
	maxPoints: number;
	earnedPoints: number;
	passedCount: number;
	totalCount: number;
	testCaseResults: TestCaseResult[];
}

export interface AutoScoreResult {
	candidateId: string;
	totalScore: number;
	maxScore: number;
	problemResults: ProblemScoreResult[];
	executedAt: Date;
}

/**
 * 指定した提出のテストケースを実行
 */
async function runSubmissionTestCases(
	submissionId: string,
	problemId: string,
	code: string,
	language: string
): Promise<ProblemScoreResult> {
	// 問題情報を取得
	const [problem] = await db
		.select()
		.from(problems)
		.where(eq(problems.id, problemId));

	if (!problem) {
		throw new Error(`Problem not found: ${problemId}`);
	}

	// テストケースを取得
	const problemTestCases = await db
		.select()
		.from(testCases)
		.where(eq(testCases.problemId, problemId))
		.orderBy(testCases.orderIndex);

	if (problemTestCases.length === 0) {
		return {
			problemId,
			title: problem.title,
			maxPoints: problem.points,
			earnedPoints: 0,
			passedCount: 0,
			totalCount: 0,
			testCaseResults: [],
		};
	}

	const testCaseResults: TestCaseResult[] = [];
	let passedCount = 0;

	// 各テストケースを実行
	for (const tc of problemTestCases) {
		// コードが空の場合はスキップ
		if (!code || code.trim() === "") {
			testCaseResults.push({
				testCaseId: tc.id,
				input: tc.input,
				expectedOutput: tc.expectedOutput,
				passed: false,
				status: "runtime_error",
				isSample: tc.isSample,
			});
			continue;
		}

		try {
			const result = await runTestCase(code, language, tc.input, tc.expectedOutput);

			testCaseResults.push({
				testCaseId: tc.id,
				input: tc.input,
				expectedOutput: tc.expectedOutput,
				actualOutput: result.actualOutput,
				passed: result.passed,
				status: result.result.status,
				time: result.result.time,
				memory: result.result.memory,
				isSample: tc.isSample,
			});

			if (result.passed) {
				passedCount++;
			}
		} catch (error) {
			console.error(`Error running test case ${tc.id}:`, error);
			testCaseResults.push({
				testCaseId: tc.id,
				input: tc.input,
				expectedOutput: tc.expectedOutput,
				passed: false,
				status: "runtime_error",
				isSample: tc.isSample,
			});
		}
	}

	// スコア計算（正解したテストケースの割合 × 配点）
	const earnedPoints =
		problemTestCases.length > 0
			? Math.floor((passedCount / problemTestCases.length) * problem.points)
			: 0;

	return {
		problemId,
		title: problem.title,
		maxPoints: problem.points,
		earnedPoints,
		passedCount,
		totalCount: problemTestCases.length,
		testCaseResults,
	};
}

/**
 * 候補者の全回答を自動採点
 */
export async function runAutoScore(candidateId: string): Promise<AutoScoreResult> {
	// 全問題の合計配点を取得
	const maxScore = await getTotalMaxScore();

	// 候補者の全提出を取得
	const candidateSubmissions = await db
		.select()
		.from(submissions)
		.where(eq(submissions.candidateId, candidateId));

	if (candidateSubmissions.length === 0) {
		return {
			candidateId,
			totalScore: 0,
			maxScore,
			problemResults: [],
			executedAt: new Date(),
		};
	}

	const problemResults: ProblemScoreResult[] = [];
	let totalScore = 0;

	// 各提出を採点
	for (const submission of candidateSubmissions) {
		try {
			const result = await runSubmissionTestCases(
				submission.id,
				submission.problemId,
				submission.code,
				submission.language
			);

			problemResults.push(result);
			totalScore += result.earnedPoints;

			// 提出のauto_scoreを更新
			await db
				.update(submissions)
				.set({ autoScore: result.earnedPoints })
				.where(eq(submissions.id, submission.id));
		} catch (error) {
			console.error(`Error scoring submission ${submission.id}:`, error);
			problemResults.push({
				problemId: submission.problemId,
				title: submission.problemId,
				maxPoints: 0,
				earnedPoints: 0,
				passedCount: 0,
				totalCount: 0,
				testCaseResults: [],
			});
		}
	}

	return {
		candidateId,
		totalScore,
		maxScore,
		problemResults,
		executedAt: new Date(),
	};
}

/**
 * 単一の提出を採点（個別実行用）
 */
export async function scoreSubmission(submissionId: string): Promise<ProblemScoreResult | null> {
	const [submission] = await db
		.select()
		.from(submissions)
		.where(eq(submissions.id, submissionId));

	if (!submission) {
		return null;
	}

	const result = await runSubmissionTestCases(
		submission.id,
		submission.problemId,
		submission.code,
		submission.language
	);

	// auto_scoreを更新
	await db
		.update(submissions)
		.set({ autoScore: result.earnedPoints })
		.where(eq(submissions.id, submission.id));

	return result;
}
