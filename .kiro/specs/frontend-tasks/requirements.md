# 担当者B: フロントエンド・UIタスク仕様書

## 概要
採用テストシステムのフロントエンド機能を実装する。

---

## タスク1: 分析画面の実装（優先度: 高）

### 目的
候補者のスコア分析・可視化機能を実装する。

### 現状
`app/(protected)/recruitment/analytics/page.tsx` は「Phase 3で実装予定」のプレースホルダーのみ。

### 技術選定
- **Recharts**（推奨）: https://recharts.org/
  - インストール: `pnpm add recharts`
  - Next.js App Routerとの相性が良い

### 実装内容

#### 1-1. データ取得API
```typescript
// app/api/admin/analytics/route.ts
GET /api/admin/analytics
Response: {
  totalCandidates: number,
  submittedCount: number,
  averageScore: number,
  medianScore: number,
  standardDeviation: number,
  scoreDistribution: { range: string, count: number }[],
  problemStats: { problemId: string, title: string, avgScore: number, maxScore: number }[],
  candidateScores: { name: string, totalScore: number, scores: Record<string, number> }[]
}
```

#### 1-2. 分析画面コンポーネント
```typescript
// app/(protected)/recruitment/analytics/analytics-client.tsx
- スコア分布ヒストグラム（Recharts BarChart）
- 問題別平均スコア（Recharts BarChart）
- 候補者比較レーダーチャート（Recharts RadarChart）
- 統計サマリーカード
```

#### 1-3. UI構成
```
┌────────────────────────────────────────────────┐
│ 分析                                            │
├────────────────────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────┐│
│ │ 受験者数 │ │ 平均点   │ │ 中央値   │ │ 標準 ││
│ │   15人   │ │ 720点    │ │ 680点    │ │ 偏差 ││
│ └──────────┘ └──────────┘ └──────────┘ └──────┘│
├────────────────────────────────────────────────┤
│ ┌─────────────────────┐ ┌────────────────────┐ │
│ │ スコア分布          │ │ 問題別正答率       │ │
│ │ [ヒストグラム]      │ │ [棒グラフ]         │ │
│ └─────────────────────┘ └────────────────────┘ │
│ ┌─────────────────────┐ ┌────────────────────┐ │
│ │ 候補者比較          │ │ 詳細テーブル       │ │
│ │ [レーダーチャート]  │ │ [ソート可能]       │ │
│ └─────────────────────┘ └────────────────────┘ │
└────────────────────────────────────────────────┘
```

### 対象ファイル
- `app/api/admin/analytics/route.ts`（新規）
- `app/(protected)/recruitment/analytics/page.tsx`（修正）
- `app/(protected)/recruitment/analytics/analytics-client.tsx`（新規）

### 完了条件
- スコア分布がヒストグラムで表示される
- 問題別の平均スコアが棒グラフで表示される
- 統計情報（平均、中央値、標準偏差）が表示される
- 候補者比較がレーダーチャートで表示される（オプション）

---

## タスク2: 問題管理UIの改善（優先度: 中）

### 目的
問題の編集・プレビュー機能を追加する。

### 現状
- `app/(protected)/recruitment/problems/page.tsx`: 一覧表示のみ
- `app/(protected)/recruitment/problems/[id]/page.tsx`: 詳細表示のみ（編集不可）

### 実装内容

#### 2-1. 問題編集API
```typescript
// app/api/admin/problems/[id]/route.ts
PUT /api/admin/problems/[id]
Request: {
  title?: string,
  description?: string,
  constraints?: string,
  inputFormat?: string,
  outputFormat?: string,
  examples?: { input: string, output: string, explanation?: string }[],
  points?: number,
  isActive?: boolean
}
```

#### 2-2. 問題編集画面
```typescript
// app/(protected)/recruitment/problems/[id]/edit/page.tsx
// app/(protected)/recruitment/problems/[id]/edit/problem-edit-client.tsx
- 各フィールドの編集フォーム
- Markdownプレビュー（問題文）
- 入出力例の追加・削除
- 保存・キャンセルボタン
```

