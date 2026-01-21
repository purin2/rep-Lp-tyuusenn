# 採用テストシステム 開発オンボーディングガイド

Linear・Git・Claude Codeを使った開発手法のガイドです。

---

## 対象者

- このプロジェクトに新しく参画するエンジニア
- Linear/Git/Claude Codeを使った開発フローを確認したい方

---

## プロジェクト概要

**採用テストシステム** - プログラミングスキルを評価するためのオンラインテストプラットフォーム

### 機能

| 機能 | 説明 |
|------|------|
| 管理者ダッシュボード | 候補者管理、問題管理、採点 |
| 候補者テスト画面 | 7問のプログラミング問題を100分で解答 |
| 自動採点 | Judge0 APIでコードを実行・採点 |
| 分析 | スコア分布、問題別正答率の可視化 |

### リンク

- **Linear プロジェクト**: https://linear.app/shipinc/project/採用テスト-2a4e3d0f40c1
- **GitHub リポジトリ**: https://github.com/ship-hq/code-test-ship

---

## 開発フロー

```
[1] Linear でタスク確認
    ↓
[2] ブランチ作成 (git checkout -b fix/SHIP-123-description)
    ↓
[3] Claude Code で開発
    ↓
[4] コミット & プッシュ
    ↓
[5] PR 作成 → /review-pr でセルフレビュー
    ↓
[6] レビュー承認 → マージ
    ↓
[7] Linear のステータス更新
```

---

## 環境構築

### 1. リポジトリをクローン

```bash
git clone https://github.com/ship-hq/code-test-ship.git
cd code-test-ship
```

### 2. 依存関係をインストール

```bash
pnpm install
```

### 3. 環境変数を設定

```bash
cp .env.example .env.local
# .env.local に Supabase の認証情報を設定
```

### 4. 開発サーバーを起動

```bash
pnpm dev
```

### 5. ローカルで確認

- 管理画面: http://localhost:3000/recruitment
- `SKIP_AUTH=true` で認証スキップ（開発モード）

---

## Claude Code の使い方

### 起動

```bash
cd ~/Desktop/code-test-ship
claude
```

### よく使うコマンド

| コマンド | 説明 |
|----------|------|
| `/help` | ヘルプを表示 |
| `/clear` | 会話履歴をクリア |
| `/compact` | 会話を要約して圧縮 |
| `/report-bug [説明]` | Linear にバグ報告を作成 |
| `/review-pr [URL]` | PR をレビュー |

### Kiro Spec コマンド（プロジェクト単位の開発）

| コマンド | 説明 |
|----------|------|
| `/kiro:spec-init "説明"` | 新しい仕様を初期化 |
| `/kiro:spec-requirements [名前]` | 要件定義を作成 |
| `/kiro:spec-design [名前]` | 技術設計を作成 |
| `/kiro:spec-tasks [名前]` | 実装タスクを生成 |
| `/kiro:spec-impl [名前]` | タスクを実装 |
| `/kiro:spec-status [名前]` | 進捗確認 |

### 効果的な依頼の仕方

```
❌ 悪い例: 「バグ直して」

✅ 良い例: 「SHIP-123 のバグを修正して。候補者一覧ページで
           ステータスフィルターが機能していない問題。
           フィルター選択しても全件表示されてしまう。」
```

---

## Git 操作

### ブランチ命名規則

```
[種類]/[イシューID]-[簡潔な説明]

例:
- fix/SHIP-123-filter-not-working
- feature/SHIP-124-add-export-csv
- refactor/SHIP-125-cleanup-api
```

### コミットメッセージ

```
[種類]: [変更内容]

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>
```

種類:
- `feat:` - 新機能
- `fix:` - バグ修正
- `refactor:` - リファクタリング
- `docs:` - ドキュメント
- `test:` - テスト
- `chore:` - その他

### 基本操作

```bash
# 最新を取得
git pull origin main

# ブランチ作成
git checkout -b fix/SHIP-123-description

# 変更をコミット
git add .
git commit -m "fix: 説明"

# プッシュ
git push origin fix/SHIP-123-description
```

---

## プロジェクト構成

```
code-test-ship/
├── app/                    # Next.js App Router
│   ├── (protected)/        # 認証必須ページ（管理画面）
│   │   └── recruitment/    # 採用テスト管理
│   ├── (test)/             # 候補者テスト画面
│   └── api/                # API エンドポイント
├── components/             # React コンポーネント
│   └── ui/                 # shadcn/ui コンポーネント
├── lib/                    # ユーティリティ・サービス
│   └── services/           # ビジネスロジック
├── db/                     # Drizzle ORM スキーマ
├── .kiro/                  # Kiro Spec 設定
│   ├── steering/           # プロジェクト知識
│   └── specs/              # 機能仕様書
└── docs/                   # ドキュメント
```

---

## 技術スタック

| カテゴリ | 技術 |
|----------|------|
| フレームワーク | Next.js 16 (App Router) |
| 言語 | TypeScript (strict mode) |
| スタイリング | Tailwind CSS + shadcn/ui |
| ORM | Drizzle ORM |
| データベース | PostgreSQL (Supabase) |
| 認証 | Supabase Auth |
| パッケージ管理 | pnpm |

---

## よく使うコマンド

```bash
# 開発
pnpm dev              # 開発サーバー起動
pnpm build            # ビルド
pnpm lint             # Lint 実行
pnpm typecheck        # 型チェック

# データベース
pnpm db:push          # スキーマをDBに反映
pnpm db:studio        # Drizzle Studio 起動
pnpm db:seed-problems # 問題データをシード
```

---

## 困ったとき

1. **Claude Code に聞く** - 大抵のことは答えてくれます
2. **このドキュメントを確認** - 基本はここに書いてあります
3. **CLAUDE.md を確認** - プロジェクト固有のルールが記載
4. **Slack で質問** - チームメンバーに相談

---

## 担当者

| 担当 | 名前 |
|------|------|
| バックエンド | 担当者A |
| フロントエンド | 担当者B |
