# Design Document: 採用テストシステム

## Overview

**Purpose**: プログラミングスキルを評価するためのオンライン採用テストシステムを提供し、候補者の成績を効率的に管理・分析する。

**Users**:
- **候補者**: トークン付きURLでテストにアクセスし、100分の制限時間内で7問のアルゴリズム問題を解答
- **管理者**: 候補者の招待、成績管理、分析・可視化を実施

**Impact**: 既存のNext.js App Router + Supabase基盤上に、候補者向けテスト受験機能と管理者向け管理機能を追加構築する。

### Goals
- 候補者が快適にプログラミングテストを受験できる環境を提供
- 管理者が効率的に候補者を管理・採点できる機能を実装
- Phase 1（MVP）: 手動採点、Phase 2: 自動採点、Phase 3: 分析機能の段階的リリース

### Non-Goals
- リアルタイムコラボレーション機能
- 複数テスト種別の同時運用（本バージョンでは単一テスト構成）
- モバイルアプリ対応（Web優先）

---

## Architecture

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph Public
        CandidateUI[Candidate Test UI]
    end

    subgraph Protected
        AdminUI[Admin Dashboard]
        AdminCandidates[Candidates Management]
        AdminAnalytics[Analytics Dashboard]
        AdminProblems[Problems Management]
    end

    subgraph API
        TestAPI[Test API Routes]
        AdminAPI[Admin API Routes]
    end

    subgraph Services
        TokenService[Token Service]
        SubmissionService[Submission Service]
        ScoringService[Scoring Service]
        AnalyticsService[Analytics Service]
    end

    subgraph External
        SupabaseAuth[Supabase Auth]
        SupabaseDB[Supabase PostgreSQL]
        Judge0[Judge0 API Phase2]
    end

    CandidateUI --> TestAPI
    AdminUI --> AdminAPI
    AdminCandidates --> AdminAPI
    AdminAnalytics --> AdminAPI
    AdminProblems --> AdminAPI

    TestAPI --> TokenService
    TestAPI --> SubmissionService
    AdminAPI --> SupabaseAuth
    AdminAPI --> ScoringService
    AdminAPI --> AnalyticsService

    TokenService --> SupabaseDB
    SubmissionService --> SupabaseDB
    ScoringService --> SupabaseDB
    ScoringService --> Judge0
    AnalyticsService --> SupabaseDB
```

**Architecture Integration**:
- **Selected pattern**: Next.js App Router + Route Groups（steeringに準拠）
- **Domain/feature boundaries**: 候補者向け（/test）と管理者向け（/admin）を完全分離
- **Existing patterns preserved**: RSC活用、Supabase Auth、Drizzle ORM
- **New components rationale**: Monaco Editor（コードエディタ）、Judge0 API連携（Phase 2）
- **Steering compliance**: TypeScript strict mode、shadcn/ui、kebab-case命名規則

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Frontend | Next.js 16.1.3 (App Router) | UIレンダリング、ルーティング | RSC活用 |
| Code Editor | @monaco-editor/react 4.7.0 | コード入力・シンタックスハイライト | 動的インポート推奨 |
| UI Components | shadcn/ui + Radix UI | ダイアログ、フォーム、テーブル | 既存パターン継続 |
| Charts | Recharts 2.15.4 | 分析グラフ（Phase 3） | 既存依存 |
| Backend | Next.js Route Handlers | API実装 | Server Actions併用 |
| Auth | Supabase Auth | 管理者認証 | トークン認証は独自実装 |
| Database | PostgreSQL (Supabase) | データ永続化 | Drizzle ORM |
| Code Execution | Judge0 CE (RapidAPI) | 自動採点（Phase 2） | セルフホスト移行可能 |

---

## System Flows

### 候補者テスト受験フロー

```mermaid
sequenceDiagram
    participant C as Candidate
    participant UI as Test UI
    participant API as Test API
    participant DB as Database

    C->>UI: Access /test/:token
    UI->>API: Validate token
    API->>DB: Check token validity
    DB-->>API: Token status

    alt Token valid and not started
        API-->>UI: Show start screen
        C->>UI: Click Start Test
        UI->>API: Start test
        API->>DB: Update started_at
        API-->>UI: Return problems and server time
        UI->>C: Show exam screen with timer
    else Token invalid or expired
        API-->>UI: Show error
    else Already submitted
        API-->>UI: Show complete screen
    end

    loop Every 30 seconds
        UI->>API: Auto-save drafts
        API->>DB: Save submissions
    end

    C->>UI: Submit test
    UI->>API: Submit all answers
    API->>DB: Update status to submitted
    API-->>UI: Redirect to complete
