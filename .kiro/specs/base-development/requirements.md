# Requirements Document

## Introduction

本ドキュメントは、採用テストシステムの要件を定義する。プログラミングスキルを評価するための採用テストをオンラインで実施し、候補者の成績を効率的に管理・分析するシステムを構築する。

### システム概要
- **候補者向け**: トークン付きURLでアクセスし、100分の制限時間内で7問のアルゴリズム問題（A〜G）を解答
- **管理者向け**: 候補者の管理、成績閲覧、分析・可視化機能を提供

### 開発フェーズ
- **Phase 1 (MVP)**: 候補者向けテスト画面、基本的な管理画面、手動採点
- **Phase 2**: 自動採点機能、テストケース管理
- **Phase 3**: グラフ・統計機能、CSVエクスポート、比較機能

---

## Requirements

### Requirement 1: 候補者トークン認証

**Objective:** As a 候補者, I want 一意のトークン付きURLでテストにアクセスしたい, so that 招待された人だけがテストを受験できる

#### Acceptance Criteria
1. When 候補者がトークン付きURL `/test/:token` にアクセスした時, the システム shall トークンの有効性を検証し、有効であればテスト開始画面を表示する
2. If 無効または期限切れのトークンでアクセスした場合, then the システム shall エラーメッセージを表示し、テストへのアクセスを拒否する
3. If 既に提出済みのトークンでアクセスした場合, then the システム shall 完了画面を表示し、再受験を拒否する
4. The システム shall トークンを一意かつ推測困難な形式（UUID等）で生成する

---

### Requirement 2: テスト開始画面

**Objective:** As a 候補者, I want テスト開始前に注意事項を確認したい, so that ルールを理解した上でテストを開始できる

#### Acceptance Criteria
1. When 候補者がテスト開始画面にアクセスした時, the システム shall 以下の注意事項を表示する：制限時間（100分）、AI使用可能、問題流出禁止
2. When 候補者が「テスト開始」ボタンをクリックした時, the システム shall テストを開始し、開始時刻を記録する
3. The システム shall テスト開始前に候補者の確認同意を求める

---

### Requirement 3: プログラミングテスト受験画面

**Objective:** As a 候補者, I want 快適な環境でプログラミング問題を解答したい, so that 実力を発揮してテストに取り組める

#### Acceptance Criteria
1. The システム shall 7問の問題（A〜G）を問題間ナビゲーション（タブまたはサイドバー）で切り替え可能に表示する
2. The システム shall 各問題に対してシンタックスハイライト対応のコードエディタを提供する
3. The システム shall プログラミング言語を選択するUIを提供する
4. When 候補者が問題を選択した時, the システム shall 問題文、制約、入力形式、出力形式、入出力例を表示する
5. The システム shall 各問題の回答済み/未回答ステータスを視覚的に表示する

---

### Requirement 4: タイマーと制限時間管理

**Objective:** As a 候補者, I want 残り時間を常に把握したい, so that 時間配分を適切に行える

#### Acceptance Criteria
1. The システム shall 残り時間をカウントダウン形式で常時表示する
2. While 残り時間が10分以下の時, the システム shall タイマーを警告色（赤等）で強調表示する
3. When 制限時間（100分）が経過した時, the システム shall 現在の回答を自動提出する
4. The システム shall タイマーはサーバー時刻を基準とし、ブラウザ操作による改ざんを防止する

---

### Requirement 5: 自動保存機能

**Objective:** As a 候補者, I want 回答が自動的に保存されてほしい, so that 予期せぬ問題が発生しても回答が失われない

#### Acceptance Criteria
1. The システム shall 一定間隔（30秒ごと）で回答を自動的にドラフト保存する
2. When 候補者がコードを変更した時, the システム shall 保存中/保存完了のステータスを表示する
3. When 候補者がページをリロードまたは再アクセスした時, the システム shall 最後に保存された回答を復元する
4. If 自動保存に失敗した場合, then the システム shall エラーを通知し、手動保存を促す

---

### Requirement 6: テスト提出機能

**Objective:** As a 候補者, I want テストを提出したい, so that 回答を確定して評価を受けられる

#### Acceptance Criteria
1. When 候補者が「提出」ボタンをクリックした時, the システム shall 提出確認ダイアログを表示する
2. When 候補者が提出を確認した時, the システム shall 全問題の回答を提出し、提出時刻を記録する
3. When 提出が完了した時, the システム shall 完了画面（`/test/:token/complete`）にリダイレクトする
4. The システム shall 提出後の回答変更を不可とする

---

### Requirement 7: 不正防止ログ記録

**Objective:** As a 管理者, I want 候補者の不正行為を検知したい, so that テストの公正性を担保できる

#### Acceptance Criteria
1. When 候補者がテスト画面から離脱（タブ切り替え、ウィンドウ非アクティブ）した時, the システム shall イベントをログに記録する
2. When 候補者がコピー＆ペースト操作を行った時, the システム shall イベントをログに記録する
3. The システム shall 不正検知ログを管理者が閲覧可能な形式で保存する

---

### Requirement 8: 管理者認証

**Objective:** As a 管理者, I want 安全にシステムにログインしたい, so that 権限のある人だけが管理機能にアクセスできる

#### Acceptance Criteria
1. The システム shall 管理者向けにメール/パスワード認証（Supabase Auth）を提供する
2. When 未認証ユーザーが管理画面（`/admin/*`）にアクセスした時, the システム shall ログイン画面にリダイレクトする
3. When 管理者がログアウトした時, the システム shall セッションを無効化し、ログイン画面にリダイレクトする

---

### Requirement 9: 候補者管理機能

**Objective:** As a 管理者, I want 候補者を一覧で管理したい, so that テスト受験状況を把握し、新規候補者を招待できる

