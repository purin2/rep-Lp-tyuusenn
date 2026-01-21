import { NextResponse } from "next/server";
import { startTest, getTestDurationSeconds } from "@/lib/services/token-service";
import { db } from "@/db";
import { problems } from "@/db/schema";
import { asc } from "drizzle-orm";

export async function POST(
	request: Request,
	{ params }: { params: Promise<{ token: string }> }
) {
	const { token } = await params;

	// テストを開始
	const result = await startTest(token);

	if (!result.success) {
		const error = result.error;
		const statusMap = {
			INVALID_TOKEN: 404,
			EXPIRED_TOKEN: 410,
			ALREADY_SUBMITTED: 409,
			NOT_STARTED: 400,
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

	// アクティブな問題一覧を取得
	const problemList = await db.query.problems.findMany({
		where: (problems, { eq }) => eq(problems.isActive, true),
		orderBy: [asc(problems.orderIndex)],
	});

	// セッション情報を返す
	return NextResponse.json({
		session: result.data,
		problems: problemList.map((p) => ({
			id: p.id,
			title: p.title,
			description: p.description,
			constraints: p.constraints,
			inputFormat: p.inputFormat,
			outputFormat: p.outputFormat,
			examples: p.examples,
			points: p.points,
		})),
		testDurationSeconds: getTestDurationSeconds(),
		serverTime: new Date().toISOString(),
	});
}
