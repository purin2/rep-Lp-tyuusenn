# Design Document

## Overview

**Purpose**: 候補者管理機能を拡張し、基本情報収集・プロフィール管理・一括インポート・メール送信機能を提供する

**Users**:
- 管理者：候補者情報の閲覧・編集・削除・インポート、メール送信状況確認
- 受験者：テスト開始前に基本情報を入力

**Impact**:
- candidatesテーブルに新規カラム追加（基本情報、プロフィール、メール状況）
- テスト開始フローに基本情報入力ステップ追加
- 候補者詳細画面のUI大幅拡張

### Goals
- 候補者の基本情報（年齢・性別・電話番号）を収集可能にする
- 管理者が候補者の追加情報（経歴・メモ・外部URL）を管理可能にする
- CSVファイルから候補者を一括登録可能にする
- メール送信状況を可視化し、再送信を可能にする
- 候補者の削除機能をUIに追加する

### Non-Goals
- Googleスプレッドシートとのリアルタイム連携
- メールテンプレートのカスタマイズ機能
- 候補者の一括削除機能

## Architecture

### Existing Architecture Analysis

現在のシステム:
- Next.js App Router + Drizzle ORM + PostgreSQL (Supabase)
- 候補者管理: `candidates` テーブル + CRUD API
- メール送信: Resend API (`lib/services/email-service.ts`)
- テスト開始フロー: トークン検証 → 同意 → テスト開始

拡張ポイント:
- DBスキーマ: candidatesテーブルにカラム追加
- API: 基本情報保存、プロフィール更新、CSVインポート
- UI: 詳細画面拡張、インポートダイアログ、基本情報フォーム

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph Frontend
        CandidateList[候補者一覧]
        CandidateDetail[候補者詳細]
        TestStart[テスト開始画面]
        ImportDialog[インポートダイアログ]
    end

    subgraph API
        CandidatesAPI[/api/admin/candidates]
        CandidateDetailAPI[/api/admin/candidates/id]
        ProfileAPI[/api/admin/candidates/id/profile]
        ImportAPI[/api/admin/candidates/import]
        BasicInfoAPI[/api/test/token/basic-info]
        EmailAPI[/api/admin/candidates/id/email]
    end

    subgraph Services
        TokenService[token-service]
        EmailService[email-service]
        ImportService[import-service]
    end

    subgraph Database
        Candidates[(candidates)]
    end

    CandidateList --> CandidatesAPI
    CandidateList --> ImportDialog
    ImportDialog --> ImportAPI
    CandidateDetail --> CandidateDetailAPI
    CandidateDetail --> ProfileAPI
    CandidateDetail --> EmailAPI
    TestStart --> BasicInfoAPI

    CandidatesAPI --> TokenService
    CandidateDetailAPI --> TokenService
    ImportAPI --> ImportService
    ImportService --> TokenService
    ImportService --> EmailService
    EmailAPI --> EmailService
    BasicInfoAPI --> Candidates

    TokenService --> Candidates
    EmailService --> Candidates
```

**Architecture Integration**:
- Selected pattern: 既存のAPI Route + Service Layer パターンを踏襲
- Domain boundaries: 候補者ドメイン内で完結、外部連携はEmailServiceのみ
- Existing patterns preserved: Zod validation, Drizzle ORM, shadcn/ui
- New components rationale: ImportServiceは一括処理ロジックを分離するため新設

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Frontend | Next.js 16 + React | UI コンポーネント | 既存 |
| UI Library | shadcn/ui + Radix | フォーム、ダイアログ、テーブル | 既存 |
| CSV Parser | papaparse ^5 | CSVファイル解析 | **新規追加** |
| Validation | Zod | 入力バリデーション | 既存 |
| Backend | Next.js API Routes | REST API | 既存 |
| ORM | Drizzle ORM | DB操作 | 既存 |
| Database | PostgreSQL (Supabase) | データ永続化 | 既存 |
| Email | Resend API | メール送信 | 既存 |

## System Flows

### テスト開始フロー（基本情報入力追加）

```mermaid
sequenceDiagram
    participant C as 受験者
    participant UI as TestStartPage
    participant API as BasicInfoAPI
    participant DB as Database

    C->>UI: テストURL アクセス
    UI->>UI: トークン検証
    alt 初回アクセス（basicInfoSubmitted = false）
        UI->>C: 基本情報入力フォーム表示
        C->>UI: 基本情報入力・送信
        UI->>API: POST /api/test/[token]/basic-info
        API->>DB: 基本情報保存
        DB-->>API: 成功
        API-->>UI: 200 OK
        UI->>C: 同意画面表示
    else 既に入力済み
        UI->>C: 同意画面表示
    end
    C->>UI: 同意・テスト開始
    UI->>API: POST /api/test/[token]/start
    API-->>UI: テスト開始
    UI->>C: 試験画面へリダイレクト
