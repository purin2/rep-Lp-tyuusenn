import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const basicInfoSchema = z.object({
	name: z.string().min(1, "名前を入力してください"),
	age: z.number().int().min(18).max(100).nullable().optional(),
	gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).nullable().optional(),
	phone: z.string().nullable().optional(),
});

export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ token: string }> }
) {
	try {
		const { token } = await params;
		const body = await request.json();

		// バリデーション
		const parsed = basicInfoSchema.safeParse(body);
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
			.where(eq(candidates.token, token))
			.limit(1);

		if (!candidate) {
			return NextResponse.json(
				{ message: "候補者が見つかりません" },
				{ status: 404 }
			);
		}

		// トークン有効期限チェック
		if (new Date() > candidate.tokenExpiresAt) {
			return NextResponse.json(
				{ message: "リンクの有効期限が切れています" },
				{ status: 400 }
			);
		}

		// テスト開始後は基本情報を変更不可
		if (candidate.startedAt) {
			return NextResponse.json(
				{ message: "テスト開始後は基本情報を変更できません" },
				{ status: 400 }
			);
		}

		// 基本情報を更新
		const { name, age, gender, phone } = parsed.data;

		await db
			.update(candidates)
			.set({
				name,
				age: age ?? null,
				gender: gender ?? null,
				phone: phone ?? null,
				basicInfoSubmittedAt: new Date(),
			})
			.where(eq(candidates.id, candidate.id));

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error("Failed to save basic info:", error);
		return NextResponse.json(
			{ message: "基本情報の保存に失敗しました" },
			{ status: 500 }
		);
	}
}
