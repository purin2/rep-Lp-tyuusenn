# Implementation Plan

## Tasks

- [x] 1. DBスキーマ変更
  - `db/schema.ts` の `candidates` テーブルに `autoSubmitted` カラム（boolean, default: false）を追加
  - `pnpm drizzle-kit generate` でマイグレーション生成
  - `pnpm drizzle-kit migrate` でマイグレーション適用
  - _Requirements: 1.3_

- [x] 2. サービス層の実装
  - `lib/services/token-service.ts` に以下の関数を追加:
    - `isExpired(candidate: Candidate): boolean` - 時間切れ判定
    - `processExpiredCandidate(candidateId: string): Promise<boolean>` - 単一候補者の自動提出
    - `processExpiredCandidates(): Promise<string[]>` - 全時間切れ候補者の一括処理
  - submittedAt は startedAt + 100分 に設定
  - autoSubmitted フラグを true に設定
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 3. 管理者API エンドポイントの修正
- [x] 3.1 候補者一覧API
  - `app/api/admin/candidates/route.ts` の GET ハンドラで `processExpiredCandidates()` を呼び出す
  - _Requirements: 2.1_

- [x] 3.2 候補者詳細API
  - `app/api/admin/candidates/[id]/route.ts` の GET ハンドラで `processExpiredCandidate(id)` を呼び出す
  - _Requirements: 2.2_

- [x] 4. 受験者ページの修正
  - `app/(test)/test/[token]/page.tsx` で時間切れ判定を追加
  - 時間切れの場合は自動提出処理を実行し、完了画面へリダイレクト
  - _Requirements: 2.3_

- [x] 5. UI表示の実装
- [x] 5.1 候補者詳細画面
  - `app/(protected)/recruitment/candidates/[id]/candidate-detail-client.tsx` に「自動提出」バッジを追加
  - autoSubmitted が true の場合にバッジを表示
  - _Requirements: 1.4_

- [x] 5.2 候補者一覧画面（任意）
  - `app/(protected)/recruitment/candidates/candidates-client.tsx` に自動提出表示を追加
  - ステータスバッジの横に「(自動)」テキストを表示
  - _Requirements: 1.4_

- [ ] 6. 動作確認
  - 時間切れ候補者が管理画面アクセス時に自動提出されることを確認
  - submittedAt が正しく設定されることを確認
  - 「自動提出」ラベルが表示されることを確認
  - 受験者が時間切れ後にアクセスした場合のリダイレクトを確認
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3_

## Requirements Coverage

| Requirement | Task(s) |
|-------------|---------|
| 1.1 | 2, 6 |
| 1.2 | 2, 6 |
| 1.3 | 1, 2, 6 |
| 1.4 | 5.1, 5.2, 6 |
| 2.1 | 3.1, 6 |
| 2.2 | 3.2, 6 |
| 2.3 | 4, 6 |
