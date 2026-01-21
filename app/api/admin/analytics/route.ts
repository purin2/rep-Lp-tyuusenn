import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { candidates, problems, submissions } from "@/db/schema";
import { eq, desc, asc } from "drizzle-orm";

// GET /api/admin/analytics - 分析データ取得
export async function GET() {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	// 提出済み候補者を取得
	const submittedCandidates = await db.query.candidates.findMany({
		where: eq(candidates.status, "submitted"),
		orderBy: [desc(candidates.score)],
	});

	// 全候補者数
	const allCandidates = await db.query.candidates.findMany();
	const totalCandidates = allCandidates.length;
	const submittedCount = submittedCandidates.length;

	// スコアの配列
	const scores = submittedCandidates
		.map((c) => c.score)
		.filter((s): s is number => s !== null);

	// 統計計算
	const averageScore = scores.length > 0
		? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
		: 0;

	const medianScore = calculateMedian(scores);
	const standardDeviation = calculateStandardDeviation(scores, averageScore);

	// スコア分布（0-100, 101-200, ... 形式）
	const scoreDistribution = calculateScoreDistribution(scores);

	// 問題一覧を取得
	const problemList = await db.query.problems.findMany({
		where: eq(problems.isActive, true),
		orderBy: [asc(problems.orderIndex)],
	});

	// 全提出データを取得
	const allSubmissions = await db.query.submissions.findMany();

	// 問題別統計を計算
	const problemStats = problemList.map((problem) => {
		const problemSubmissions = allSubmissions.filter(
			(s) => s.problemId === problem.id && s.score !== null
		);
		const problemScores = problemSubmissions
			.map((s) => s.score)
			.filter((s): s is number => s !== null);

		const avgScore = problemScores.length > 0
			? Math.round(problemScores.reduce((a, b) => a + b, 0) / problemScores.length)
			: 0;

		return {
			problemId: problem.id,
			title: problem.title,
			avgScore,
			maxScore: problem.points,
		};
	});

	// 候補者別スコア詳細
	const candidateScores = submittedCandidates.slice(0, 20).map((candidate) => {
		const candidateSubmissions = allSubmissions.filter(
			(s) => s.candidateId === candidate.id
		);

		const scoresByProblem: Record<string, number> = {};
		for (const submission of candidateSubmissions) {
			if (submission.score !== null) {
				scoresByProblem[submission.problemId] = submission.score;
			}
		}

		return {
			id: candidate.id,
			name: candidate.name,
			totalScore: candidate.score ?? 0,
			scores: scoresByProblem,
		};
	});

	return NextResponse.json({
		totalCandidates,
		submittedCount,
		averageScore,
		medianScore,
		standardDeviation,
		scoreDistribution,
		problemStats,
		candidateScores,
	});
}

// 中央値を計算
function calculateMedian(scores: number[]): number {
	if (scores.length === 0) return 0;

	const sorted = [...scores].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);

	if (sorted.length % 2 === 0) {
		return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
	}
	return sorted[mid];
}

// 標準偏差を計算
function calculateStandardDeviation(scores: number[], mean: number): number {
	if (scores.length === 0) return 0;

	const squaredDiffs = scores.map((score) => Math.pow(score - mean, 2));
	const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / scores.length;
	return Math.round(Math.sqrt(avgSquaredDiff));
}

// スコア分布を計算（100点刻み）
function calculateScoreDistribution(scores: number[]): { range: string; count: number }[] {
	const ranges = [
		{ range: "0-100", min: 0, max: 100 },
		{ range: "101-200", min: 101, max: 200 },
		{ range: "201-300", min: 201, max: 300 },
		{ range: "301-400", min: 301, max: 400 },
		{ range: "401-500", min: 401, max: 500 },
		{ range: "501-600", min: 501, max: 600 },
		{ range: "601-700", min: 601, max: 700 },
		{ range: "701-800", min: 701, max: 800 },
		{ range: "801-900", min: 801, max: 900 },
		{ range: "901-1000", min: 901, max: 1000 },
		{ range: "1001+", min: 1001, max: Infinity },
	];

	return ranges.map(({ range, min, max }) => ({
		range,
		count: scores.filter((s) => s >= min && s <= max).length,
	}));
}
