import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { problems } from "@/db/schema";
import { asc } from "drizzle-orm";
import { z } from "zod";

const createProblemSchema = z.object({
	id: z.string().min(1).max(10),
	title: z.string().min(1),
	description: z.string().min(1),
	constraints: z.string(),
	inputFormat: z.string(),
	outputFormat: z.string(),
	examples: z.array(
		z.object({
			input: z.string(),
			output: z.string(),
			explanation: z.string().optional(),
		})
	),
	points: z.number().min(0),
	orderIndex: z.number().min(0),
	isActive: z.boolean().optional(),
});

// GET /api/admin/problems - 問題一覧取得
export async function GET() {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	const allProblems = await db.query.problems.findMany({
		orderBy: [asc(problems.orderIndex)],
	});

	return NextResponse.json({
		problems: allProblems.map((p) => ({
			id: p.id,
			title: p.title,
			points: p.points,
			orderIndex: p.orderIndex,
			isActive: p.isActive,
		})),
	});
}

// POST /api/admin/problems - 問題作成
export async function POST(request: Request) {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json(
			{ error: "INVALID_REQUEST", message: "リクエストボディが不正です。" },
			{ status: 400 }
		);
	}

	const parseResult = createProblemSchema.safeParse(body);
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

	// 既存のIDをチェック
	const existing = await db.query.problems.findFirst({
		where: (problems, { eq }) => eq(problems.id, data.id),
	});

	if (existing) {
		return NextResponse.json(
			{ error: "DUPLICATE_ID", message: "この問題IDは既に使用されています。" },
			{ status: 409 }
		);
	}

	const [problem] = await db
		.insert(problems)
		.values({
			id: data.id,
			title: data.title,
			description: data.description,
			constraints: data.constraints,
			inputFormat: data.inputFormat,
			outputFormat: data.outputFormat,
			examples: data.examples,
			points: data.points,
			orderIndex: data.orderIndex,
			isActive: data.isActive ?? true,
		})
		.returning();

	return NextResponse.json({ problem });
}
