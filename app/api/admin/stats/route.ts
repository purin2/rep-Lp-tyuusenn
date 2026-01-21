import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq, count, avg, desc } from "drizzle-orm";

// GET /api/admin/stats - ダッシュボード統計
export async function GET() {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	// 総候補者数
	const [totalResult] = await db
		.select({ count: count() })
		.from(candidates);
	const totalCandidates = totalResult?.count ?? 0;

	// ステータス別カウント
	const statusCounts = await db
		.select({
			status: candidates.status,
			count: count(),
		})
		.from(candidates)
		.groupBy(candidates.status);

	const statusMap = statusCounts.reduce(
		(acc, { status, count }) => {
			acc[status] = count;
			return acc;
		},
		{} as Record<string, number>
	);

	const invited = statusMap["invited"] ?? 0;
	const inProgress = statusMap["in_progress"] ?? 0;
	const submitted = statusMap["submitted"] ?? 0;

	// 平均点（提出済みのみ）
	const [avgResult] = await db
		.select({ average: avg(candidates.score) })
		.from(candidates)
		.where(eq(candidates.status, "submitted"));
	const averageScore = avgResult?.average
		? Math.round(parseFloat(avgResult.average.toString()))
		: null;

	// 最近のアクティビティ（直近10件）
	const recentCandidates = await db.query.candidates.findMany({
		orderBy: [desc(candidates.createdAt)],
		limit: 10,
	});

	const recentActivity = recentCandidates.map((c) => {
		let activityType: "created" | "started" | "submitted" = "created";
		let activityAt = c.createdAt;

		if (c.submittedAt) {
			activityType = "submitted";
			activityAt = c.submittedAt;
		} else if (c.startedAt) {
			activityType = "started";
			activityAt = c.startedAt;
		}

		return {
			candidateId: c.id,
			candidateName: c.name,
			activityType,
			activityAt,
		};
	});

	return NextResponse.json({
		totalCandidates,
		invited,
		inProgress,
		submitted,
		averageScore,
		recentActivity,
	});
}
