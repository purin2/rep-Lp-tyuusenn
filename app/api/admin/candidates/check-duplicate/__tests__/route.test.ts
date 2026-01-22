import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

// モックの設定
vi.mock("@/lib/admin-auth", () => ({
	requireAdminAuth: vi.fn(),
}));

vi.mock("@/db", () => ({
	db: {
		query: {
			candidates: {
				findFirst: vi.fn(),
			},
		},
	},
}));

import { GET } from "../route";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";

describe("GET /api/admin/candidates/check-duplicate", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("認証エラーの場合は401を返す", async () => {
		vi.mocked(requireAdminAuth).mockResolvedValue({
			authorized: false,
			response: NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }),
		});

		const request = new Request(
			"http://localhost/api/admin/candidates/check-duplicate?email=test@example.com"
		);
		const response = await GET(request);

		expect(response.status).toBe(401);
	});

	it("メールアドレスが無効な場合は400を返す", async () => {
		vi.mocked(requireAdminAuth).mockResolvedValue({
			authorized: true,
			userId: "test-user",
		});

		const request = new Request(
			"http://localhost/api/admin/candidates/check-duplicate?email=invalid-email"
		);
		const response = await GET(request);
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.error).toBe("VALIDATION_ERROR");
	});

	it("重複がある場合はduplicate: trueを返す", async () => {
		vi.mocked(requireAdminAuth).mockResolvedValue({
			authorized: true,
			userId: "test-user",
		});
		vi.mocked(db.query.candidates.findFirst).mockResolvedValue({
			id: "existing-id",
			name: "既存ユーザー",
			email: "test@example.com",
		} as unknown as Awaited<ReturnType<typeof db.query.candidates.findFirst>>);

		const request = new Request(
			"http://localhost/api/admin/candidates/check-duplicate?email=test@example.com"
		);
		const response = await GET(request);
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.duplicate).toBe(true);
		expect(data.existingName).toBe("既存ユーザー");
	});

	it("重複がない場合はduplicate: falseを返す", async () => {
		vi.mocked(requireAdminAuth).mockResolvedValue({
			authorized: true,
			userId: "test-user",
		});
		vi.mocked(db.query.candidates.findFirst).mockResolvedValue(undefined);

		const request = new Request(
			"http://localhost/api/admin/candidates/check-duplicate?email=new@example.com"
		);
		const response = await GET(request);
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.duplicate).toBe(false);
	});
});
