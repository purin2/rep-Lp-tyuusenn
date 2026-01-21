import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// 開発用モックユーザーID
const DEV_USER_ID = "dev-user-001";

function isDevMode(): boolean {
	return process.env.SKIP_AUTH === "true";
}

/**
 * 管理者認証を検証するヘルパー関数
 * APIルートで使用
 */
export async function requireAdminAuth(): Promise<
	| { authorized: true; userId: string }
	| { authorized: false; response: NextResponse }
> {
	// 開発モード: 認証スキップ
	if (isDevMode()) {
		return { authorized: true, userId: DEV_USER_ID };
	}

	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return {
			authorized: false,
			response: NextResponse.json(
				{ error: "UNAUTHORIZED", message: "認証が必要です。" },
				{ status: 401 }
			),
		};
	}

	return { authorized: true, userId: user.id };
}