```

### 管理者候補者招待フロー

```mermaid
sequenceDiagram
    participant A as Admin
    participant UI as Admin UI
    participant API as Admin API
    participant DB as Database

    A->>UI: Create new candidate
    UI->>API: POST /api/admin/candidates
    API->>DB: Insert candidate with generated token
    DB-->>API: Candidate record
    API-->>UI: Return candidate with test URL
    UI->>A: Display test URL for sharing
```

---

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1-1.4 | トークン認証 | TokenService, TestStartPage | validateToken API | テスト受験フロー |
| 2.1-2.3 | テスト開始画面 | TestStartPage | startTest API | テスト受験フロー |
| 3.1-3.5 | テスト受験画面 | ExamPage, ProblemPanel, CodeEditor | getProblems API | テスト受験フロー |
| 4.1-4.4 | タイマー管理 | TimerDisplay, useTimer | getServerTime API | テスト受験フロー |
| 5.1-5.4 | 自動保存 | useAutoSave | saveDraft API | テスト受験フロー |
| 6.1-6.4 | テスト提出 | SubmitDialog | submitTest API | テスト受験フロー |
| 7.1-7.3 | 不正検知ログ | useActivityLogger | logActivity API | - |
| 8.1-8.3 | 管理者認証 | LoginPage, AdminLayout | Supabase Auth | - |
| 9.1-9.5 | 候補者管理 | CandidatesPage, CandidateTable | candidates CRUD API | 候補者招待フロー |
| 10.1-10.4 | 成績閲覧 | CandidateDetailPage, ScoreCard | getCandidate API | - |
| 11.1-11.3 | 手動採点 | ScoringPanel | updateScore API | - |
| 12.1-12.2 | ダッシュボード | DashboardPage, StatsCards | getStats API | - |
| 13.1-13.6 | 分析・可視化 | AnalyticsPage, Charts | getAnalytics API | - |
| 14.1-14.5 | 問題管理 | ProblemsPage, ProblemEditor | problems CRUD API | - |
| 15.1-15.5 | 自動採点 | ScoringService | Judge0 API | - |
| 16.1-16.4 | データモデル | DB Schema | Drizzle ORM | - |
| 17.1-17.4 | セキュリティ | Token expiry, HTTPS | - | - |
| 18.1-18.3 | パフォーマンス | Connection pooling | - | - |

---

## Components and Interfaces

### Summary

| Component | Domain | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------|--------|--------------|------------------|-----------|
| TokenService | Service | トークン検証・生成 | 1.1-1.4 | SupabaseDB (P0) | Service |
| SubmissionService | Service | 回答保存・取得 | 5, 6 | SupabaseDB (P0) | Service |
| ScoringService | Service | 採点処理 | 11, 15 | Judge0 (P1), SupabaseDB (P0) | Service |
| TestStartPage | UI | テスト開始画面 | 2.1-2.3 | TokenService (P0) | - |
| ExamPage | UI | テスト受験画面 | 3, 4, 5, 6, 7 | SubmissionService (P0) | State |
| CodeEditor | UI | コード入力 | 3.2 | Monaco Editor (P0) | - |
| CandidatesPage | UI | 候補者一覧 | 9.1-9.5 | Admin API (P0) | - |
| CandidateDetailPage | UI | 候補者詳細・採点 | 10, 11 | Admin API (P0) | - |
| DashboardPage | UI | 管理ダッシュボード | 12.1-12.2 | Analytics API (P0) | - |
| AnalyticsPage | UI | 分析・可視化 | 13.1-13.6 | Recharts (P0) | - |
| ProblemsPage | UI | 問題管理 | 14.1-14.5 | Admin API (P0) | - |

---

### Services Layer

#### TokenService

| Field | Detail |
|-------|--------|
| Intent | 候補者トークンの生成・検証・ステータス管理 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 17.1 |

**Responsibilities & Constraints**
- トークン生成（UUID v4）
- トークン有効性検証（有効期限、ステータス）
- 候補者ステータス管理（invited → in_progress → submitted）

**Dependencies**
- Outbound: SupabaseDB — トークン・候補者データ永続化 (P0)

**Contracts**: Service [x]

##### Service Interface
```typescript
interface TokenService {
  generateToken(): string;
  validateToken(token: string): Promise<Result<Candidate, TokenError>>;
  startTest(token: string): Promise<Result<TestSession, TokenError>>;
  getTestSession(token: string): Promise<Result<TestSession, TokenError>>;
}

