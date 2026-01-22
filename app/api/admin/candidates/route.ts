import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { createCandidate, processExpiredCandidates } from "@/lib/services/token-service";
import { sendInvitationEmail } from "@/lib/services/email-service";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { desc, asc, ilike, eq, or } from "drizzle-orm";
import { z } from "zod";

const createCandidateSchema = z.object({
	name: z.string().min(1, "名前は必須です"),
	email: z.string().email("有効なメールアドレスを入力してください"),
	expiryDays: z.number().min(1).max(365).optional(),
	sendEmail: z.boolean().optional(),
});

// GET /api/admin/candidates - 候補者一覧取得
export async function GET(request: Request) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	// 時間切れ候補者の自動提出処理
	try {
		await processExpiredCandidates();
	} catch (error) {
		console.error("Failed to process expired candidates:", error);
	}

	const { searchParams } = new URL(request.url);
	const search = searchParams.get("search") || "";
	const status = searchParams.get("status");
	const sortBy = searchParams.get("sortBy") || "createdAt";
	const sortOrder = searchParams.get("sortOrder") || "desc";
	const page = parseInt(searchParams.get("page") || "1");
	const limit = parseInt(searchParams.get("limit") || "20");

	// クエリビルダー
	let query = db.select().from(candidates).$dynamic();

	// 検索条件
	const conditions = [];
	if (search) {
		conditions.push(
			or(
				ilike(candidates.name, `%${search}%`),
				ilike(candidates.email, `%${search}%`)
			)
		);
	}
	if (status && ["invited", "in_progress", "submitted"].includes(status)) {
		conditions.push(eq(candidates.status, status as "invited" | "in_progress" | "submitted"));
	}

	if (conditions.length > 0) {
		query = query.where(conditions.length === 1 ? conditions[0] : or(...conditions));
	}

	// ソート
	const sortColumn =
		sortBy === "score"
			? candidates.score
			: sortBy === "name"
			? candidates.name
			: sortBy === "status"
			? candidates.status
			: candidates.createdAt;

	query = query.orderBy(sortOrder === "asc" ? asc(sortColumn) : desc(sortColumn));

	// ページネーション
	query = query.limit(limit).offset((page - 1) * limit);

	const results = await query;

	// 総数を取得
	const totalResult = await db
		.select({ count: candidates.id })
		.from(candidates);
	const total = totalResult.length;

	return NextResponse.json({
		candidates: results.map((c) => ({
			id: c.id,
			name: c.name,
			email: c.email,
			status: c.status,
			score: c.score,
			autoSubmitted: c.autoSubmitted,
			startedAt: c.startedAt,
			submittedAt: c.submittedAt,
			createdAt: c.createdAt,
			emailStatus: c.emailStatus,
			emailSentAt: c.emailSentAt,
		})),
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
}

// POST /api/admin/candidates - 候補者作成
export async function POST(request: Request) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "INVALID_REQUEST", message: "リクエストボディが不正です。" },
			{ status: 400 }
		);
	}

	const parseResult = createCandidateSchema.safeParse(body);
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

	const { name, email, expiryDays, sendEmail: shouldSendEmail } = parseResult.data;

	const candidate = await createCandidate(name, email, expiryDays);

	// テストURLを生成
	const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
	const testUrl = `${baseUrl}/test/${candidate.token}`;

	// メール送信（オプション）
	let emailResult: { sent: boolean; error?: string } = { sent: false };
	if (shouldSendEmail) {
		const result = await sendInvitationEmail({
			candidateName: name,
			candidateEmail: email,
			testUrl,
		});
		emailResult = {
			sent: result.success,
			error: result.error,
		};

		// メール送信状況を更新
		await db
			.update(candidates)
			.set({
				emailStatus: result.success ? "sent" : "failed",
				emailSentAt: result.success ? new Date() : null,
			})
			.where(eq(candidates.id, candidate.id));
	}

	return NextResponse.json({
		candidate: {
			id: candidate.id,
			name: candidate.name,
			email: candidate.email,
			status: candidate.status,
			createdAt: candidate.createdAt,
			tokenExpiresAt: candidate.tokenExpiresAt,
		},
		testUrl,
		email: emailResult,
	});
}
