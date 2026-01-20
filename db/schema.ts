import { pgTable, text, timestamp, uuid, pgEnum, pgPolicy, integer, numeric, date, boolean, unique } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// Enums
export const userRoleEnum = pgEnum("user_role", ["owner", "admin", "user"])
export const positionEnum = pgEnum("position", ["executive_partner", "partner", "senior_manager", "manager", "senior_staff", "staff"]) // 役職
export const assignmentRoleEnum = pgEnum("assignment_role", ["reviewer", "worker", "signer"]) // クライアントアサイン時の役割
export const auditTypeEnum = pgEnum("audit_type", ["companies_act", "fiel"]) // 会社法 / 金商法
export const accountTypeEnum = pgEnum("account_type", ["asset", "liability", "equity", "revenue", "expense"]) // 資産/負債/純資産/収益/費用
export const documentTypeEnum = pgEnum("document_type", ["monthly_trend", "journal", "trial_balance", "subsidiary"]) // 月次推移表/仕訳張/試算表/補助科目内訳書
export const processingStatusEnum = pgEnum("processing_status", ["pending", "processing", "completed", "error"]) // 処理ステータス

// Users table linked to Supabase Auth
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(), // Links to auth.users.id
    email: text("email").notNull().unique(),
    name: text("name"),
    role: userRoleEnum("role").default("user").notNull(),
    position: positionEnum("position"), // 役職（シニアマネージャー、マネージャー、シニアスタッフ、スタッフ）
    isPartner: boolean("is_partner").default(false).notNull(), // パートナーかどうか（Signer資格に影響）
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    // RLS Policies
    pgPolicy("users_select_policy", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    pgPolicy("users_insert_policy", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`auth.uid() = ${table.id}`,
    }),
    pgPolicy("users_update_policy", {
      for: "update",
      to: "authenticated",
      using: sql`auth.uid() = ${table.id}`,
      withCheck: sql`auth.uid() = ${table.id}`,
    }),
    pgPolicy("users_delete_policy", {
      for: "delete",
      to: "authenticated",
      using: sql`auth.uid() = ${table.id}`,
    }),
  ]
).enableRLS()

// Clients table (監査クライアント)
export const clients = pgTable(
  "clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    fiscalYearEndMonth: integer("fiscal_year_end_month").notNull(), // 1-12 決算月
    auditType: auditTypeEnum("audit_type").notNull(),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  () => [
    // RLS Policies - 認証済みユーザーは全操作可能
    pgPolicy("clients_select_policy", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    pgPolicy("clients_insert_policy", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`true`,
    }),
    pgPolicy("clients_update_policy", {
      for: "update",
      to: "authenticated",
      using: sql`true`,
      withCheck: sql`true`,
    }),
    pgPolicy("clients_delete_policy", {
      for: "delete",
      to: "authenticated",
      using: sql`true`,
    }),
  ]
).enableRLS()

// 会計年度 (Fiscal Years)
export const fiscalYears = pgTable(
  "fiscal_years",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id).notNull(),
    year: integer("year").notNull(), // e.g., 2024
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  () => [
    pgPolicy("fiscal_years_select_policy", { for: "select", to: "authenticated", using: sql`true` }),
    pgPolicy("fiscal_years_insert_policy", { for: "insert", to: "authenticated", withCheck: sql`true` }),
    pgPolicy("fiscal_years_update_policy", { for: "update", to: "authenticated", using: sql`true`, withCheck: sql`true` }),
    pgPolicy("fiscal_years_delete_policy", { for: "delete", to: "authenticated", using: sql`true` }),
  ]
).enableRLS()