type TokenError =
  | { type: 'INVALID_TOKEN' }
  | { type: 'EXPIRED_TOKEN' }
  | { type: 'ALREADY_SUBMITTED' }
  | { type: 'NOT_STARTED' };

interface TestSession {
  candidateId: string;
  token: string;
  startedAt: Date;
  expiresAt: Date;
  remainingSeconds: number;
  status: 'invited' | 'in_progress' | 'submitted';
}
```

---

#### SubmissionService

| Field | Detail |
|-------|--------|
| Intent | 回答の保存・取得・提出処理 |
| Requirements | 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 6.4 |

**Responsibilities & Constraints**
- ドラフト保存（自動保存）
- 最終提出処理
- 提出後の変更禁止

**Dependencies**
- Outbound: SupabaseDB — 回答データ永続化 (P0)

**Contracts**: Service [x]

##### Service Interface
```typescript
interface SubmissionService {
  saveDraft(candidateId: string, submissions: DraftSubmission[]): Promise<Result<void, SubmissionError>>;
  submitAll(candidateId: string): Promise<Result<void, SubmissionError>>;
  getSubmissions(candidateId: string): Promise<Result<Submission[], SubmissionError>>;
}

interface DraftSubmission {
  problemId: string;
  code: string;
  language: string;
}

interface Submission {
  id: string;
  candidateId: string;
  problemId: string;
  code: string;
  language: string;
  score: number | null;
  autoScore: number | null;
  submittedAt: Date | null;
}

type SubmissionError =
  | { type: 'CANDIDATE_NOT_FOUND' }
  | { type: 'ALREADY_SUBMITTED' }
  | { type: 'TIME_EXPIRED' };
```

---

#### ScoringService

| Field | Detail |
|-------|--------|
| Intent | 手動採点・自動採点の処理 |
| Requirements | 11.1, 11.2, 11.3, 15.1, 15.2, 15.3, 15.4, 15.5 |

**Responsibilities & Constraints**
- 手動スコア入力・保存
- 合計スコア自動計算
- Phase 2: Judge0 API連携による自動採点

**Dependencies**
- Outbound: SupabaseDB — スコアデータ永続化 (P0)
- External: Judge0 API — コード実行・自動採点 (P1, Phase 2)

**Contracts**: Service [x]

##### Service Interface
```typescript
interface ScoringService {
  setManualScore(submissionId: string, score: number): Promise<Result<void, ScoringError>>;
  calculateTotalScore(candidateId: string): Promise<Result<number, ScoringError>>;
  runAutoGrading(submissionId: string): Promise<Result<AutoGradingResult, ScoringError>>;
}

interface AutoGradingResult {
  submissionId: string;
  autoScore: number;
  testCaseResults: TestCaseResult[];
}

interface TestCaseResult {
  testCaseId: string;
  passed: boolean;
  executionTime: number;
  memoryUsed: number;
  output: string | null;
  error: string | null;
}

type ScoringError =
  | { type: 'SUBMISSION_NOT_FOUND' }
  | { type: 'INVALID_SCORE'; max: number }
  | { type: 'EXECUTION_TIMEOUT' }
  | { type: 'EXECUTION_ERROR'; message: string };
```

---

### UI Layer - Candidate

#### TestStartPage

| Field | Detail |
|-------|--------|
| Intent | テスト開始前の注意事項表示・同意取得 |
| Requirements | 2.1, 2.2, 2.3 |

**Implementation Notes**
- トークン検証はサーバーコンポーネントで実行
- 注意事項: 制限時間100分、AI使用可、問題流出禁止を表示
- 同意チェックボックスで確認後、開始ボタン有効化

---

#### ExamPage

| Field | Detail |
|-------|--------|
| Intent | プログラミングテスト受験画面 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3 |

**Contracts**: State [x]

##### State Management
```typescript
interface ExamState {
  problems: Problem[];
  currentProblemId: string;
  submissions: Record<string, DraftSubmission>;
  remainingSeconds: number;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  isSubmitting: boolean;
}

type ExamAction =
  | { type: 'SELECT_PROBLEM'; problemId: string }
  | { type: 'UPDATE_CODE'; problemId: string; code: string }
  | { type: 'UPDATE_LANGUAGE'; problemId: string; language: string }
  | { type: 'TICK_TIMER' }
  | { type: 'SET_SAVE_STATUS'; status: ExamState['saveStatus'] }
  | { type: 'START_SUBMIT' }
  | { type: 'SUBMIT_COMPLETE' };
