import { NextResponse } from "next/server";
import { getTestSession } from "@/lib/services/token-service";

interface RouteParams {
	params: Promise<{ token: string }>;
}

// GET /api/test/[token]/session - テストセッション情報を取得
export async function GET(_request: Request, { params }: RouteParams) {
	const { token } = await params;

	const result = await getTestSession(token);

	if (!result.success) {
		const errorMessages: Record<string, { status: number; message: string }> = {
			INVALID_TOKEN: { status: 401, message: "無効なトークンです" },
			EXPIRED_TOKEN: { status: 401, message: "トークンの有効期限が切れています" },
			ALREADY_SUBMITTED: { status: 400, message: "既に提出済みです" },
			NOT_STARTED: { status: 400, message: "テストが開始されていません" },
		};

		const errorInfo = errorMessages[result.error.type] ?? {
			status: 400,
			message: "エラーが発生しました",
		};

		return NextResponse.json(
			{ error: result.error.type, message: errorInfo.message },
			{ status: errorInfo.status }
		);
	}

	// キャッシュ無効化ヘッダーを設定
	return NextResponse.json(result.data, {
		headers: {
			"Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
			"Pragma": "no-cache",
			"Expires": "0",
		},
	});
}