#### Acceptance Criteria
1. The システム shall 候補者一覧画面（`/admin/candidates`）で名前、メール、受験状況、点数を表示する
2. The システム shall 候補者の検索・フィルタリング機能を提供する（名前、メール、ステータス）
3. When 管理者が「候補者招待」操作を行った時, the システム shall 新規候補者のトークン付きURLを生成する
4. The システム shall 候補者一覧をCSV形式でエクスポートする機能を提供する
5. When 管理者が候補者を選択した時, the システム shall 候補者詳細画面（`/admin/candidates/:id`）に遷移する

---

### Requirement 10: 成績閲覧機能

**Objective:** As a 管理者, I want 候補者の成績を詳細に閲覧したい, so that 採用判断の参考にできる

#### Acceptance Criteria
1. The システム shall 候補者詳細画面で問題別スコア（A〜G各問題の得点）を表示する
2. The システム shall 候補者の回答コードを閲覧可能にする
3. The システム shall 成績一覧画面で全候補者の点数をソート可能な形式で表示する
4. The システム shall 以下の配点に基づいてスコアを計算する：A(100点), B(100点), C(150点), D(150点), E(200点), F(200点), G(200点)、合計1100点

---

### Requirement 11: 手動採点機能

**Objective:** As a 管理者, I want 候補者の回答を手動で採点したい, so that 自動採点できない部分を評価できる

#### Acceptance Criteria
1. When 管理者が候補者詳細画面で採点操作を行った時, the システム shall 各問題に対して0〜満点の範囲でスコアを入力・保存できる
2. When スコアが保存された時, the システム shall 合計スコアを自動計算し、候補者レコードを更新する
3. The システム shall 採点済み/未採点のステータスを表示する

---

### Requirement 12: ダッシュボード

**Objective:** As a 管理者, I want テスト全体の概要を把握したい, so that 採用プロセスの進捗を確認できる

#### Acceptance Criteria
1. The システム shall ダッシュボード画面（`/admin`）で以下の概要統計を表示する：総候補者数、受験済み数、未受験数、平均点
2. The システム shall 最近の候補者アクティビティ（受験開始、提出）を表示する

---

### Requirement 13: 分析・可視化機能（Phase 3）

**Objective:** As a 管理者, I want 候補者の成績を視覚的に分析したい, so that データに基づいた採用判断ができる

#### Acceptance Criteria
1. The システム shall 分析画面（`/admin/analytics`）で総合スコア分布をヒストグラムで表示する
2. The システム shall 問題別正答率を棒グラフで表示する
3. The システム shall 候補者ごとの問題別スコアをレーダーチャートで表示する
4. The システム shall 複数候補者の成績比較機能を提供する
5. The システム shall 統計情報（平均点、中央値、標準偏差）を表示する
6. Where 合格ライン機能が有効な場合, the システム shall 足切りラインのシミュレーション機能を提供する

---

### Requirement 14: 問題管理機能

**Objective:** As a 管理者, I want 問題を管理したい, so that テスト内容を更新・改善できる

#### Acceptance Criteria
1. The システム shall 問題管理画面（`/admin/problems`）で問題一覧を表示する
2. When 管理者が問題を追加した時, the システム shall 問題文、制約、入出力形式、テストケース、配点を保存する
3. When 管理者が問題を編集した時, the システム shall 変更内容を保存する
4. The システム shall テストケース（入力、期待出力）の管理機能を提供する
5. The システム shall 各問題の配点設定機能を提供する

---

### Requirement 15: 自動採点機能（Phase 2）

**Objective:** As a 管理者, I want 回答を自動採点したい, so that 採点作業を効率化できる

#### Acceptance Criteria
1. When 候補者が回答を提出した時, the システム shall テストケースを実行して自動採点を行う
2. The システム shall コード実行環境（Docker sandbox または Judge0 API）を使用してコードを安全に実行する
3. The システム shall コード実行のタイムアウトを10秒に設定する
4. The システム shall 自動採点スコア（auto_score）と手動採点スコア（score）を分けて管理する
5. If コード実行がタイムアウトまたはエラーになった場合, then the システム shall 該当テストケースを不正解として処理する

---

### Requirement 16: データモデル

**Objective:** As a 開発者, I want 適切なデータモデルでデータを管理したい, so that システムが効率的に動作する

#### Acceptance Criteria
1. The システム shall `candidates`テーブルで候補者情報を管理する：id(UUID), name, email, token, status(invited/in_progress/submitted), started_at, submitted_at, score, created_at
2. The システム shall `submissions`テーブルで回答情報を管理する：id(UUID), candidate_id(FK), problem_id(A-G), code, language, score, auto_score, submitted_at
3. The システム shall `problems`テーブルで問題情報を管理する：id, title, description, constraints, input_format, output_format, examples, points
4. The システム shall `test_cases`テーブルでテストケースを管理する：id, problem_id(FK), input, expected_output, is_sample

---

### Requirement 17: セキュリティ要件

**Objective:** As a システム運用者, I want システムを安全に運用したい, so that データ漏洩や不正アクセスを防止できる

#### Acceptance Criteria
1. The システム shall トークンに有効期限を設定し、期限切れトークンを無効化する
2. The システム shall 回答データを暗号化して保存する
3. The システム shall 管理者認証にSupabase Authを使用し、セキュアなセッション管理を行う
4. The システム shall HTTPS通信を強制する

---

### Requirement 18: パフォーマンス要件

**Objective:** As a システム運用者, I want システムが高負荷でも安定動作してほしい, so that 多数の候補者が同時に受験できる

#### Acceptance Criteria
1. The システム shall 100名以上の同時接続に対応する
2. The システム shall ページ読み込みを3秒以内に完了する
3. The システム shall コード実行を10秒以内にタイムアウトする
