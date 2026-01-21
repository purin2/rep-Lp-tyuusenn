# Requirements Document

## Introduction

受験者が受験途中でURLを閉じて離脱した場合、100分の制限時間が過ぎてもステータスが「受験中」のままになってしまう問題を解決する。クライアント側での自動提出に依存せず、サーバー側で時間切れを検知して自動的に提出状態に変更する。

## Requirements

### Requirement 1: 時間切れ自動提出

**Objective:** As a 管理者, I want 制限時間を過ぎた受験中の候補者を自動的に提出済みにしたい, so that ステータスが「受験中」のまま放置されない

#### Acceptance Criteria
1.1 When 候補者の試験開始時刻から100分以上経過している and ステータスが `in_progress` の場合, the 試験システム shall ステータスを `submitted` に自動的に変更する
1.2 When 自動提出が実行される, the 試験システム shall `submittedAt` を試験終了時刻（startedAt + 100分）に設定する
1.3 The 試験システム shall 自動提出されたことを示すフラグまたはログを記録する
1.4 When 管理者が候補者詳細画面を開く, the 試験システム shall 自動提出された候補者に「自動提出」ラベルを表示する

### Requirement 2: 自動提出の実行タイミング

**Objective:** As a システム, I want 時間切れ候補者を適切なタイミングで検出・処理したい, so that データの一貫性を保てる

#### Acceptance Criteria
2.1 When 管理者が候補者一覧画面を開く, the 試験システム shall 時間切れ候補者を検出して自動提出処理を実行する
2.2 When 管理者が候補者詳細画面を開く, the 試験システム shall その候補者が時間切れの場合に自動提出処理を実行する
2.3 When 受験者が時間切れ後に試験ページにアクセスする, the 試験システム shall 自動提出処理を実行し、完了画面にリダイレクトする
