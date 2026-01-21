# 担当者A: バックエンド・データタスク仕様書

## 概要
採用テストシステムのバックエンド機能を実装する。

---

## タスク1: 問題データ更新（優先度: 高）

### 目的
現在のシードデータ（配列の合計、文字列の反転など）を、要件定義書の問題A〜Gに更新する。

### 要件定義書の問題一覧

| 問題 | タイトル | 難易度 | 配点 |
|------|---------|--------|------|
| A | 配信視聴者カウント | 簡単 | 100点 |
| B | ランレングス圧縮の復元 | 簡単 | 100点 |
| C | 二重回文数の総和 | 中程度 | 150点 |
| D | 基地局の電波強度最小化 | 中程度 | 150点 |
| E | 剰余条件を満たす組の数 | 難しい | 200点 |
| F | 木上の K ステップ移動 | 難しい | 200点 |
| G | 特急列車の最小運賃 | 難しい | 200点 |

### 作業内容
1. `/Users/marukosuzu/採用テストシステム要件定義書.pdf` を読み、各問題の詳細を確認
2. `db/seed-problems.ts` を更新
   - 問題文（description）
   - 制約（constraints）
   - 入力形式（inputFormat）
   - 出力形式（outputFormat）
   - 入出力例（examples）
   - テストケース（testCasesData）
3. `pnpm db:seed-problems` で再シード

### 対象ファイル
- `db/seed-problems.ts`

### 完了条件
- 7問すべてが要件定義書通りの内容になっている
- `pnpm db:seed-problems` が成功する
- 管理画面の「問題管理」で正しく表示される

---

## タスク2: 自動採点機能（優先度: 中）

### 目的
候補者が提出したコードを自動実行し、テストケースに対してスコアを算出する。

### 技術選定
- **Judge0 API**（推奨）: https://judge0.com/
  - または **Piston API**: https://github.com/engineer-man/piston

### 実装内容

#### 2-1. Judge0 API連携サービス
```typescript
// lib/services/judge-service.ts
- submitCode(code: string, language: string, input: string): Promise<ExecutionResult>
- getLanguageId(language: string): number
- mapStatus(status: number): "accepted" | "wrong_answer" | "time_limit" | "runtime_error"
```

#### 2-2. 自動採点ロジック
```typescript
// lib/services/auto-scoring-service.ts
- runTestCases(submissionId: string): Promise<AutoScoreResult>
- calculateScore(results: TestCaseResult[]): number
```

#### 2-3. API エンドポイント
```typescript
// app/api/admin/candidates/[id]/auto-score/route.ts
POST /api/admin/candidates/[id]/auto-score
- 指定候補者の全回答を自動採点
- submissions.auto_score を更新
```

### 対象ファイル（新規作成）
- `lib/services/judge-service.ts`
- `lib/services/auto-scoring-service.ts`
- `app/api/admin/candidates/[id]/auto-score/route.ts`

### 環境変数（追加）
```
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_api_key
```

### 完了条件
- 候補者の回答を自動実行できる
- テストケースの正誤判定ができる
- `submissions.auto_score` に自動スコアが保存される

---

## タスク3: 候補者招待機能（優先度: 中）

### 目的
管理者が候補者を招待し、テスト用URLを発行できるようにする。

### 実装内容

#### 3-1. 候補者作成API（既存の拡張）
```typescript
// app/api/admin/candidates/route.ts
POST /api/admin/candidates
Request: { name: string, email: string, sendEmail?: boolean }
Response: { id, token, testUrl }
```

#### 3-2. メール送信サービス（オプション）
```typescript
// lib/services/email-service.ts
- sendInvitation(candidate: Candidate): Promise<void>
```

技術選定:
- **Resend**（推奨）: https://resend.com/
- または **Supabase Edge Functions + SMTP**

#### 3-3. 招待メールテンプレート
```
件名: 【採用テスト】プログラミングテストのご案内

{候補者名} 様

採用テストへのご参加ありがとうございます。
以下のURLからテストを開始してください。

テストURL: {testUrl}
制限時間: 100分
問題数: 7問

※ このURLは1回限り有効です
※ AIの使用は許可されています
```

### 対象ファイル
- `app/api/admin/candidates/route.ts`（修正）
- `lib/services/email-service.ts`（新規）

### 環境変数（追加）
```
RESEND_API_KEY=your_api_key
EMAIL_FROM=noreply@example.com
```

### 完了条件
- 候補者作成時にテストURLが生成される
- （オプション）メール送信ができる

---

## タスク4: 制限時間超過の自動提出（優先度: 低）

### 目的
100分経過時に自動的にテストを提出する。

### 実装内容

#### 4-1. フロントエンド（タイマー終了時）
```typescript
// app/(test)/test/[token]/exam/exam-client.tsx
- タイマーが0になったら自動で submit API を呼び出す
- 確認ダイアログなしで即座に提出
```

#### 4-2. バックエンド（バリデーション）
```typescript
// app/api/test/[token]/submit/route.ts
- 開始時刻から100分以上経過していたら強制提出扱い
- status を "submitted" に更新
```

### 対象ファイル
- `app/(test)/test/[token]/exam/exam-client.tsx`（修正）
- `app/api/test/[token]/submit/route.ts`（修正）

### 完了条件
- 100分経過で自動提出される
- 提出後は編集不可になる

---

## 実装順序

```
1. 問題データ更新 ← まずこれから
   ↓
2. 自動採点機能
   ↓
3. 候補者招待機能（並行可能）
   ↓
4. 制限時間超過の自動提出
```

---

## 参考ファイル

- 要件定義書: `/Users/marukosuzu/採用テストシステム要件定義書.pdf`
- 既存シード: `db/seed-problems.ts`
- DBスキーマ: `db/schema.ts`
- 既存サービス: `lib/services/`
