import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { createCandidate } from "@/lib/services/token-service";
import { sendInvitationEmail } from "@/lib/services/email-service";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const candidateSchema = z.object({
	name: z.string().min(1),
	email: z.string().email(),
	age: z.number().min(0).max(150).optional(),
	gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).optional(),
	phone: z.string().optional(),
	career: z.string().optional(),
	notes: z.string().optional(),
	sourceUrl: z.string().url().optional().or(z.literal("")),
});

const importSchema = z.object({
	candidates: z.array(candidateSchema),
	sendEmail: z.boolean().optional(),
});

const BATCH_SIZE = 100;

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

	const parseResult = importSchema.safeParse(body);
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

	const { candidates: candidateData, sendEmail: shouldSendEmail } = parseResult.data;

	const results = {
		success: 0,
		failed: 0,
		errors: [] as Array<{ row: number; error: string }>,
	};

	// バッチ処理
	for (let i = 0; i < candidateData.length; i += BATCH_SIZE) {
		const batch = candidateData.slice(i, i + BATCH_SIZE);

		for (let j = 0; j < batch.length; j++) {
			const data = batch[j];
			const rowNumber = i + j + 2; // 1-indexed + header row

			try {
				// 重複チェック
				const [existing] = await db
					.select({ id: candidates.id })
					.from(candidates)
					.where(eq(candidates.email, data.email))
					.limit(1);

				if (existing) {
					results.failed++;
					results.errors.push({
						row: rowNumber,
						error: `メールアドレス "${data.email}" は既に登録されています`,
					});
					continue;
				}

				// 候補者作成
				const candidate = await createCandidate(data.name, data.email);

				// 追加情報を更新
				await db
					.update(candidates)
					.set({
						age: data.age ?? null,
						gender: data.gender ?? null,
						phone: data.phone || null,
						career: data.career || null,
						notes: data.notes || null,
						sourceUrl: data.sourceUrl || null,
					})
					.where(eq(candidates.id, candidate.id));

				// メール送信（オプション）
				if (shouldSendEmail) {
					const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
					const testUrl = `${baseUrl}/test/${candidate.token}`;

					const emailResult = await sendInvitationEmail({
						candidateName: data.name,
						candidateEmail: data.email,
						testUrl,
					});

					await db
						.update(candidates)
						.set({
							emailStatus: emailResult.success ? "sent" : "failed",
							emailSentAt: emailResult.success ? new Date() : null,
						})
						.where(eq(candidates.id, candidate.id));
				}

				results.success++;
			} catch (error) {
				results.failed++;
				results.errors.push({
					row: rowNumber,
					error: error instanceof Error ? error.message : "登録に失敗しました",
				});
			}
		}
	}

	return NextResponse.json(results);
}