// 勘定科目マスタ (Chart of Accounts)
export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id).notNull(),
    code: text("code").notNull(), // 勘定科目コード
    name: text("name").notNull(), // 勘定科目名
    accountType: accountTypeEnum("account_type").notNull(), // 資産/負債/純資産/収益/費用
    parentCode: text("parent_code"), // 親科目コード (for hierarchy)
    displayOrder: integer("display_order").default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  () => [
    pgPolicy("accounts_select_policy", { for: "select", to: "authenticated", using: sql`true` }),
    pgPolicy("accounts_insert_policy", { for: "insert", to: "authenticated", withCheck: sql`true` }),
    pgPolicy("accounts_update_policy", { for: "update", to: "authenticated", using: sql`true`, withCheck: sql`true` }),
    pgPolicy("accounts_delete_policy", { for: "delete", to: "authenticated", using: sql`true` }),
  ]
).enableRLS()

// 月次残高 (Monthly Balances) - 月次推移表・試算表のデータ
export const accountBalances = pgTable(
  "account_balances",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id).notNull(),
    fiscalYearId: uuid("fiscal_year_id").references(() => fiscalYears.id).notNull(),
    accountCode: text("account_code").notNull(), // 勘定科目コード
    accountName: text("account_name").notNull(), // 勘定科目名
    accountType: accountTypeEnum("account_type"), // 資産/負債/純資産/収益/費用 (BS/PL分類)
    displayOrder: integer("display_order").default(0), // 表示順序
    month: integer("month").notNull(), // 1-12 (0 for opening balance)
    debitAmount: numeric("debit_amount", { precision: 18, scale: 2 }).default("0"), // 借方金額
    creditAmount: numeric("credit_amount", { precision: 18, scale: 2 }).default("0"), // 貸方金額
    balance: numeric("balance", { precision: 18, scale: 2 }).default("0"), // 残高
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  () => [
    pgPolicy("account_balances_select_policy", { for: "select", to: "authenticated", using: sql`true` }),
    pgPolicy("account_balances_insert_policy", { for: "insert", to: "authenticated", withCheck: sql`true` }),
    pgPolicy("account_balances_update_policy", { for: "update", to: "authenticated", using: sql`true`, withCheck: sql`true` }),
    pgPolicy("account_balances_delete_policy", { for: "delete", to: "authenticated", using: sql`true` }),
  ]
).enableRLS()

// 仕訳データ (Journal Entries)
export const journalEntries = pgTable(
  "journal_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id).notNull(),
    fiscalYearId: uuid("fiscal_year_id").references(() => fiscalYears.id).notNull(),
    entryDate: date("entry_date").notNull(), // 仕訳日付
    entryNumber: text("entry_number"), // 伝票番号
    accountCode: text("account_code").notNull(), // 勘定科目コード
    accountName: text("account_name").notNull(), // 勘定科目名
    subAccountCode: text("sub_account_code"), // 補助科目コード
    subAccountName: text("sub_account_name"), // 補助科目名
    debitAmount: numeric("debit_amount", { precision: 18, scale: 2 }).default("0"), // 借方金額
    creditAmount: numeric("credit_amount", { precision: 18, scale: 2 }).default("0"), // 貸方金額
    description: text("description"), // 摘要
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  () => [
    pgPolicy("journal_entries_select_policy", { for: "select", to: "authenticated", using: sql`true` }),
    pgPolicy("journal_entries_insert_policy", { for: "insert", to: "authenticated", withCheck: sql`true` }),
    pgPolicy("journal_entries_update_policy", { for: "update", to: "authenticated", using: sql`true`, withCheck: sql`true` }),
    pgPolicy("journal_entries_delete_policy", { for: "delete", to: "authenticated", using: sql`true` }),
  ]
).enableRLS()