#### 2-3. テストケース編集
```typescript
// app/api/admin/problems/[id]/test-cases/route.ts
GET/POST/PUT/DELETE
- テストケースの追加・編集・削除
- CSVインポート機能（オプション）
```

#### 2-4. UI構成
```
┌────────────────────────────────────────────────┐
│ 問題A: 配信視聴者カウント [編集]               │
├────────────────────────────────────────────────┤
│ タブ: [基本情報] [入出力例] [テストケース]     │
├────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────┐│
│ │ タイトル: [________________]                ││
│ │ 配点:     [100] 点                          ││
│ │ ステータス: [有効 ▼]                        ││
│ ├─────────────────────────────────────────────┤│
│ │ 問題文 (Markdown):                          ││
│ │ ┌───────────────┐ ┌───────────────┐         ││
│ │ │ 編集          │ │ プレビュー    │         ││
│ │ └───────────────┘ └───────────────┘         ││
│ └─────────────────────────────────────────────┘│
│                          [キャンセル] [保存]   │
└────────────────────────────────────────────────┘
```

### 対象ファイル
- `app/api/admin/problems/[id]/route.ts`（新規）
- `app/api/admin/problems/[id]/test-cases/route.ts`（新規）
- `app/(protected)/recruitment/problems/[id]/page.tsx`（修正: 編集ボタン追加）
- `app/(protected)/recruitment/problems/[id]/edit/page.tsx`（新規）
- `app/(protected)/recruitment/problems/[id]/edit/problem-edit-client.tsx`（新規）

### 完了条件
- 問題詳細画面から編集画面に遷移できる
- 問題の基本情報が編集・保存できる
- 入出力例の追加・編集・削除ができる
- テストケースの編集ができる（オプション）

---

## タスク3: 候補者詳細画面の改善（優先度: 中）

### 目的
自動採点結果の表示と、採点UIの改善。

### 現状
`app/(protected)/recruitment/candidates/[id]/candidate-detail-client.tsx`:
- 手動スコア入力のみ
- 自動採点結果の表示なし

### 実装内容

#### 3-1. 自動採点結果表示
```typescript
// submissionsに auto_score, test_results が追加される（バックエンド担当）

// UIで表示する内容:
- 各問題の自動スコア
- テストケース別の結果（✓/✗）
- 実行時間、メモリ使用量
- エラーメッセージ（ある場合）
```

#### 3-2. 採点UIの改善
```typescript
// 追加する機能:
- 自動採点実行ボタン（バックエンドAPIを呼び出す）
- 自動スコアと手動スコアの比較表示
- 一括採点（全候補者の自動採点）へのリンク
```

#### 3-3. UI構成
```
┌────────────────────────────────────────────────┐
│ 採点                                           │
│ 合計: 720 / 1100 点                            │
├────────────────────────────────────────────────┤
│ 問題A                                          │
│ 自動: 80点  手動: [100] / 100点                │
│ テストケース: ✓✓✓✗✗ (3/5)                      │
│ [詳細を表示]                                   │
├────────────────────────────────────────────────┤
│ 問題B                                          │
│ 自動: 100点  手動: [100] / 100点               │
│ テストケース: ✓✓✓✓✓ (5/5)                      │
├────────────────────────────────────────────────┤
│                    [自動採点を実行] [保存]     │
└────────────────────────────────────────────────┘
```

### 対象ファイル
- `app/(protected)/recruitment/candidates/[id]/candidate-detail-client.tsx`（修正）

### 完了条件
- 自動採点結果が表示される
- テストケース別の結果が確認できる
- 自動採点実行ボタンが機能する

---

## タスク4: テスト画面のUI改善（優先度: 低）

### 目的
候補者向けテスト画面の使いやすさを向上させる。

