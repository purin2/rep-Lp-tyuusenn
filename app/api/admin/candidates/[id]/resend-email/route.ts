import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { sendInvitationEmail } from "@/lib/services/email-service";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> }
) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	try {
		const { id } = await params;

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

		// テストURLを生成
		const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
		const testUrl = `${baseUrl}/test/${candidate.token}`;

		// メール送信
		const result = await sendInvitationEmail({
			candidateName: candidate.name,
			candidateEmail: candidate.email,
			testUrl,
		});

		// メール送信状況を更新
		await db
			.update(candidates)
			.set({
				emailStatus: result.success ? "sent" : "failed",
				emailSentAt: result.success ? new Date() : candidate.emailSentAt,
			})
			.where(eq(candidates.id, id));

		if (!result.success) {
			return NextResponse.json(
				{ success: false, message: result.error || "メール送信に失敗しました" },
				{ status: 500 }
			);
		}

		return NextResponse.json({
			success: true,
			messageId: result.messageId,
		});
	} catch (error) {
		console.error("Failed to resend email:", error);
		return NextResponse.json(
			{ message: "メール送信に失敗しました" },
			{ status: 500 }
		);
	}
}
