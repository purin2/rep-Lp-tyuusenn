import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { problems, testCases } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { z } from "zod";

const updateProblemSchema = z.object({
	title: z.string().min(1).optional(),
	description: z.string().min(1).optional(),
	constraints: z.string().optional(),
	inputFormat: z.string().optional(),
	outputFormat: z.string().optional(),
	examples: z
		.array(
			z.object({
				input: z.string(),
				output: z.string(),
				explanation: z.string().optional(),
			})
		)
		.optional(),
	points: z.number().min(0).optional(),
	orderIndex: z.number().min(0).optional(),
	isActive: z.boolean().optional(),
});

// GET /api/admin/problems/[id] - 問題詳細取得
export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const { id } = await params;

	const problem = await db.query.problems.findFirst({
		where: eq(problems.id, id),
	});

	if (!problem) {
		return NextResponse.json(
			{ error: "NOT_FOUND", message: "問題が見つかりません。" },
			{ status: 404 }
		);
	}

	// テストケースを取得
	const problemTestCases = await db.query.testCases.findMany({
		where: eq(testCases.problemId, id),
		orderBy: [asc(testCases.orderIndex)],
	});

	return NextResponse.json({
		problem: {
			id: problem.id,
			title: problem.title,
			description: problem.description,
			constraints: problem.constraints,
			inputFormat: problem.inputFormat,
			outputFormat: problem.outputFormat,
			examples: problem.examples,
			points: problem.points,
			orderIndex: problem.orderIndex,
			isActive: problem.isActive,
		},
		testCases: problemTestCases.map((tc) => ({
			id: tc.id,
			input: tc.input,
			expectedOutput: tc.expectedOutput,
			isSample: tc.isSample,
			orderIndex: tc.orderIndex,
		})),
	});
}

// PUT /api/admin/problems/[id] - 問題更新
export async function PUT(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const { id } = await params;

	// 問題を確認
	const existing = await db.query.problems.findFirst({
		where: eq(problems.id, id),
	});

	if (!existing) {
		return NextResponse.json(
			{ error: "NOT_FOUND", message: "問題が見つかりません。" },
			{ status: 404 }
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

	const parseResult = updateProblemSchema.safeParse(body);
	if (!parseResult.success) {
		return NextResponse.json(
			{
				error: "VALIDATION_ERROR",
				message: "入力内容が不正です。",
				details: parseResult.error.issues,
			},
			{ status: 400 }
		);
	}

	const data = parseResult.data;

	// 更新
	const [updated] = await db
		.update(problems)
		.set({
			...(data.title !== undefined && { title: data.title }),
			...(data.description !== undefined && { description: data.description }),
			...(data.constraints !== undefined && { constraints: data.constraints }),
			...(data.inputFormat !== undefined && { inputFormat: data.inputFormat }),
			...(data.outputFormat !== undefined && { outputFormat: data.outputFormat }),
			...(data.examples !== undefined && { examples: data.examples }),
			...(data.points !== undefined && { points: data.points }),
			...(data.orderIndex !== undefined && { orderIndex: data.orderIndex }),
			...(data.isActive !== undefined && { isActive: data.isActive }),
		})
		.where(eq(problems.id, id))
		.returning();

	return NextResponse.json({ problem: updated });
}

// DELETE /api/admin/problems/[id] - 問題削除
export async function DELETE(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const { id } = await params;

	// 問題を確認
	const existing = await db.query.problems.findFirst({
		where: eq(problems.id, id),
	});

	if (!existing) {
		return NextResponse.json(
			{ error: "NOT_FOUND", message: "問題が見つかりません。" },
			{ status: 404 }
		);
	}

	// 削除（cascade削除でテストケースも削除される）
	await db.delete(problems).where(eq(problems.id, id));

	return NextResponse.json({ success: true });
}
