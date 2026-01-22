# Design Document

## Overview

**Purpose**: 本機能は候補者管理システムの3つのUX課題を解決し、管理者と受験者双方の体験を改善する。

**Users**:
- 管理者: 候補者の基本属性（年齢・性別）を常に確認でき、重複登録を防止できる
- 受験者: ページ離脱後も正確な残り時間を把握してテストに臨める

**Impact**: 既存の候補者詳細画面、候補者登録フロー、テスト画面のタイマー機能を改修する。

### Goals

- 候補者詳細画面で年齢・性別を常に表示（未入力の場合は「-」表示）
- 候補者登録時にメールアドレス重複を検出し警告表示
- テスト画面のタイマーがページ再訪問時にサーバー側の正確な残り時間を反映

### Non-Goals

- 年齢・性別の入力必須化（任意入力のまま維持）
- 重複メールアドレスの完全ブロック（警告のみ、強制登録は将来検討）
- オフライン時のタイマー同期（ネットワーク接続前提）

## Architecture

### Existing Architecture Analysis

現在のシステムは以下のパターンで構成されている：

- **候補者詳細画面** (`candidate-detail-client.tsx`): 年齢・性別を `{candidate.age && ...}` で条件付き表示しているため、nullの場合は非表示となる
- **候補者登録API** (`/api/admin/candidates`): メールアドレスの重複チェックなし
- **テストタイマー** (`exam-client.tsx`): クライアント側の `setInterval` でカウントダウン。`session.remainingSeconds` は初期ロード時のみ使用され、ページ離脱中は経過しない

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph Frontend
        CandidateDetail[候補者詳細画面]
        InviteDialog[招待ダイアログ]
        CsvImport[CSVインポート]
        ExamClient[テスト画面]
    end

    subgraph API
        CandidatesAPI[candidates API]
        ImportAPI[import API]
        TestAPI[test API]
    end

    subgraph Services
        TokenService[token-service]
    end

    subgraph Database
        CandidatesTable[(candidates)]
    end

    CandidateDetail --> CandidatesAPI
    InviteDialog --> CandidatesAPI
    CsvImport --> ImportAPI
    ExamClient --> TestAPI

    CandidatesAPI --> CandidatesTable
    ImportAPI --> CandidatesTable
    TestAPI --> TokenService
    TokenService --> CandidatesTable
```

**Architecture Integration**:
- Selected pattern: 既存のNext.js App Router + API Routes構成を維持
- Domain boundaries: フロントエンド表示ロジックの修正とAPI検証ロジックの追加
- Existing patterns preserved: クライアントコンポーネント、Server Actions、Drizzle ORM
- New components rationale: 新規コンポーネントは不要。既存コンポーネントの修正で対応
- Steering compliance: TypeScript strict mode、shadcn/ui使用継続

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Frontend | React 18 + Next.js 16 | UI表示・インタラクション | 既存 |
| Backend | Next.js API Routes | 重複チェック・残り時間計算 | 既存 |
| Data | Drizzle ORM + PostgreSQL | 候補者データ取得・検索 | 既存 |

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1 | 年齢フィールドを常に表示 | CandidateDetailClient | - | - |
| 1.2 | 性別フィールドを常に表示 | CandidateDetailClient | - | - |
| 1.3 | 年齢未設定時は「-」表示 | CandidateDetailClient | - | - |
| 1.4 | 性別未設定時は「-」表示 | CandidateDetailClient | - | - |
| 1.5 | 入力済みの値を表示 | CandidateDetailClient | - | - |
| 2.1 | メールアドレス重複チェック | InviteDialog, CsvImportDialog | CheckDuplicateAPI | 重複チェックフロー |
| 2.2 | 重複時に警告表示 | InviteDialog, CsvImportDialog | - | - |
| 2.3 | 既存候補者名を警告に含める | InviteDialog | CheckDuplicateAPI | - |
| 2.4 | 重複時は登録ボタン無効化 | InviteDialog | - | - |
| 2.5 | 強制登録オプション | - | - | 将来検討（Non-Goals） |
| 2.6 | CSVインポート時も重複チェック | CsvImportDialog, ImportAPI | - | - |
| 3.1 | 戻った時に正確な残り時間表示 | ExamClient | TestAPI | タイマー同期フロー |
| 3.2 | 実際の経過時間で残り時間計算 | TokenService | - | - |
| 3.3 | サーバー側で時間追跡 | TokenService | - | - |
| 3.4 | 制限時間超過時は自動提出 | ExamClient | TestAPI | - |
| 3.5 | クライアント・サーバー同期保証 | ExamClient | TestAPI | - |
| 3.6 | ページ再レンダリング時に最新時間取得 | ExamClient | TestAPI | - |

## System Flows

### 重複チェックフロー

```mermaid
sequenceDiagram
    participant User as 管理者
    participant Dialog as 招待ダイアログ
    participant API as candidates API
    participant DB as Database

    User->>Dialog: メールアドレス入力
    Dialog->>Dialog: デバウンス (500ms)
    Dialog->>API: GET /api/admin/candidates/check-duplicate?email=xxx
    API->>DB: SELECT name FROM candidates WHERE email = ?
    alt 重複あり
        DB-->>API: 既存候補者名を返却
        API-->>Dialog: { duplicate: true, existingName: "山田太郎" }
        Dialog-->>User: 警告表示・登録ボタン無効化
    else 重複なし
        DB-->>API: null
        API-->>Dialog: { duplicate: false }
        Dialog-->>User: 登録可能状態
    end
