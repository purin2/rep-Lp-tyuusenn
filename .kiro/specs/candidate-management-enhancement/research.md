# Research & Design Decisions

## Summary
- **Feature**: candidate-management-enhancement
- **Discovery Scope**: Extension（既存システムへの機能追加）
- **Key Findings**:
  - メールサービス（Resend API）は既に実装済み、送信状況追跡の拡張が必要
  - 候補者削除のDELETE APIは既に実装済み、UIのみ追加
  - テスト開始フローに基本情報入力ステップを挿入する必要あり

## Research Log

### 既存メールサービスの調査
- **Context**: メール送信機能の要件を満たすための既存実装確認
- **Sources Consulted**: `lib/services/email-service.ts`, `app/api/admin/candidates/route.ts`
- **Findings**:
  - Resend API を使用したメール送信が既に実装済み
  - `sendInvitationEmail()` 関数で招待メールを送信可能
  - 候補者作成時に `sendEmail` オプションで送信可否を選択可能
- **Implications**: メール送信ロジックは流用可能、送信状況追跡用のDBカラム追加が必要

### 候補者削除APIの調査
- **Context**: 削除機能の実装範囲確認
- **Sources Consulted**: `app/api/admin/candidates/[id]/route.ts`
- **Findings**:
  - DELETE エンドポイントが既に実装済み
  - Cascade削除で関連データ（submissions, activityLogs）も自動削除
- **Implications**: バックエンドは完成、フロントエンドUIの追加のみ必要

### テスト開始フローの調査
- **Context**: 基本情報入力フォームの挿入位置確認
- **Sources Consulted**: `app/(test)/test/[token]/page.tsx`, `test-start-client.tsx`
- **Findings**:
  - 現在は同意チェック → テスト開始の2ステップ
  - `TestStartClient` コンポーネントでフォーム処理
  - `/api/test/[token]/start` エンドポイントでテスト開始
- **Implications**: 同意前に基本情報入力フォームを追加、新規API追加で情報保存

### CSVインポートライブラリの調査
- **Context**: CSVパース処理の実装方針
- **Sources Consulted**: papaparse公式ドキュメント
- **Findings**:
  - `papaparse` が最も人気のあるCSVパーサー
  - ブラウザ側でのパースに対応
  - 日本語（Shift-JIS, UTF-8）対応
- **Implications**: `papaparse` を新規依存として追加

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| 既存パターン踏襲 | 現在のAPI + Client構成を維持 | 一貫性、学習コスト低 | なし | 選択 |
| Server Actions化 | フォーム処理をServer Actionsに移行 | 簡素化 | 既存コードとの不整合 | 見送り |

## Design Decisions

### Decision: 候補者テーブル拡張方式
- **Context**: 基本情報・追加情報を候補者データに追加する方式
- **Alternatives Considered**:
  1. 既存candidatesテーブルにカラム追加
  2. 新規candidate_profilesテーブルを1:1で作成
- **Selected Approach**: 既存candidatesテーブルにカラム追加
- **Rationale**: 1:1リレーションは不要な複雑さ、NULL許容のオプショナルフィールドとして追加が最適
- **Trade-offs**: テーブルが大きくなるが、JOINなしでアクセス可能
- **Follow-up**: マイグレーション後の既存データ影響確認

### Decision: メール送信状況追跡方式
- **Context**: メール送信履歴の記録方式
- **Alternatives Considered**:
  1. candidatesテーブルに送信状況カラム追加（emailSentAt, emailStatus）
  2. 新規email_logsテーブルを作成
- **Selected Approach**: candidatesテーブルにカラム追加（シンプル版）
- **Rationale**: 複数回送信履歴は今回のスコープ外、最終送信状況のみで十分
- **Trade-offs**: 詳細な送信履歴は取れないが、要件を満たす
- **Follow-up**: 将来的に詳細履歴が必要な場合はemail_logsテーブル検討

### Decision: 基本情報入力タイミング
- **Context**: 受験者が基本情報を入力するタイミング
- **Alternatives Considered**:
  1. テスト開始前（同意チェック前）
  2. テスト開始後最初のステップ
- **Selected Approach**: テスト開始前（同意チェック前）
- **Rationale**: テスト時間に影響を与えない、離脱時も情報取得可能
- **Trade-offs**: フローが1ステップ増える
- **Follow-up**: UX検証

## Risks & Mitigations
- **Risk**: CSVインポート時の大量データ処理でタイムアウト → バッチ処理（100件単位）で対応
- **Risk**: メール送信失敗時のリトライ → UIからの手動再送信で対応
- **Risk**: 既存データへのマイグレーション → NULL許容カラムとして追加、既存データ影響なし

## References
- [Resend API Documentation](https://resend.com/docs) — メール送信API
- [papaparse](https://www.papaparse.com/) — CSVパースライブラリ
- [Drizzle ORM Migrations](https://orm.drizzle.team/docs/migrations) — マイグレーション方式
