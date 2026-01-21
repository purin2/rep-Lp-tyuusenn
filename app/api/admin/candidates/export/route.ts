import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { desc } from "drizzle-orm";

// GET /api/admin/candidates/export - CSVエクスポート
export async function GET() {
	const auth = await requireAdminAuth();
	if (!auth.authorized) return auth.response;

	// 全候補者を取得
	const allCandidates = await db.query.candidates.findMany({
		orderBy: [desc(candidates.createdAt)],
	});

	// CSVヘッダー
	const headers = ["名前", "メール", "ステータス", "スコア", "開始日時", "提出日時", "作成日時"];

	// CSVデータ
	const rows = allCandidates.map((c) => [
		escapeCsvValue(c.name),
		escapeCsvValue(c.email),
		getStatusLabel(c.status),
		c.score?.toString() ?? "",
		c.startedAt ? formatDate(c.startedAt) : "",
		c.submittedAt ? formatDate(c.submittedAt) : "",
		formatDate(c.createdAt),
	]);

	// CSV文字列を生成
	const csvContent = [
		headers.join(","),
		...rows.map((row) => row.join(",")),
	].join("\n");

	// BOM付きUTF-8でレスポンス
	const bom = "\uFEFF";
	const csvWithBom = bom + csvContent;

	return new NextResponse(csvWithBom, {
		headers: {
			"Content-Type": "text/csv; charset=utf-8",
			"Content-Disposition": `attachment; filename="candidates_${formatDateForFilename(new Date())}.csv"`,
		},
	});
}

function escapeCsvValue(value: string): string {
	if (value.includes(",") || value.includes('"') || value.includes("\n")) {
		return `"${value.replace(/"/g, '""')}"`;
	}
	return value;
}

function getStatusLabel(status: string): string {
	const labels: Record<string, string> = {
		invited: "招待済み",
		in_progress: "受験中",
		submitted: "提出済み",
	};
	return labels[status] ?? status;
}

function formatDate(date: Date): string {
	return date.toLocaleString("ja-JP", {
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
	});
}

function formatDateForFilename(date: Date): string {
	return date
		.toISOString()
		.slice(0, 10)
		.replace(/-/g, "");
}
