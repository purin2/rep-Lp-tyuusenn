import {
	pgTable,
	pgEnum,
	serial,
	uuid,
	varchar,
	text,
	integer,
	timestamp,
	boolean,
	jsonb,
	index,
} from "drizzle-orm/pg-core";

// ============================================
// Existing Tables
// ============================================

export const users = pgTable("users", {
	id: serial("id").primaryKey(),
	email: varchar("email", { length: 255 }).notNull().unique(),
	password: varchar("password", { length: 255 }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

// ============================================
// Recruitment Test System Tables
// ============================================

// Enum for candidate status
export const candidateStatusEnum = pgEnum("candidate_status", [
	"invited",
	"in_progress",
	"submitted",
]);

// Enum for gender
export const genderEnum = pgEnum("gender", [
	"male",
	"female",
	"other",
	"prefer_not_to_say",
]);

// Enum for email status
export const emailStatusEnum = pgEnum("email_status", [
	"not_sent",
	"sent",
	"failed",
]);

// Candidates table - 候補者テーブル
export const candidates = pgTable(
	"candidates",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		name: varchar("name", { length: 255 }).notNull(),
		email: varchar("email", { length: 255 }).notNull(),
		token: varchar("token", { length: 255 }).notNull().unique(),
		status: candidateStatusEnum("status").notNull().default("invited"),
		startedAt: timestamp("started_at", { withTimezone: true }),
		submittedAt: timestamp("submitted_at", { withTimezone: true }),
		tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }).notNull(),
		score: integer("score"),
		autoSubmitted: boolean("auto_submitted").notNull().default(false),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		// 基本情報（受験者が入力）
		age: integer("age"),
		gender: genderEnum("gender"),
		phone: varchar("phone", { length: 20 }),
		basicInfoSubmittedAt: timestamp("basic_info_submitted_at", { withTimezone: true }),
		// 追加情報（管理者が入力）
		career: text("career"),
		notes: text("notes"),
		sourceUrl: varchar("source_url", { length: 500 }),
		// メール送信状況
		emailStatus: emailStatusEnum("email_status").notNull().default("not_sent"),
		emailSentAt: timestamp("email_sent_at", { withTimezone: true }),
	},
	(table) => [index("idx_candidates_status").on(table.status)]
);

// Problems table - 問題テーブル
export const problems = pgTable("problems", {
	id: varchar("id", { length: 10 }).primaryKey(),
	title: varchar("title", { length: 255 }).notNull(),
	description: text("description").notNull(),
	constraints: text("constraints").notNull(),
	inputFormat: text("input_format").notNull(),
	outputFormat: text("output_format").notNull(),
	examples: jsonb("examples")
		.notNull()
		.$type<{ input: string; output: string; explanation?: string }[]>(),
	points: integer("points").notNull(),
	orderIndex: integer("order_index").notNull(),
	isActive: boolean("is_active").notNull().default(true),
});

// Submissions table - 回答テーブル
export const submissions = pgTable(
	"submissions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		candidateId: uuid("candidate_id")
			.notNull()
			.references(() => candidates.id, { onDelete: "cascade" }),
		problemId: varchar("problem_id", { length: 10 })
			.notNull()
			.references(() => problems.id, { onDelete: "cascade" }),
		code: text("code").notNull().default(""),
		language: varchar("language", { length: 50 }).notNull().default("javascript"),
		score: integer("score"),
		autoScore: integer("auto_score"),
		submittedAt: timestamp("submitted_at", { withTimezone: true }),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("idx_submissions_candidate_problem").on(table.candidateId, table.problemId),
	]
);

// Test cases table - テストケーステーブル
export const testCases = pgTable(
	"test_cases",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		problemId: varchar("problem_id", { length: 10 })
			.notNull()
			.references(() => problems.id, { onDelete: "cascade" }),
		input: text("input").notNull(),
		expectedOutput: text("expected_output").notNull(),
		isSample: boolean("is_sample").notNull().default(false),
		orderIndex: integer("order_index").notNull(),
	},
	(table) => [index("idx_test_cases_problem").on(table.problemId, table.orderIndex)]
);

// Activity logs table - 不正検知ログテーブル
export const activityLogs = pgTable(
	"activity_logs",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		candidateId: uuid("candidate_id")
			.notNull()
			.references(() => candidates.id, { onDelete: "cascade" }),
		eventType: varchar("event_type", { length: 50 }).notNull(),
		eventData: jsonb("event_data").$type<Record<string, unknown>>(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [index("idx_activity_logs_candidate").on(table.candidateId, table.createdAt)]
);

// ============================================
// Type Exports
// ============================================

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Candidate = typeof candidates.$inferSelect;
export type NewCandidate = typeof candidates.$inferInsert;

export type Problem = typeof problems.$inferSelect;
export type NewProblem = typeof problems.$inferInsert;

export type Submission = typeof submissions.$inferSelect;
export type NewSubmission = typeof submissions.$inferInsert;

export type TestCase = typeof testCases.$inferSelect;
export type NewTestCase = typeof testCases.$inferInsert;

export type ActivityLog = typeof activityLogs.$inferSelect;
export type NewActivityLog = typeof activityLogs.$inferInsert;
