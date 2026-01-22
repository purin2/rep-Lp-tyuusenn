import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const querySchema = z.object({
	email: z.string().email("有効なメールアドレスを入力してください"),
});

// GET /api/admin/candidates/check-duplicate - メールアドレス重複チェック
export async function GET(request: Request) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const { searchParams } = new URL(request.url);
	const email = searchParams.get("email");

	const parseResult = querySchema.safeParse({ email });
	if (!parseResult.success) {
		return NextResponse.json(
			{
				error: "VALIDATION_ERROR",
				message: "有効なメールアドレスを入力してください",
			},
			{ status: 400 }
		);
	}

	const existingCandidate = await db.query.candidates.findFirst({
		where: eq(candidates.email, parseResult.data.email),
		columns: {
			id: true,
			name: true,
			email: true,
		},
	});

	if (existingCandidate) {
		return NextResponse.json({
			duplicate: true,
			existingName: existingCandidate.name,
		});
	}

	return NextResponse.json({
		duplicate: false,
	});
}
