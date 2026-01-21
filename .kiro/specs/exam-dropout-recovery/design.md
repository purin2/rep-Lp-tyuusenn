# Technical Design Document

## Overview

受験者が離脱した場合でも、サーバー側で時間切れを検知して自動提出状態に変更する機能を実装する。遅延評価方式（Lazy Evaluation）を採用し、管理者や受験者がアクセスしたタイミングで時間切れを検出・処理する。

## Architecture

### データモデル変更

#### candidates テーブル

新規カラム追加:
```sql
autoSubmitted BOOLEAN NOT NULL DEFAULT false
```

このフラグにより、手動提出と自動提出を区別する。

### 新規サービス関数

#### `lib/services/token-service.ts`

```typescript
/**
 * 時間切れの候補者を自動提出状態に変更
 * @returns 自動提出された候補者のID配列
 */
export async function processExpiredCandidates(): Promise<string[]>

/**
 * 特定の候補者が時間切れの場合、自動提出処理を実行
 * @returns 自動提出されたかどうか
 */
export async function processExpiredCandidate(candidateId: string): Promise<boolean>

/**
 * 候補者が時間切れかどうかを判定
 */
export function isExpired(candidate: Candidate): boolean
```

### 処理フロー

```
┌─────────────────────────────────────────────────────────────┐
│                    自動提出処理フロー                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐                                           │
│  │ 管理者が      │                                           │
│  │ 一覧画面を開く │                                           │
│  └──────┬───────┘                                           │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────────────────────────────┐                   │
│  │ GET /api/admin/candidates            │                   │
│  │ → processExpiredCandidates() を実行   │                   │
│  └──────┬───────────────────────────────┘                   │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────────────────────────────┐                   │
│  │ in_progress かつ                      │                   │
│  │ startedAt + 100分 < 現在時刻          │                   │
│  │ の候補者を検索                         │                   │
│  └──────┬───────────────────────────────┘                   │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────────────────────────────┐                   │
│  │ status = 'submitted'                 │                   │
│  │ submittedAt = startedAt + 100分       │                   │
│  │ autoSubmitted = true                  │                   │
│  │ に更新                                │                   │
│  └──────────────────────────────────────┘                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Components

### 1. データベーススキーマ変更

**ファイル:** `db/schema.ts`

```typescript
export const candidates = pgTable(
  "candidates",
  {
    // ... existing fields
    autoSubmitted: boolean("auto_submitted").notNull().default(false),
  },
  // ...
);
```

**マイグレーション:** `drizzle-kit generate` で生成

### 2. サービス層の拡張

**ファイル:** `lib/services/token-service.ts`

追加する関数:

1. `isExpired(candidate: Candidate): boolean`
   - startedAt が null でない
   - status が 'in_progress'
   - startedAt + TEST_DURATION_SECONDS < 現在時刻

2. `processExpiredCandidate(candidateId: string): Promise<boolean>`
   - 単一候補者の時間切れ処理
   - 時間切れの場合、submitted に更新し true を返す

3. `processExpiredCandidates(): Promise<string[]>`
   - 全ての時間切れ候補者を処理
   - 更新された候補者IDの配列を返す

### 3. API エンドポイントの修正

**ファイル:** `app/api/admin/candidates/route.ts`

GET ハンドラの先頭で `processExpiredCandidates()` を呼び出す:

```typescript
export async function GET(request: Request) {
  const auth = await requireAdminAuth();
  if (!auth.authorized) return auth.response;

  // 時間切れ候補者の自動提出処理
  await processExpiredCandidates();

  // ... existing code
}
```

**ファイル:** `app/api/admin/candidates/[id]/route.ts`

GET ハンドラで該当候補者の時間切れ処理:

```typescript
export async function GET(request, { params }) {
  // ... auth check

  // 該当候補者の時間切れ処理
  await processExpiredCandidate(id);

  // ... existing code
}
```

### 4. 受験者ページの修正

**ファイル:** `app/(test)/test/[token]/page.tsx`

時間切れ後のアクセス時に自動提出処理を実行:

```typescript
// 時間切れチェックと自動提出
if (candidate.status === "in_progress" && isExpired(candidate)) {
  await processExpiredCandidate(candidate.id);
  redirect(`/test/${token}/complete`);
}
```

### 5. UI表示の修正

**ファイル:** `app/(protected)/recruitment/candidates/[id]/candidate-detail-client.tsx`

自動提出ラベルを表示:

```tsx
{candidate.autoSubmitted && (
  <Badge variant="outline" className="ml-2">自動提出</Badge>
)}
```

**ファイル:** `app/(protected)/recruitment/candidates/candidates-client.tsx`

一覧にも自動提出アイコンを表示（任意）:

```tsx
<TableCell>
  <StatusBadge status={candidate.status} />
  {candidate.autoSubmitted && (
    <span className="ml-1 text-xs text-muted-foreground">(自動)</span>
  )}
