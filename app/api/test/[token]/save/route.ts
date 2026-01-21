import { NextResponse } from "next/server";
import { validateToken } from "@/lib/services/token-service";
import { saveDraft, type DraftSubmission } from "@/lib/services/submission-service";
import { z } from "zod";

const saveRequestSchema = z.object({
	submissions: z.array(
		z.object({
			problemId: z.string(),
			code: z.string(),
			language: z.string(),
		})
	),
});

export async function POST(
	request: Request,
	{ params }: { params: Promise<{ token: string }> }
) {
	const { token } = await params;

	// トークンを検証して候補者IDを取得
	const validation = await validateToken(token);

	if (!validation.success) {
		const error = validation.error;
		const statusMap = {
			INVALID_TOKEN: 404,
			EXPIRED_TOKEN: 410,
			ALREADY_SUBMITTED: 409,
			NOT_STARTED: 403,
		};
		const messageMap = {
			INVALID_TOKEN: "このURLは無効です。",
			EXPIRED_TOKEN: "このURLは有効期限切れです。",
			ALREADY_SUBMITTED: "テストは既に提出済みです。保存できません。",
			NOT_STARTED: "テストがまだ開始されていません。",
		};

		return NextResponse.json(
			{ error: error.type, message: messageMap[error.type] },
			{ status: statusMap[error.type] }
		);
	}

	// リクエストボディをパース
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "INVALID_REQUEST", message: "リクエストボディが不正です。" },
			{ status: 400 }
		);
	}

	const parseResult = saveRequestSchema.safeParse(body);
	if (!parseResult.success) {
		return NextResponse.json(
			{ error: "INVALID_REQUEST", message: "リクエストの形式が不正です。" },
			{ status: 400 }
		);
	}

	const { submissions } = parseResult.data;

	// ドラフトを保存
	const result = await saveDraft(
		validation.data.id,
		submissions as DraftSubmission[]
	);

	if (!result.success) {
		const error = result.error;
		const statusMap = {
			CANDIDATE_NOT_FOUND: 404,
			ALREADY_SUBMITTED: 409,
			TIME_EXPIRED: 410,
			NOT_STARTED: 400,
		};
		const messageMap = {
			CANDIDATE_NOT_FOUND: "候補者が見つかりません。",
			ALREADY_SUBMITTED: "テストは既に提出済みです。",
			TIME_EXPIRED: "制限時間が終了しました。",
			NOT_STARTED: "テストがまだ開始されていません。",
		};

		return NextResponse.json(
			{ error: error.type, message: messageMap[error.type] },
			{ status: statusMap[error.type] }
		);
	}

	return NextResponse.json({
		success: true,
		savedAt: new Date().toISOString(),
	});
}