// 補助科目内訳 (Subsidiary Account Details)
export const subsidiaryAccounts = pgTable(
  "subsidiary_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id).notNull(),
    fiscalYearId: uuid("fiscal_year_id").references(() => fiscalYears.id).notNull(),
    accountCode: text("account_code").notNull(), // 親勘定科目コード
    accountName: text("account_name").notNull(), // 親勘定科目名
    subAccountCode: text("sub_account_code").notNull(), // 補助科目コード
    subAccountName: text("sub_account_name").notNull(), // 補助科目名
    balance: numeric("balance", { precision: 18, scale: 2 }).default("0"), // 残高
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  () => [
    pgPolicy("subsidiary_accounts_select_policy", { for: "select", to: "authenticated", using: sql`true` }),
    pgPolicy("subsidiary_accounts_insert_policy", { for: "insert", to: "authenticated", withCheck: sql`true` }),
    pgPolicy("subsidiary_accounts_update_policy", { for: "update", to: "authenticated", using: sql`true`, withCheck: sql`true` }),
    pgPolicy("subsidiary_accounts_delete_policy", { for: "delete", to: "authenticated", using: sql`true` }),
  ]
).enableRLS()

// 監査重要性設定 (Audit Materiality Settings)
export const auditMateriality = pgTable(
  "audit_materiality",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id).notNull(),
    fiscalYearId: uuid("fiscal_year_id").references(() => fiscalYears.id).notNull(),
    materialityBase: numeric("materiality_base", { precision: 18, scale: 2 }), // 重要性の基準値
    performanceMateriality: numeric("performance_materiality", { precision: 18, scale: 2 }), // 手続実施上の重要性
    trivialThreshold: numeric("trivial_threshold", { precision: 18, scale: 2 }), // 僅少許容額
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  () => [
    pgPolicy("audit_materiality_select_policy", { for: "select", to: "authenticated", using: sql`true` }),
    pgPolicy("audit_materiality_insert_policy", { for: "insert", to: "authenticated", withCheck: sql`true` }),
    pgPolicy("audit_materiality_update_policy", { for: "update", to: "authenticated", using: sql`true`, withCheck: sql`true` }),
    pgPolicy("audit_materiality_delete_policy", { for: "delete", to: "authenticated", using: sql`true` }),
  ]
).enableRLS()

// アップロード履歴 (Document Uploads)
export const documentUploads = pgTable(
  "document_uploads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id).notNull(),
    fiscalYearId: uuid("fiscal_year_id").references(() => fiscalYears.id).notNull(),
    documentType: documentTypeEnum("document_type").notNull(), // 書類種別
    fileName: text("file_name").notNull(),
    fileSize: integer("file_size"),
    storagePath: text("storage_path").notNull(), // Supabase Storage path
    processingStatus: processingStatusEnum("processing_status").default("pending").notNull(), // 処理ステータス
    recordCount: integer("record_count"), // 登録件数
    errorMessage: text("error_message"), // エラーメッセージ
    uploadedBy: uuid("uploaded_by").references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    processedAt: timestamp("processed_at"), // 処理完了日時
  },
  () => [
    pgPolicy("document_uploads_select_policy", { for: "select", to: "authenticated", using: sql`true` }),
    pgPolicy("document_uploads_insert_policy", { for: "insert", to: "authenticated", withCheck: sql`true` }),
    pgPolicy("document_uploads_update_policy", { for: "update", to: "authenticated", using: sql`true`, withCheck: sql`true` }),
    pgPolicy("document_uploads_delete_policy", { for: "delete", to: "authenticated", using: sql`true` }),
  ]
).enableRLS()

// クライアントユーザー紐付け (Client-User Assignments)
export const clientUsers = pgTable(
  "client_users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "cascade" }).notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    assignmentRole: assignmentRoleEnum("assignment_role").notNull(), // reviewer / worker / signer
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    // 同じクライアント・ユーザー・役割の組み合わせは一意
    unique("client_users_unique").on(table.clientId, table.userId, table.assignmentRole),
    pgPolicy("client_users_select_policy", { for: "select", to: "authenticated", using: sql`true` }),
    pgPolicy("client_users_insert_policy", { for: "insert", to: "authenticated", withCheck: sql`true` }),
    pgPolicy("client_users_update_policy", { for: "update", to: "authenticated", using: sql`true`, withCheck: sql`true` }),
    pgPolicy("client_users_delete_policy", { for: "delete", to: "authenticated", using: sql`true` }),
  ]
).enableRLS()