### 現状
- 基本的なコードエディタとタイマーは実装済み
- 問題文の表示は基本的なもの

### 実装内容

#### 4-1. タイマー表示の改善
```typescript
// app/(test)/test/[token]/exam/exam-client.tsx
- 残り時間が10分以下で警告色に変更
- 残り時間が5分以下でアラート表示
- 残り時間が0になったら自動提出（バックエンド連携）
```

#### 4-2. 問題文表示の改善
```typescript
// 改善内容:
- Markdownレンダリングの改善
- 数式表示対応（KaTeX）- オプション
- コードブロックのシンタックスハイライト
- 制約・入出力形式の見やすい表示
```

#### 4-3. コードエディタの改善
```typescript
// 改善内容:
- フォントサイズ変更機能
- テーマ切り替え（ダーク/ライト）
- キーバインド設定（VS Code/Vim/Emacs）- オプション
- 自動保存インジケーター
```

#### 4-4. UI構成
```
┌────────────────────────────────────────────────┐
│ 問題A: 配信視聴者カウント    残り時間: 45:30   │
├─────────────────────────┬──────────────────────┤
│ 問題文                  │ コードエディタ       │
│ ┌─────────────────────┐ │ ┌──────────────────┐ │
│ │ 制約                │ │ │ Python ▼         │ │
│ │ ・1 ≤ N ≤ 100      │ │ │                  │ │
│ │                     │ │ │ def solve():     │ │
│ │ 入力形式            │ │ │     n = int(...) │ │
│ │ N                   │ │ │     ...          │ │
│ │ A₁ A₂ ... Aₙ       │ │ │                  │ │
│ │                     │ │ │                  │ │
│ │ 出力形式            │ │ │                  │ │
│ │ 答えを出力          │ │ │                  │ │
│ └─────────────────────┘ │ └──────────────────┘ │
│ 入出力例:               │ 自動保存: 保存済み   │
│ 入力: 5                 │ [実行] [提出]        │
│ 出力: 10                │                      │
└─────────────────────────┴──────────────────────┘
```

### 対象ファイル
- `app/(test)/test/[token]/exam/exam-client.tsx`（修正）
- `app/(test)/test/[token]/exam/problem-panel.tsx`（新規または修正）
- `app/(test)/test/[token]/exam/code-editor.tsx`（新規または修正）

### 完了条件
- タイマーが視覚的に警告を表示する
- 問題文が見やすく表示される
- コードエディタの基本的な設定変更ができる

---

## 実装順序

```
1. 分析画面の実装 ← まずこれから（独立して進められる）
   ↓
2. 問題管理UIの改善（並行可能）
   ↓
3. 候補者詳細画面の改善（バックエンドの自動採点完了後）
   ↓
4. テスト画面のUI改善
```

---

## 既存コンポーネント

利用可能なshadcn/uiコンポーネント（`components/ui/`）:
- Card, CardHeader, CardTitle, CardContent
- Badge
- Button
- Input, Label
- Tabs, TabsList, TabsTrigger, TabsContent
- Table, TableHeader, TableBody, TableRow, TableCell
- AlertDialog
- ScrollArea
- Alert

## 参考ファイル

- 既存分析画面: `app/(protected)/recruitment/analytics/page.tsx`
- 既存問題一覧: `app/(protected)/recruitment/problems/page.tsx`
- 既存問題詳細: `app/(protected)/recruitment/problems/[id]/page.tsx`
- 既存候補者詳細: `app/(protected)/recruitment/candidates/[id]/candidate-detail-client.tsx`
- DBスキーマ: `db/schema.ts`
- UIコンポーネント: `components/ui/`

## 追加パッケージ

```bash
# グラフライブラリ
pnpm add recharts

# Markdownレンダリング（オプション）
pnpm add react-markdown remark-gfm

# 数式表示（オプション）
pnpm add katex react-katex
```