```

### タイマー同期フロー

```mermaid
sequenceDiagram
    participant User as 受験者
    participant Client as ExamClient
    participant API as test API
    participant Service as TokenService
    participant DB as Database

    User->>Client: ページ再訪問
    Client->>API: GET /api/test/[token]/session
    API->>Service: getTestSession(token)
    Service->>DB: SELECT startedAt FROM candidates
    Service->>Service: remainingSeconds = 6000 - 経過秒数
    Service-->>API: TestSession
    API-->>Client: { remainingSeconds: xxx }
    Client->>Client: タイマー同期更新

    alt 残り時間 <= 0
        Client->>API: POST /api/test/[token]/submit
        API->>Service: processExpiredCandidate
        Service->>DB: UPDATE status = 'submitted'
    end
```

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------------|--------|--------------|------------------|-----------|
| CandidateDetailClient | UI | 候補者詳細の基本情報表示改善 | 1.1, 1.2, 1.3, 1.4, 1.5 | candidates API (P0) | - |
| InviteDialog | UI | 新規候補者招待時の重複警告 | 2.1, 2.2, 2.3, 2.4 | CheckDuplicateAPI (P0) | - |
| CsvImportDialog | UI | CSVインポート時の重複チェック | 2.6 | ImportAPI (P0) | - |
| ExamClient | UI | テスト画面のタイマー同期 | 3.1, 3.4, 3.5, 3.6 | SessionAPI (P0) | - |
| CheckDuplicateAPI | API | メールアドレス重複検証 | 2.1, 2.3 | Database (P0) | API |
| ImportAPI | API | CSVインポート重複検証強化 | 2.6 | Database (P0) | API |
| SessionAPI | API | テストセッション情報取得 | 3.1, 3.2, 3.3 | TokenService (P0) | API |
| TokenService | Service | 残り時間計算 | 3.2, 3.3 | Database (P0) | Service |

### UI Layer

#### CandidateDetailClient

| Field | Detail |
|-------|--------|
| Intent | 候補者詳細画面の基本情報カードで年齢・性別を常時表示 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5 |

**Responsibilities & Constraints**
- 年齢・性別フィールドを条件付き表示から常時表示に変更
- null値の場合は「-」を表示
- 既存のレイアウト・スタイルを維持

**Implementation Notes**
- 現在の `{candidate.age && ...}` パターンを削除
- `candidate.age ?? "-"` パターンで常時表示
- `getGenderLabel` 関数を拡張してnull対応

#### InviteDialog（candidates-client.tsx内）

| Field | Detail |
|-------|--------|
| Intent | メールアドレス入力時にリアルタイム重複チェックと警告表示 |
| Requirements | 2.1, 2.2, 2.3, 2.4 |

**Responsibilities & Constraints**
- メールアドレス入力のデバウンス（500ms）
- 重複検出時は警告メッセージ表示
- 重複時は登録ボタンを無効化
- 既存候補者名を警告メッセージに含める

**Dependencies**
- Outbound: CheckDuplicateAPI — 重複チェック (P0)

**State Management**
- `duplicateWarning: { isDuplicate: boolean; existingName: string | null }`
- `isCheckingDuplicate: boolean`

**Implementation Notes**
- `useEffect` でメールアドレス変更を監視
- `useDeferredValue` または自前デバウンスで API 呼び出し制御

#### ExamClient

| Field | Detail |
|-------|--------|
| Intent | ページ再訪問時にサーバーから最新の残り時間を取得してタイマー同期 |
| Requirements | 3.1, 3.4, 3.5, 3.6 |

**Responsibilities & Constraints**
- ページフォーカス時にセッション情報を再取得
- サーバーの `remainingSeconds` でタイマーを同期
- 残り時間が0以下の場合は自動提出処理を実行

**Dependencies**
- Outbound: SessionAPI — セッション情報取得 (P0)

**State Management**
- 既存の `remainingSeconds` ステートをサーバー値で更新

**Implementation Notes**
- `visibilitychange` イベントで同期トリガー
- `document.hidden` が `false` になった時点でAPI呼び出し
- 既存の `logActivity` と同じタイミングで同期可能

### API Layer

#### CheckDuplicateAPI

| Field | Detail |
|-------|--------|
| Intent | メールアドレスの重複存在チェック |
| Requirements | 2.1, 2.3 |

**Contracts**: API [x]

##### API Contract

| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| GET | /api/admin/candidates/check-duplicate | `?email=string` | `{ duplicate: boolean, existingName?: string }` | 400 |

**Implementation Notes**
- クエリパラメータでメールアドレスを受け取り
- 存在チェックのみ（認証必要）
- 見つかった場合は候補者名も返却

#### SessionAPI（既存test/[token]/session拡張）

| Field | Detail |
|-------|--------|
| Intent | テストセッションの最新残り時間を取得 |
| Requirements | 3.1, 3.2, 3.3 |

**Contracts**: API [x]

##### API Contract

| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| GET | /api/test/[token]/session | - | `TestSession` | 401, 404 |

**Implementation Notes**
- 既存の `getTestSession` を利用
- `remainingSeconds` はサーバー側で計算済み
- キャッシュ無効化ヘッダー設定

### Service Layer

#### TokenService（既存拡張）

| Field | Detail |
|-------|--------|
| Intent | テスト開始時刻からの正確な残り時間計算 |
| Requirements | 3.2, 3.3 |

**Responsibilities & Constraints**
- `createTestSession` 関数で `remainingSeconds` を計算（既存実装）
- `TEST_DURATION_SECONDS - 経過秒数` の計算ロジックは既に正確

**Implementation Notes**
- 既存実装で要件を満たしている
- フロントエンド側の同期処理追加のみで対応可能

## Data Models

### Domain Model

本機能では既存のデータモデルを変更しない。

- **Candidate Entity**: 既存の `age`, `gender`, `email`, `startedAt` フィールドを利用
- **Business Rules**: メールアドレス重複は警告のみ（制約は追加しない）

## Error Handling

### Error Categories and Responses

**User Errors (4xx)**
- 重複チェックAPI: 不正なメールアドレス形式 → 400 Bad Request
- セッションAPI: 無効なトークン → 401 Unauthorized

**System Errors (5xx)**
- データベース接続エラー → 500 Internal Server Error（既存エラーハンドリング）

### Monitoring

- 重複チェックAPIの呼び出し頻度を監視（デバウンスが機能しているか確認）
- タイマー同期の成功/失敗率を監視

## Testing Strategy

### Unit Tests
- `getGenderLabel` 関数のnull対応テスト
- デバウンスロジックのテスト
- `remainingSeconds` 計算ロジック（既存テスト確認）

### Integration Tests
- 重複チェックAPI: 重複あり/なしのレスポンス確認
- セッションAPI: 残り時間の正確性確認

### E2E Tests
- 候補者詳細画面: 年齢・性別の常時表示確認
- 招待ダイアログ: 重複警告表示・ボタン無効化確認
- テスト画面: ページ離脱→復帰時のタイマー同期確認