</TableCell>
```

## Data Flow

### 候補者一覧取得時

```
Client                    API                     Service                  DB
  │                        │                        │                       │
  │─GET /candidates───────▶│                        │                       │
  │                        │─processExpiredCandidates()───────────────────▶│
  │                        │                        │◀───expired candidates─│
  │                        │                        │                       │
  │                        │                        │─UPDATE (batch)───────▶│
  │                        │◀───────────────────────│                       │
  │                        │                        │                       │
  │                        │─SELECT candidates─────────────────────────────▶│
  │◀───candidates list─────│◀──────────────────────────────────────────────│
```

### 候補者詳細取得時

```
Client                    API                     Service                  DB
  │                        │                        │                       │
  │─GET /candidates/:id───▶│                        │                       │
  │                        │─processExpiredCandidate(id)──────────────────▶│
  │                        │                        │◀────candidate─────────│
  │                        │                        │                       │
  │                        │                        │ [if expired]          │
  │                        │                        │─UPDATE────────────────▶│
  │                        │◀───────────────────────│                       │
  │                        │                        │                       │
  │                        │─SELECT candidate detail──────────────────────▶│
  │◀───candidate detail────│◀──────────────────────────────────────────────│
```

## Error Handling

### データベース更新エラー

- 自動提出処理でエラーが発生した場合、ログに記録して処理を継続
- メインのAPI レスポンスには影響を与えない

```typescript
try {
  await processExpiredCandidates();
} catch (error) {
  console.error("Failed to process expired candidates:", error);
  // 処理を継続
}
```

### 並行処理

- 複数のリクエストが同時に自動提出処理を実行する可能性がある
- べき等性を保証するため、既に submitted の候補者は更新しない

## Performance Considerations

### インデックス

既存のインデックス `idx_candidates_status` を活用:
- status = 'in_progress' のフィルタリングに使用

### クエリ最適化

バッチ更新で複数候補者を一度に処理:

```typescript
await db.update(candidates)
  .set({
    status: "submitted",
    autoSubmitted: true,
    submittedAt: sql`started_at + interval '100 minutes'`
  })
  .where(
    and(
      eq(candidates.status, "in_progress"),
      isNotNull(candidates.startedAt),
      lt(
        sql`${candidates.startedAt} + interval '100 minutes'`,
        sql`now()`
      )
    )
  );
```

## Testing Strategy

### ユニットテスト

1. `isExpired()` 関数のテスト
   - 時間切れケース
   - 時間内ケース
   - 未開始ケース

2. `processExpiredCandidate()` のテスト
   - 時間切れ候補者の更新確認
   - 既に提出済みの場合は更新しないこと

### 統合テスト

1. API エンドポイントのテスト
   - 一覧取得時に自動提出が実行されること
   - 詳細取得時に自動提出が実行されること

2. E2E テスト
   - 時間切れ後にテストページにアクセスした場合のリダイレクト確認

## Security Considerations

- 自動提出処理は管理者API および受験者アクセス時にのみ実行
- 外部から直接トリガーする手段は提供しない
- 管理者権限チェック後に処理を実行

## Requirements Mapping

| Requirement | Design Component |
|-------------|------------------|
| 1.1 | processExpiredCandidates(), processExpiredCandidate() |
| 1.2 | UPDATE 時に submittedAt = startedAt + 100分 |
| 1.3 | autoSubmitted フラグ |
| 1.4 | candidate-detail-client.tsx の Badge 表示 |
| 2.1 | GET /api/admin/candidates での processExpiredCandidates() |
| 2.2 | GET /api/admin/candidates/[id] での processExpiredCandidate() |
| 2.3 | test/[token]/page.tsx での時間切れ判定とリダイレクト |
