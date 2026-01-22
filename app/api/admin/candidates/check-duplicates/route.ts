import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { z } from "zod";

const requestSchema = z.object({
	emails: z.array(z.string().email()).max(500),
});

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

	const parseResult = requestSchema.safeParse(body);
	if (!parseResult.success) {
		return NextResponse.json(
			{
				error: "VALIDATION_ERROR",
				message: "入力内容が不正です。",
			},
			{ status: 400 }
		);
	}

	const { emails } = parseResult.data;

	if (emails.length === 0) {
		return NextResponse.json({ duplicates: {} });
	}

	// 既存候補者を一括検索
	const existingCandidates = await db
		.select({
			email: candidates.email,
			name: candidates.name,
		})
		.from(candidates)
		.where(inArray(candidates.email, emails));

	// 重複マップを作成
	const duplicates: Record<string, string> = {};
	for (const candidate of existingCandidates) {
		duplicates[candidate.email.toLowerCase()] = candidate.name;
	}

	return NextResponse.json({ duplicates });
}
