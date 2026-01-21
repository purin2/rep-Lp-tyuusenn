import { NextResponse } from "next/server";
import { validateToken } from "@/lib/services/token-service";
import { db } from "@/db";
import { activityLogs } from "@/db/schema";
import { z } from "zod";

const activityRequestSchema = z.object({
	eventType: z.enum([
		"tab_blur",
		"tab_focus",
		"window_blur",
		"window_focus",
		"copy",
		"paste",
		"cut",
		"visibility_hidden",
		"visibility_visible",
	]),
	eventData: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(
	request: Request,
	{ params }: { params: Promise<{ token: string }> }
) {
	const { token } = await params;

	// トークンを検証して候補者IDを取得
	const validation = await validateToken(token);

	if (!validation.success) {
		// エラーでもログはベストエフォートで処理
		// クライアントには成功を返す（ユーザー体験を阻害しない）
		return NextResponse.json({ success: true });
	}

	// 提出済みの場合はログしない
	if (validation.data.status === "submitted") {
		return NextResponse.json({ success: true });
	}

	// リクエストボディをパース
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ success: true });
	}

	const parseResult = activityRequestSchema.safeParse(body);
	if (!parseResult.success) {
		return NextResponse.json({ success: true });
	}

	const { eventType, eventData } = parseResult.data;

	// ログを記録
	try {
		await db.insert(activityLogs).values({
			candidateId: validation.data.id,
			eventType,
			eventData: eventData as Record<string, unknown>,
		});
	} catch {
		// エラーが発生してもクライアントには成功を返す
	}

	return NextResponse.json({ success: true });
}
