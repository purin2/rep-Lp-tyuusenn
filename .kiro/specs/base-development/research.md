# Research & Design Decisions

## Summary
- **Feature**: base-development（採用テストシステム）
- **Discovery Scope**: New Feature（新規フルスタックアプリケーション）
- **Key Findings**:
  - Monaco Editor（@monaco-editor/react v4.7.0）がコードエディタとして最適
  - Judge0 CEがコード実行APIとして利用可能（セルフホストまたはRapidAPI経由）
  - 既存のNext.js App Router + Supabaseアーキテクチャを活用可能

## Research Log

### コードエディタの選定

- **Context**: プログラミングテスト画面でシンタックスハイライト対応のコードエディタが必要
- **Sources Consulted**:
  - [@monaco-editor/react - npm](https://www.npmjs.com/package/@monaco-editor/react)
  - [react-monaco-editor - GitHub](https://github.com/react-monaco-editor/react-monaco-editor)
  - [@uiw/react-codemirror - GitHub](https://github.com/uiwjs/react-codemirror)
- **Findings**:
  - **Monaco Editor**: VS Codeと同じエンジン、多言語対応、豊富な機能（自動補完、エラー表示）
  - **@monaco-editor/react**: 最も人気（1,430プロジェクトで使用）、webpack設定不要、React 19対応（v4.7.0-rc.0）
  - **CodeMirror 6**: 軽量だがセットアップが複雑、パフォーマンス最適化にメモ化が必要
- **Implications**: Monaco Editorを採用、複数言語のシンタックスハイライトを標準サポート

### コード実行環境（自動採点）

- **Context**: Phase 2で候補者のコードを安全に実行して自動採点する必要がある
- **Sources Consulted**:
  - [Judge0 CE - API Docs](https://ce.judge0.com/)
  - [Judge0 GitHub](https://github.com/judge0/judge0)
  - [RapidAPI Pricing](https://rapidapi.com/judge0-official/api/judge0-ce/pricing)
- **Findings**:
  - **Judge0 CE**: オープンソース、60以上の言語対応、サンドボックス実行
  - **ホスティングオプション**:
    - RapidAPI: 月額$10〜、平均レスポンス200ms
    - セルフホスト: 無制限実行、50ms未満のレスポンス、Railway.appで$5-20/月
  - **API仕様**: REST API、時間/メモリ制限設定可能、非同期実行対応
- **Implications**: Phase 2ではRapidAPI経由で開始、スケール時にセルフホストへ移行を検討

### タイマー実装とサーバー時刻同期

- **Context**: 100分の制限時間をクライアント改ざんから保護する必要がある
- **Findings**:
  - サーバー側で`started_at`を記録し、残り時間をサーバー計算
  - クライアントは定期的にサーバー時刻と同期
  - 提出時にサーバー側で時間超過チェック
- **Implications**: タイマー表示はクライアント、時間検証はサーバーで実装

### 不正検知の実装方針

- **Context**: タブ離脱、コピペ検知をログ記録する必要がある
- **Findings**:
  - `visibilitychange`イベントでタブ離脱検知
  - `copy`/`paste`イベントでクリップボード操作検知
  - ログはサーバーに送信、候補者詳細画面で閲覧可能に
- **Implications**: イベント検知はクライアント側、ログ保存はサーバー側で実装

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| Next.js App Router | 既存パターン継続 | steering準拠、RSCによるパフォーマンス、既存コード再利用 | 候補者向けページはクライアント中心 | 採用 |
| 別SPA構成 | 候補者向けを別React SPAに | テスト画面に最適化 | 認証連携複雑、コード重複 | 却下 |

## Design Decisions

### Decision: コードエディタライブラリの選定

- **Context**: プログラミングテスト画面でシンタックスハイライト対応のコードエディタが必要
- **Alternatives Considered**:
  1. Monaco Editor (@monaco-editor/react) — VS Code同等の機能、多言語対応
  2. CodeMirror 6 (@uiw/react-codemirror) — 軽量、カスタマイズ性高い
  3. Ace Editor — 歴史あるが更新頻度低下
- **Selected Approach**: Monaco Editor (@monaco-editor/react v4.7.0)
- **Rationale**:
  - VS Codeと同じ開発体験を提供
  - webpack設定不要で導入が容易
  - 多言語のシンタックスハイライトを標準サポート
  - 自動補完、エラー表示など競技プログラミングに有用な機能が豊富
- **Trade-offs**: バンドルサイズが大きい（~2MB）が、テスト画面では許容範囲
- **Follow-up**: 言語選択UIとMonaco言語モードの連携を実装時に検証

### Decision: コード実行環境の選定

- **Context**: Phase 2の自動採点でコードを安全に実行する環境が必要
- **Alternatives Considered**:
  1. Judge0 CE (RapidAPI) — マネージド、即時利用可能
  2. Judge0 CE (セルフホスト) — 低コスト、高速
  3. Piston API — 軽量代替
  4. Docker直接実行 — 完全制御
- **Selected Approach**: Judge0 CE（Phase 2でRapidAPI開始、スケール時セルフホスト検討）
- **Rationale**:
  - 60以上の言語対応
  - サンドボックス実行でセキュリティ確保
  - 時間/メモリ制限を設定可能
  - REST APIでシンプルな連携
- **Trade-offs**: RapidAPIは有料だが、セルフホストへの移行パスあり
- **Follow-up**: Phase 2開始時にRapidAPI契約、利用量に応じてセルフホスト検討

### Decision: Route構成

- **Context**: 候補者向けと管理者向けで異なる認証方式が必要
- **Alternatives Considered**:
  1. Route Groups分離 — (public), (protected)
  2. 単一構成 — middleware分岐
- **Selected Approach**: Route Groups分離
- **Rationale**:
  - 既存のsteering構造に準拠
  - 認証ロジックの分離が明確
  - レイアウトの再利用が容易
- **Trade-offs**: ディレクトリ構造が深くなる
- **Follow-up**: 候補者向けは`/test/:token`、管理者向けは`/admin/*`で分離

### Decision: トークン認証方式

- **Context**: 候補者はSupabase Authを使わずトークンでアクセス
- **Alternatives Considered**:
  1. UUID v4トークン — シンプル、推測困難
  2. JWT — 署名検証可能
  3. nanoid — 短いが衝突リスク
- **Selected Approach**: UUID v4トークン
- **Rationale**:
  - 十分に長く推測困難
  - DBで有効期限・ステータス管理が容易
  - Supabase Authと独立して管理可能
- **Trade-offs**: トークン検証はDB参照が必要（JWTなら不要）
- **Follow-up**: トークン生成はサーバー側で`crypto.randomUUID()`を使用

## Risks & Mitigations

- **リスク1**: Monaco Editorのバンドルサイズが大きく、初回読み込みが遅い
  - **緩和策**: 動的インポートで遅延ロード、ローディング表示を実装
- **リスク2**: Judge0 APIの可用性・レート制限
  - **緩和策**: エラーハンドリング、リトライロジック、将来的にセルフホスト
- **リスク3**: タイマー改ざんによる不正
  - **緩和策**: サーバー側で開始時刻・制限時間を管理、提出時に時間検証
- **リスク4**: 大量同時接続時のパフォーマンス
  - **緩和策**: Supabaseの接続プール、自動保存の間隔調整、CDN活用

## References

- [@monaco-editor/react - npm](https://www.npmjs.com/package/@monaco-editor/react) — Monaco Editor React wrapper
- [Judge0 CE - API Docs](https://ce.judge0.com/) — コード実行API公式ドキュメント
- [Judge0 GitHub](https://github.com/judge0/judge0) — オープンソースリポジトリ
- [RapidAPI - Judge0 CE](https://rapidapi.com/judge0-official/api/judge0-ce/pricing) — マネージドAPI料金
- [Supabase Auth Docs](https://supabase.com/docs/guides/auth) — 管理者認証
- [Drizzle ORM Docs](https://orm.drizzle.team/docs/overview) — スキーマ定義・マイグレーション