```

### CSVインポートフロー

```mermaid
sequenceDiagram
    participant A as 管理者
    participant UI as ImportDialog
    participant Parser as papaparse
    participant API as ImportAPI
    participant Service as ImportService
    participant DB as Database
    participant Email as EmailService

    A->>UI: CSVファイル選択
    UI->>Parser: ファイルパース
    Parser-->>UI: パース結果
    UI->>UI: バリデーション・プレビュー表示
    alt エラーあり
        UI->>A: エラー行表示
    else 正常
        A->>UI: インポート確認
        UI->>API: POST /api/admin/candidates/import
        API->>Service: processImport(rows, sendEmail)
        loop 各行
            Service->>DB: 候補者作成
            alt メール送信オプション有効
                Service->>Email: sendInvitationEmail
            end
        end
        Service-->>API: 結果（成功/失敗件数）
        API-->>UI: 200 OK + 結果
        UI->>A: 完了メッセージ
    end
```

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1, 1.2, 1.3, 1.4 | 候補者削除 | DeleteCandidateDialog | DELETE API（既存） | - |
| 2.1, 2.2, 2.3, 2.4, 2.5, 2.6 | 基本情報入力 | BasicInfoForm, TestStartPage | BasicInfoAPI | テスト開始フロー |
| 3.1, 3.2, 3.3, 3.4, 3.5 | プロフィール管理 | ProfileEditForm, CandidateDetail | ProfileAPI | - |
| 4.1〜4.8 | CSVインポート | ImportDialog, ImportService | ImportAPI | CSVインポートフロー |
| 5.1〜5.6 | 詳細画面拡張 | CandidateDetailClient | CandidateDetailAPI | - |
| 6.1〜6.9 | メール送信機能 | EmailStatusBadge, EmailService | EmailAPI | - |

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------------|--------|--------------|------------------|-----------|
| DeleteCandidateDialog | UI | 削除確認ダイアログ | 1.1〜1.4 | AlertDialog (P0) | - |
| BasicInfoForm | UI | 基本情報入力フォーム | 2.1〜2.6 | react-hook-form (P0), Zod (P0) | State |
| ProfileEditForm | UI | プロフィール編集フォーム | 3.1〜3.5 | react-hook-form (P0) | State |
| ImportDialog | UI | CSVインポートダイアログ | 4.1〜4.8 | papaparse (P0), Dialog (P0) | State |
| CandidateDetailClient | UI | 候補者詳細表示 | 5.1〜5.6 | Card, Badge (P1) | - |
| EmailStatusBadge | UI | メール状況表示 | 6.6, 6.7 | Badge (P1) | - |
| ImportService | Service | インポート処理 | 4.7, 4.8, 6.9 | TokenService (P0), EmailService (P0) | Service |

### UI Layer

#### DeleteCandidateDialog

| Field | Detail |
|-------|--------|
| Intent | 候補者削除の確認ダイアログを表示し、削除実行 |
| Requirements | 1.1, 1.2, 1.3, 1.4 |

**Responsibilities & Constraints**
- 削除確認メッセージの表示
- 削除APIの呼び出し
- 成功時のリダイレクトとトースト表示

**Dependencies**
- Inbound: CandidateDetailClient — ダイアログトリガー (P0)
- External: AlertDialog (shadcn/ui) — UIコンポーネント (P1)

**Contracts**: State [x]

##### State Management
```typescript
interface DeleteDialogState {
  isOpen: boolean;
  isDeleting: boolean;
  error: string | null;
}
```

**Implementation Notes**
- 削除API（既存）を使用: `DELETE /api/admin/candidates/[id]`
- 削除完了後は `/recruitment/candidates` にリダイレクト
- toast.success で成功メッセージ表示

---

#### BasicInfoForm

| Field | Detail |
|-------|--------|
| Intent | 受験者がテスト開始前に基本情報を入力するフォーム |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5, 2.6 |

**Responsibilities & Constraints**
- 名前確認、年齢、性別、電話番号の入力フィールド提供
- Zodによるバリデーション
- API呼び出しと次画面への遷移

**Dependencies**
- Inbound: TestStartPage — フォーム表示 (P0)
- External: react-hook-form — フォーム管理 (P0)
- External: Zod — バリデーション (P0)

**Contracts**: State [x] / API [x]

##### State Management
```typescript
interface BasicInfoFormData {
  name: string;
  age: number | null;
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  phone: string;
}

