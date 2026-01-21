import { eq, and, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { candidates, type Candidate } from "@/db/schema";

// ============================================
// Types
// ============================================

export type TokenError =
	| { type: "INVALID_TOKEN" }
	| { type: "EXPIRED_TOKEN" }
	| { type: "ALREADY_SUBMITTED" }
	| { type: "NOT_STARTED" };

export type Result<T, E> =
	| { success: true; data: T }
	| { success: false; error: E };

export interface TestSession {
	candidateId: string;
	candidateName: string;
	token: string;
	startedAt: Date | null;
	expiresAt: Date;
	remainingSeconds: number;
	status: "invited" | "in_progress" | "submitted";
}

// テスト制限時間（100分 = 6000秒）
const TEST_DURATION_SECONDS = 100 * 60;

// トークン有効期限のデフォルト（7日間）
const DEFAULT_TOKEN_EXPIRY_DAYS = 7;

// ============================================
// Token Service
// ============================================

/**
 * UUID v4形式のトークンを生成
 */
export function generateToken(): string {
	return crypto.randomUUID();
}

/**
 * トークンの有効性を検証し、候補者情報を返す
 */
export async function validateToken(
	token: string
): Promise<Result<Candidate, TokenError>> {
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.token, token),
	});

	if (!candidate) {
		return { success: false, error: { type: "INVALID_TOKEN" } };
	}

	// 有効期限チェック
	if (new Date() > candidate.tokenExpiresAt) {
		return { success: false, error: { type: "EXPIRED_TOKEN" } };
	}

	// 提出済みチェック
	if (candidate.status === "submitted") {
		return { success: false, error: { type: "ALREADY_SUBMITTED" } };
	}

	return { success: true, data: candidate };
}

/**
 * テストを開始し、セッション情報を返す
 */
export async function startTest(
	token: string
): Promise<Result<TestSession, TokenError>> {
	const validation = await validateToken(token);

	if (!validation.success) {
		return validation;
	}

	const candidate = validation.data;

	// 既に開始済みの場合は現在のセッションを返す
	if (candidate.status === "in_progress" && candidate.startedAt) {
		return {
			success: true,
			data: createTestSession(candidate),
		};
	}

	// テスト開始処理
	const now = new Date();
	const [updated] = await db
		.update(candidates)
		.set({
			status: "in_progress",
			startedAt: now,
		})
		.where(eq(candidates.id, candidate.id))
		.returning();

	return {
		success: true,
		data: createTestSession(updated),
	};
}

/**
 * 現在のテストセッション情報を取得
 */
export async function getTestSession(
	token: string
): Promise<Result<TestSession, TokenError>> {
	const validation = await validateToken(token);

	if (!validation.success) {
		return validation;
	}

	const candidate = validation.data;

	// テスト未開始の場合
	if (candidate.status === "invited" || !candidate.startedAt) {
		return { success: false, error: { type: "NOT_STARTED" } };
	}

	return {
		success: true,
		data: createTestSession(candidate),
	};
}

/**
 * 候補者を新規作成し、トークンを発行
 */
export async function createCandidate(
	name: string,
	email: string,
	expiryDays: number = DEFAULT_TOKEN_EXPIRY_DAYS
): Promise<Candidate> {
	const token = generateToken();
	const tokenExpiresAt = new Date();
	tokenExpiresAt.setDate(tokenExpiresAt.getDate() + expiryDays);

	const [candidate] = await db
		.insert(candidates)
		.values({
			name,
			email,
			token,
			tokenExpiresAt,
		})
		.returning();

	return candidate;
}

/**
 * 候補者情報からTestSessionオブジェクトを生成
 */
function createTestSession(candidate: Candidate): TestSession {
	const now = new Date();
	let remainingSeconds = 0;

	if (candidate.startedAt) {
		const elapsedSeconds = Math.floor(
			(now.getTime() - candidate.startedAt.getTime()) / 1000
		);
		remainingSeconds = Math.max(0, TEST_DURATION_SECONDS - elapsedSeconds);
	}

	return {
		candidateId: candidate.id,
		candidateName: candidate.name,
		token: candidate.token,
		startedAt: candidate.startedAt,
		expiresAt: candidate.tokenExpiresAt,
		remainingSeconds,
		status: candidate.status,
	};
}

/**
 * テスト制限時間（秒）を取得
 */
export function getTestDurationSeconds(): number {
	return TEST_DURATION_SECONDS;
}

// ============================================
// 時間切れ自動提出処理
// ============================================

/**
 * 候補者が時間切れかどうかを判定
 */
export function isExpired(candidate: Candidate): boolean {
	// 未開始または既に提出済みの場合は時間切れではない
	if (candidate.status !== "in_progress" || !candidate.startedAt) {
		return false;
	}

	const now = new Date();
	const expirationTime = new Date(
		candidate.startedAt.getTime() + TEST_DURATION_SECONDS * 1000
	);

	return now > expirationTime;
}

/**
 * 特定の候補者が時間切れの場合、自動提出処理を実行
 * @returns 自動提出されたかどうか
 */
export async function processExpiredCandidate(
	candidateId: string
): Promise<boolean> {
	const candidate = await db.query.candidates.findFirst({
		where: eq(candidates.id, candidateId),
	});

	if (!candidate || !isExpired(candidate)) {
		return false;
	}

	// submittedAt を startedAt + 100分 に設定
	const submittedAt = new Date(
		candidate.startedAt!.getTime() + TEST_DURATION_SECONDS * 1000
	);

	await db
		.update(candidates)
		.set({
			status: "submitted",
			submittedAt,
			autoSubmitted: true,
		})
		.where(eq(candidates.id, candidateId));

	return true;
}

/**
 * 時間切れの候補者を一括で自動提出状態に変更
 * @returns 自動提出された候補者のID配列
 */
export async function processExpiredCandidates(): Promise<string[]> {
	const now = new Date();
	const cutoffTime = new Date(now.getTime() - TEST_DURATION_SECONDS * 1000);

	// 時間切れの候補者を検索
	const expiredCandidates = await db
		.select({ id: candidates.id, startedAt: candidates.startedAt })
		.from(candidates)
		.where(
			and(
				eq(candidates.status, "in_progress"),
				isNotNull(candidates.startedAt),
				lt(candidates.startedAt, cutoffTime)
			)
		);

	if (expiredCandidates.length === 0) {
		return [];
	}

	const updatedIds: string[] = [];

	// 各候補者を個別に更新（submittedAt を正確に設定するため）
	for (const candidate of expiredCandidates) {
		const submittedAt = new Date(
			candidate.startedAt!.getTime() + TEST_DURATION_SECONDS * 1000
		);

		await db
			.update(candidates)
			.set({
				status: "submitted",
				submittedAt,
				autoSubmitted: true,
			})
			.where(eq(candidates.id, candidate.id));

		updatedIds.push(candidate.id);
	}

	return updatedIds;
}
