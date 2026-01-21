import { NextResponse } from "next/server";
import { validateToken } from "@/lib/services/token-service";
import { submitAll, autoSubmitOnTimeout } from "@/lib/services/submission-service";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq } from "drizzle-orm";

// テスト制限時間（100分 = 6000秒）
const TEST_DURATION_SECONDS = 100 * 60;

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
			ALREADY_SUBMITTED: "テストは既に提出済みです。",
			NOT_STARTED: "テストがまだ開始されていません。",
		};

		return NextResponse.json(
			{ error: error.type, message: messageMap[error.type] },
			{ status: statusMap[error.type] }
		);
	}

	const candidateId = validation.data.id;

	// 候補者の開始時刻を取得して時間超過チェック
	const [candidate] = await db
		.select()
		.from(candidates)
		.where(eq(candidates.id, candidateId));

	let isTimeExpired = false;
	if (candidate?.startedAt) {
		const elapsedSeconds = Math.floor(
			(Date.now() - candidate.startedAt.getTime()) / 1000
		);
		isTimeExpired = elapsedSeconds >= TEST_DURATION_SECONDS;
	}

	// 時間超過の場合は自動提出として処理（強制提出）
	// 時間内の場合は通常の提出として処理
	const result = isTimeExpired
		? await autoSubmitOnTimeout(candidateId)
		: await submitAll(candidateId);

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
		submittedAt: new Date().toISOString(),
		redirectUrl: `/test/${token}/complete`,
		isTimeExpired,
	});
}
