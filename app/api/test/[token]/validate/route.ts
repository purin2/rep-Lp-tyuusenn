import { NextResponse } from "next/server";
import { validateToken, getTestSession } from "@/lib/services/token-service";

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ token: string }> }
) {
	const { token } = await params;

	// トークンを検証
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
			INVALID_TOKEN: "このURLは無効です。管理者にお問い合わせください。",
			EXPIRED_TOKEN: "このURLは有効期限切れです。管理者にお問い合わせください。",
			ALREADY_SUBMITTED: "テストは既に提出済みです。",
			NOT_STARTED: "テストがまだ開始されていません。",
		};

		return NextResponse.json(
			{ error: error.type, message: messageMap[error.type] },
			{ status: statusMap[error.type] }
		);
	}

	const candidate = validation.data;

	// テスト進行中の場合はセッション情報も返す
	if (candidate.status === "in_progress" && candidate.startedAt) {
		const sessionResult = await getTestSession(token);
		if (sessionResult.success) {
			return NextResponse.json({
				status: candidate.status,
				candidateName: candidate.name,
				session: sessionResult.data,
			});
		}
	}

	return NextResponse.json({
		status: candidate.status,
		candidateName: candidate.name,
	});
}