```

**Implementation Notes**
- `useReducer`で状態管理
- `useEffect`で30秒ごとの自動保存
- `useEffect`で1秒ごとのタイマー更新
- 制限時間超過時は自動提出トリガー

---

#### CodeEditor

| Field | Detail |
|-------|--------|
| Intent | シンタックスハイライト対応コードエディタ |
| Requirements | 3.2, 3.3 |

**Dependencies**
- External: @monaco-editor/react 4.7.0 — Monaco Editor (P0)

**Implementation Notes**
- 動的インポートで遅延ロード（バンドルサイズ最適化）
- 言語選択に応じてMonaco言語モード切替
- 対応言語: JavaScript, TypeScript, Python, Java, C++, Go, Rust等

---

#### TimerDisplay

| Field | Detail |
|-------|--------|
| Intent | 残り時間表示 |
| Requirements | 4.1, 4.2 |

**Implementation Notes**
- 残り10分以下で警告色（赤）表示
- MM:SS形式でカウントダウン表示

---

### UI Layer - Admin

#### CandidatesPage

| Field | Detail |
|-------|--------|
| Intent | 候補者一覧・検索・招待 |
| Requirements | 9.1, 9.2, 9.3, 9.4, 9.5 |

**Implementation Notes**
- DataTableコンポーネントで一覧表示
- 検索・フィルタリング（名前、メール、ステータス）
- 候補者招待ダイアログ
- CSVエクスポートボタン

---

#### CandidateDetailPage

| Field | Detail |
|-------|--------|
| Intent | 候補者詳細・成績・採点 |
| Requirements | 10.1, 10.2, 10.3, 10.4, 11.1, 11.2, 11.3 |

**Implementation Notes**
- 問題別スコアカード表示
- 回答コード閲覧（Monaco Editor readonly）
- 手動採点フォーム（0〜満点のスライダー/入力）
- 不正検知ログ表示

---

#### DashboardPage

| Field | Detail |
|-------|--------|
| Intent | 管理ダッシュボード |
| Requirements | 12.1, 12.2 |

**Implementation Notes**
- 統計カード: 総候補者数、受験済み、未受験、平均点
- 最近のアクティビティリスト

---

#### AnalyticsPage (Phase 3)

| Field | Detail |
|-------|--------|
| Intent | 成績分析・可視化 |
| Requirements | 13.1, 13.2, 13.3, 13.4, 13.5, 13.6 |

**Implementation Notes**
- Rechartsでグラフ描画
- ヒストグラム（スコア分布）
- 棒グラフ（問題別正答率）
- レーダーチャート（候補者別問題スコア）

---

#### ProblemsPage

| Field | Detail |
|-------|--------|
| Intent | 問題管理 |
| Requirements | 14.1, 14.2, 14.3, 14.4, 14.5 |

**Implementation Notes**
- 問題一覧テーブル
- 問題エディタ（Markdown対応）
- テストケース管理
- 配点設定

---

## Data Models

### Domain Model

```mermaid
erDiagram
    CANDIDATE ||--o{ SUBMISSION : submits
    CANDIDATE ||--o{ ACTIVITY_LOG : generates
    PROBLEM ||--o{ SUBMISSION : receives
    PROBLEM ||--o{ TEST_CASE : contains

    CANDIDATE {
        uuid id PK
        string name
        string email
        string token UK
        enum status
        timestamp started_at
        timestamp submitted_at
        timestamp token_expires_at
        int score
        timestamp created_at
    }

    SUBMISSION {
        uuid id PK
        uuid candidate_id FK
        string problem_id
        text code
        string language
        int score
        int auto_score
        timestamp submitted_at
        timestamp updated_at
    }

    PROBLEM {
        string id PK
        string title
        text description
        text constraints
        text input_format
        text output_format
        jsonb examples
        int points
        int order_index
        boolean is_active
    }

    TEST_CASE {
        uuid id PK
        string problem_id FK
        text input
        text expected_output
        boolean is_sample
        int order_index
    }

    ACTIVITY_LOG {
        uuid id PK
        uuid candidate_id FK
        string event_type
        jsonb event_data
        timestamp created_at
    }
```

### Physical Data Model

```typescript
// db/schema.ts

import { pgTable, uuid, varchar, text, integer, timestamp, boolean, jsonb, pgEnum } from 'drizzle-orm/pg-core';

export const candidateStatusEnum = pgEnum('candidate_status', ['invited', 'in_progress', 'submitted']);

export const candidates = pgTable('candidates', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  token: varchar('token', { length: 255 }).notNull().unique(),
  status: candidateStatusEnum('status').notNull().default('invited'),
  startedAt: timestamp('started_at', { withTimezone: true }),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  tokenExpiresAt: timestamp('token_expires_at', { withTimezone: true }).notNull(),
  score: integer('score'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const submissions = pgTable('submissions', {
  id: uuid('id').primaryKey().defaultRandom(),
  candidateId: uuid('candidate_id').notNull().references(() => candidates.id, { onDelete: 'cascade' }),
  problemId: varchar('problem_id', { length: 10 }).notNull(),
  code: text('code').notNull().default(''),
  language: varchar('language', { length: 50 }).notNull().default('javascript'),
  score: integer('score'),
  autoScore: integer('auto_score'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const problems = pgTable('problems', {
  id: varchar('id', { length: 10 }).primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  constraints: text('constraints').notNull(),
  inputFormat: text('input_format').notNull(),
  outputFormat: text('output_format').notNull(),
  examples: jsonb('examples').notNull().$type<{ input: string; output: string; explanation?: string }[]>(),
  points: integer('points').notNull(),
  orderIndex: integer('order_index').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const testCases = pgTable('test_cases', {
  id: uuid('id').primaryKey().defaultRandom(),
  problemId: varchar('problem_id', { length: 10 }).notNull().references(() => problems.id, { onDelete: 'cascade' }),
  input: text('input').notNull(),
  expectedOutput: text('expected_output').notNull(),
  isSample: boolean('is_sample').notNull().default(false),
  orderIndex: integer('order_index').notNull(),
});

export const activityLogs = pgTable('activity_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  candidateId: uuid('candidate_id').notNull().references(() => candidates.id, { onDelete: 'cascade' }),
  eventType: varchar('event_type', { length: 50 }).notNull(),
  eventData: jsonb('event_data').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
```

### Indexes

```sql
-- 候補者トークン検索
CREATE INDEX idx_candidates_token ON candidates(token);

-- 候補者ステータス検索
CREATE INDEX idx_candidates_status ON candidates(status);

-- 回答検索（候補者・問題）
CREATE INDEX idx_submissions_candidate_problem ON submissions(candidate_id, problem_id);

-- アクティビティログ検索
CREATE INDEX idx_activity_logs_candidate ON activity_logs(candidate_id, created_at DESC);

-- テストケース検索
CREATE INDEX idx_test_cases_problem ON test_cases(problem_id, order_index);
```

---

## Error Handling

### Error Strategy
- ユーザーエラー（4xx）: 入力検証エラーはフィールドレベルで表示
- システムエラー（5xx）: トースト通知でエラー表示、自動リトライ
- ビジネスロジックエラー: 具体的なガイダンスを表示

### Error Categories and Responses

**候補者向け**:
- 無効トークン → 「このURLは無効です。管理者にお問い合わせください。」
- 時間切れ → 自動提出後、完了画面へ遷移
- 保存失敗 → 「保存に失敗しました。手動で保存してください。」トースト表示

**管理者向け**:
- 認証失敗 → ログイン画面へリダイレクト
- 採点保存失敗 → 「保存に失敗しました。再試行してください。」トースト表示

### Monitoring
- Supabaseダッシュボードでエラーログ監視
- フロントエンドエラーはconsole.errorでログ出力

---

## Testing Strategy

### Unit Tests
- TokenService: トークン生成、検証ロジック
- SubmissionService: 保存、提出ロジック
- ScoringService: スコア計算、バリデーション
- Timer hooks: カウントダウンロジック

### Integration Tests
- トークン認証フロー（有効、無効、期限切れ）
- 自動保存フロー
- 提出フロー
- 管理者CRUD操作

### E2E Tests
- 候補者: テスト開始→解答→提出の一連フロー
- 管理者: 候補者招待→採点→結果閲覧のフロー

### Performance Tests
- 100同時接続での自動保存負荷
- 大量候補者一覧のページネーション

---

## Security Considerations

- **トークン認証**: UUID v4で推測困難なトークン生成、有効期限設定
- **管理者認証**: Supabase Authによるセッション管理
- **データ保護**: Supabase RLS（Row Level Security）でアクセス制御
- **HTTPS**: 本番環境ではHTTPS必須
- **不正検知**: タブ離脱・コピペ操作のログ記録

---

## Performance & Scalability

- **同時接続**: Supabase Realtimeのコネクションプール活用
- **自動保存**: 30秒間隔、debounceで負荷軽減
- **コードエディタ**: Monaco Editorの動的インポートで初回読み込み最適化
- **データベース**: 適切なインデックス設定、ページネーション
