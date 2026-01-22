import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const profileUpdateSchema = z.object({
	career: z.string().optional(),
	notes: z.string().optional(),
	sourceUrl: z.string().url().optional().or(z.literal("")),
});

export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> }
) {
	// 認証チェック
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	try {
		const { id } = await params;
		const body = await request.json();

		// バリデーション
		const parsed = profileUpdateSchema.safeParse(body);
		if (!parsed.success) {
			return NextResponse.json(
				{ message: "入力内容に誤りがあります", errors: parsed.error.issues },
				{ status: 400 }
			);
		}

		// 候補者を取得
		const [candidate] = await db
			.select()
			.from(candidates)
			.where(eq(candidates.id, id))
			.limit(1);

		if (!candidate) {
			return NextResponse.json(
				{ message: "候補者が見つかりません" },
				{ status: 404 }
			);
		}

		// プロフィールを更新
		const { career, notes, sourceUrl } = parsed.data;

		const [updated] = await db
			.update(candidates)
			.set({
				career: career !== undefined ? career : candidate.career,
				notes: notes !== undefined ? notes : candidate.notes,
				sourceUrl: sourceUrl !== undefined ? (sourceUrl || null) : candidate.sourceUrl,
			})
			.where(eq(candidates.id, id))
			.returning();

		return NextResponse.json(updated);
	} catch (error) {
		console.error("Failed to update profile:", error);
		return NextResponse.json(
			{ message: "プロフィールの更新に失敗しました" },
			{ status: 500 }
		);
	}
}