interface BasicInfoFormState {
  isSubmitting: boolean;
  errors: Record<string, string>;
}
```

##### API Contract
| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| POST | /api/test/[token]/basic-info | BasicInfoRequest | { success: true } | 400, 404 |

```typescript
// Request
interface BasicInfoRequest {
  name: string;
  age: number | null;
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  phone: string;
}
```

**Implementation Notes**
- 電話番号バリデーション: ハイフンあり/なし両対応、数字10-11桁
- 年齢: 18-100の範囲、任意
- 性別: 4択（男性/女性/その他/回答しない）

---

#### ProfileEditForm

| Field | Detail |
|-------|--------|
| Intent | 管理者が候補者の追加情報を編集するフォーム |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.5 |

**Responsibilities & Constraints**
- 経歴、メモ、候補者ページURLの入力
- 任意のタイミングで編集可能

**Dependencies**
- Inbound: CandidateDetailClient — フォーム表示 (P0)
- External: react-hook-form (P0)

**Contracts**: State [x] / API [x]

##### API Contract
| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| PATCH | /api/admin/candidates/[id]/profile | ProfileUpdateRequest | Candidate | 400, 404 |

```typescript
interface ProfileUpdateRequest {
  career?: string;
  notes?: string;
  sourceUrl?: string;
}
```

---

#### ImportDialog

| Field | Detail |
|-------|--------|
| Intent | CSVファイルのアップロードと一括インポート処理 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 6.9 |

**Responsibilities & Constraints**
- CSVファイル選択とパース
- バリデーションエラーの表示
- プレビューと確認
- メール一括送信オプション

**Dependencies**
- Inbound: CandidatesClient — ダイアログトリガー (P0)
- External: papaparse — CSVパース (P0)
- External: Dialog (shadcn/ui) (P1)

**Contracts**: State [x] / API [x]

##### State Management
```typescript
interface ImportDialogState {
  step: "upload" | "preview" | "importing" | "complete";
  file: File | null;
  parsedRows: CandidateImportRow[];
  validationErrors: ImportValidationError[];
  sendEmail: boolean;
  result: ImportResult | null;
}

interface CandidateImportRow {
  name: string;
  email: string;
  age?: number;
  gender?: string;
  phone?: string;
  career?: string;
  notes?: string;
  sourceUrl?: string;
}

interface ImportValidationError {
  row: number;
  column: string;
  message: string;
}

interface ImportResult {
  totalCount: number;
  successCount: number;
  errorCount: number;
  errors: { row: number; message: string }[];
}
```

##### API Contract
| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| POST | /api/admin/candidates/import | ImportRequest | ImportResult | 400 |
| GET | /api/admin/candidates/import/template | - | CSV file | - |

```typescript
interface ImportRequest {
  candidates: CandidateImportRow[];
  sendEmail: boolean;
}
```

---

#### EmailStatusBadge

| Field | Detail |
|-------|--------|
| Intent | メール送信状況をバッジで表示 |
| Requirements | 6.6, 6.7 |

**Responsibilities & Constraints**
- 送信状況に応じた色分け表示（未送信/送信済み/失敗）

**Dependencies**
- Inbound: CandidatesClient, CandidateDetailClient (P1)
- External: Badge (shadcn/ui) (P1)

**Implementation Notes**
- 未送信: グレー、送信済み: グリーン、失敗: レッド

---

### Service Layer

#### ImportService

| Field | Detail |
|-------|--------|
| Intent | CSVインポートの一括処理ロジック |
| Requirements | 4.7, 4.8, 6.9 |

**Responsibilities & Constraints**
- 候補者の一括作成
- メール一括送信（オプション）
- エラーハンドリングと結果集計

**Dependencies**
- Outbound: TokenService — 候補者作成 (P0)
- Outbound: EmailService — メール送信 (P0)
- Outbound: Database — 直接アクセス (P0)

**Contracts**: Service [x]

##### Service Interface
```typescript
interface ImportService {
  processImport(
    rows: CandidateImportRow[],
    options: { sendEmail: boolean }
  ): Promise<ImportResult>;

