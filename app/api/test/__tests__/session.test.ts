import { describe, it, expect, vi, beforeEach } from "vitest";

// モックの設定
vi.mock("@/lib/services/token-service", () => ({
	getTestSession: vi.fn(),
}));

import { GET } from "../[token]/session/route";
import { getTestSession } from "@/lib/services/token-service";

describe("GET /api/test/[token]/session", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("無効なトークンの場合は401を返す", async () => {
		vi.mocked(getTestSession).mockResolvedValue({
			success: false,
			error: { type: "INVALID_TOKEN" },
		});

		const request = new Request("http://localhost/api/test/invalid-token/session");
		const response = await GET(request, {
			params: Promise.resolve({ token: "invalid-token" }),
		});
		const data = await response.json();

		expect(response.status).toBe(401);
		expect(data.error).toBe("INVALID_TOKEN");
	});

	it("期限切れトークンの場合は401を返す", async () => {
		vi.mocked(getTestSession).mockResolvedValue({
			success: false,
			error: { type: "EXPIRED_TOKEN" },
		});

		const request = new Request("http://localhost/api/test/expired-token/session");
		const response = await GET(request, {
			params: Promise.resolve({ token: "expired-token" }),
		});
		const data = await response.json();

		expect(response.status).toBe(401);
		expect(data.error).toBe("EXPIRED_TOKEN");
	});

	it("未開始の場合は400を返す", async () => {
		vi.mocked(getTestSession).mockResolvedValue({
			success: false,
			error: { type: "NOT_STARTED" },
		});

		const request = new Request("http://localhost/api/test/not-started/session");
		const response = await GET(request, {
			params: Promise.resolve({ token: "not-started" }),
		});
		const data = await response.json();

		expect(response.status).toBe(400);
		expect(data.error).toBe("NOT_STARTED");
	});

	it("正常な場合はセッション情報とキャッシュ無効化ヘッダーを返す", async () => {
		const mockSession = {
			candidateId: "candidate-123",
			candidateName: "テスト候補者",
			token: "valid-token",
			startedAt: new Date(),
			expiresAt: new Date(),
			remainingSeconds: 3000,
			status: "in_progress" as const,
		};

		vi.mocked(getTestSession).mockResolvedValue({
			success: true,
			data: mockSession,
		});

		const request = new Request("http://localhost/api/test/valid-token/session");
		const response = await GET(request, {
			params: Promise.resolve({ token: "valid-token" }),
		});
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data.remainingSeconds).toBe(3000);
		expect(data.candidateName).toBe("テスト候補者");

		// キャッシュ無効化ヘッダーの確認
		expect(response.headers.get("Cache-Control")).toBe(
			"no-store, no-cache, must-revalidate, proxy-revalidate"
		);
		expect(response.headers.get("Pragma")).toBe("no-cache");
	});
});
