# Development Workflow

Linear → Claude Code → GitHub の開発フロー

## 1ターンの流れ

```
[1] Linear でイシュー確認
    ↓
[2] ブランチ作成
    git checkout main && git pull origin main
    git checkout -b fix/SHIP-123-description
    ↓
[3] Kiro Spec で仕様策定（大きめのタスクの場合）
    /kiro:spec-init "SHIP-123: イシューのタイトル"
    /kiro:spec-requirements feature-name
    /kiro:spec-design feature-name -y
    /kiro:spec-tasks feature-name -y
    ↓
[4] 実装
    /kiro:spec-impl feature-name
    または直接実装（小さいバグ修正など）
    ↓
[5] プッシュ & PR作成
    git push origin fix/SHIP-123-description
    gh pr create
    ↓
[6] セルフレビュー（/clear してから）
    /review-pr [PR番号]
    ↓
[7] 修正があれば修正 → 再プッシュ
    ↓
[8] マージ → Linear ステータス更新
```

## ブランチ命名規則

```
[種類]/[イシューID]-[簡潔な説明]

例:
- fix/SHIP-123-filter-bug
- feature/SHIP-124-csv-export
- refactor/SHIP-125-cleanup
```

## コミットメッセージ

```
[種類]: [変更内容]

SHIP-123

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>
```

種類: feat / fix / refactor / docs / test / chore

## いつ Kiro Spec を使うか

| タスク規模 | 方法 |
|-----------|------|
| 小（バグ修正、軽微な変更） | 直接実装 |
| 中（新機能、複数ファイル変更） | `/kiro:spec-init` から開始 |
| 大（設計変更、複雑な機能） | 要件定義からフル活用 |

## カスタムコマンド

| コマンド | タイミング |
|----------|-----------|
| `/report-bug [説明]` | バグ発見時 → Linear に登録 |
| `/review-pr [番号]` | PR作成後のセルフレビュー |

## Linear プロジェクト

- **URL**: https://linear.app/shipinc/project/採用テスト-2a4e3d0f40c1
- イシュー作成 → 担当者アサイン → 開発開始

## 注意事項

- PR作成前に必ず `pnpm build` でビルド確認
- レビュー指摘は修正してから再プッシュ
- mainへの直接プッシュは禁止