  generateTemplate(): string; // CSV template content
}
```

**Implementation Notes**
- 100件ずつバッチ処理でタイムアウト回避
- 1件でもエラーがあっても処理継続、最後に結果を返す

---

### API Layer

#### EmailAPI

| Field | Detail |
|-------|--------|
| Intent | メール送信・再送信API |
| Requirements | 6.2, 6.4, 6.5, 6.8 |

**Contracts**: API [x]

##### API Contract
| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| POST | /api/admin/candidates/[id]/email | - | { success, messageId? } | 400, 404, 500 |

**Implementation Notes**
- 送信成功時: emailSentAt更新、emailStatus = "sent"
- 送信失敗時: emailStatus = "failed"、エラーメッセージ保存

## Data Models

### Domain Model

```mermaid
erDiagram
    candidates {
        uuid id PK
        string name
        string email
        string token UK
        enum status
        timestamp startedAt
        timestamp submittedAt
        timestamp tokenExpiresAt
        int score
        boolean autoSubmitted
        int age
        enum gender
        string phone
        boolean basicInfoSubmitted
        string career
        string notes
        string sourceUrl
        enum emailStatus
        timestamp emailSentAt
        timestamp createdAt
    }
```

**Business Rules & Invariants**:
- basicInfoSubmitted = true の場合のみテスト開始可能
- emailStatus は "not_sent" | "sent" | "failed" のいずれか
- age, gender, phone は任意（受験者が入力しない場合もある）

### Physical Data Model

**candidatesテーブル拡張カラム**:

```sql
-- 受験者入力の基本情報
ALTER TABLE candidates ADD COLUMN age INTEGER;
ALTER TABLE candidates ADD COLUMN gender VARCHAR(20); -- male, female, other, prefer_not_to_say
ALTER TABLE candidates ADD COLUMN phone VARCHAR(20);
ALTER TABLE candidates ADD COLUMN basic_info_submitted BOOLEAN NOT NULL DEFAULT false;

-- 管理者入力の追加情報
ALTER TABLE candidates ADD COLUMN career TEXT;
ALTER TABLE candidates ADD COLUMN notes TEXT;
ALTER TABLE candidates ADD COLUMN source_url VARCHAR(500);

-- メール送信状況
ALTER TABLE candidates ADD COLUMN email_status VARCHAR(20) NOT NULL DEFAULT 'not_sent'; -- not_sent, sent, failed
ALTER TABLE candidates ADD COLUMN email_sent_at TIMESTAMP WITH TIME ZONE;
```

**Drizzle Schema追加**:
```typescript
// db/schema.ts への追加
export const genderEnum = pgEnum("gender", [
  "male",
  "female",
  "other",
  "prefer_not_to_say"
]);

export const emailStatusEnum = pgEnum("email_status", [
  "not_sent",
  "sent",
  "failed"
]);

// candidates テーブルに追加するカラム
age: integer("age"),
gender: genderEnum("gender"),
phone: varchar("phone", { length: 20 }),
basicInfoSubmitted: boolean("basic_info_submitted").notNull().default(false),
career: text("career"),
notes: text("notes"),
sourceUrl: varchar("source_url", { length: 500 }),
emailStatus: emailStatusEnum("email_status").notNull().default("not_sent"),
emailSentAt: timestamp("email_sent_at", { withTimezone: true }),
```

## Error Handling

### Error Categories and Responses

**User Errors (4xx)**:
- 400: バリデーションエラー（必須項目未入力、形式不正）
- 404: 候補者が見つからない
- 409: 重複メールアドレス（CSVインポート時）

**System Errors (5xx)**:
- 500: DB接続エラー、メール送信失敗

**Business Logic Errors**:
- 基本情報未入力でテスト開始試行 → 基本情報画面にリダイレクト
- CSVフォーマットエラー → エラー行と理由を一覧表示

### Monitoring
- メール送信失敗: console.error でログ出力
- インポートエラー: 結果に含めてUI表示

## Testing Strategy

### Unit Tests
- BasicInfoForm: バリデーションロジック（電話番号形式、年齢範囲）
- ImportService: CSVパース、バリデーション、バッチ処理
- EmailStatusBadge: ステータスに応じた表示

### Integration Tests
- 基本情報入力 → テスト開始フロー
- CSVインポート → 候補者作成 → メール送信
- プロフィール更新 → 詳細画面表示

### E2E Tests
- 管理者: 候補者削除フロー
- 管理者: CSVインポート → メール送信 → 状況確認
- 受験者: 基本情報入力 → テスト開始

## Security Considerations

- CSVインポート: ファイルサイズ制限（5MB）、行数制限（1000行）
- 電話番号: 表示時はマスク（末尾4桁のみ表示オプション）
- 候補者ページURL: XSS対策（URLバリデーション）
