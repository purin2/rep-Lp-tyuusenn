# Research & Design Decisions

## Summary
- **Feature**: `admin-layout-scroll`
- **Discovery Scope**: Simple Addition（既存UIのレイアウト修正とコンポーネント統一）
- **Key Findings**:
  - ダッシュボード以外のページに`SidebarTrigger`が設置されていない
  - `SidebarInset`コンポーネントに`overflow-hidden`が設定されており、スクロール問題の原因
  - shadcn/ui Sidebarは既にキーボードショートカットとモバイル対応を備えている

## Research Log

### SidebarInset のスクロール問題
- **Context**: 管理画面でスクロールできない問題の調査
- **Sources Consulted**: `components/ui/sidebar.tsx`
- **Findings**:
  - `SidebarInset`は`overflow-hidden`を含む: `min-h-0 max-h-svh overflow-hidden`
  - この設定により子要素がスクロールできない
  - 修正方法: `overflow-hidden`を`overflow-auto`に変更、または削除して子要素でスクロール制御
- **Implications**: CSSクラスの変更で対応可能、コンポーネント構造の変更は不要

### 既存ページのヘッダー構造
- **Context**: 共通ヘッダーの実装状況調査
- **Sources Consulted**: `app/(protected)/dashboard/page.tsx`, 他のページファイル
- **Findings**:
  - ダッシュボードのみ完全なヘッダー構造を持つ（SidebarTrigger + Separator + Breadcrumb）
  - 他のページは`<div className="flex flex-1 flex-col gap-4 p-4">`で始まり、ヘッダーがない
  - 各ページでヘッダーを個別に実装するのは重複が多い
- **Implications**: 共通ヘッダーコンポーネントを作成し、各ページで再利用する

### shadcn/ui Sidebarの機能確認
- **Context**: 既存のサイドバー開閉機能の確認
- **Sources Consulted**: `components/ui/sidebar.tsx`
- **Findings**:
  - `SidebarTrigger`コンポーネントが既に存在（PanelLeftIconを使用）
  - キーボードショートカット（Ctrl/Cmd+B）は`SidebarProvider`で実装済み
  - Cookie保存機能も既に実装済み（`sidebar_state`）
  - モバイルでは`Sheet`コンポーネントを使用したスライドメニューが実装済み
- **Implications**: 新規実装は不要、既存機能を各ページで利用するだけ

## Design Decisions

### Decision: 共通ヘッダーコンポーネントの作成
- **Context**: 全ページで統一されたヘッダーを提供する必要がある
- **Alternatives Considered**:
  1. 各ページで個別にヘッダーを実装 — 重複コードが多くなる
  2. レイアウトファイルでヘッダーを定義 — ページ固有のパンくずリストに対応困難
  3. 共通コンポーネントを作成し各ページで使用 — 柔軟性と再利用性のバランス
- **Selected Approach**: 共通`AdminHeader`コンポーネントを作成
- **Rationale**: ダッシュボードのヘッダー構造をそのまま抽出し、パンくずリストをpropsで受け取る形式にする
- **Trade-offs**: 各ページでの使用が必要だが、統一性と保守性が向上
- **Follow-up**: 全ページでの適用確認

### Decision: SidebarInset の overflow 設定変更
- **Context**: コンテンツエリアでスクロールできない問題の解決
- **Alternatives Considered**:
  1. `overflow-hidden`を`overflow-auto`に変更 — シンプルだが横スクロールも有効化
  2. `overflow-y-auto`のみに変更 — 縦スクロールのみ（横は必要に応じて追加）
  3. `overflow-hidden`を削除し子要素でスクロール制御 — 複雑になる
- **Selected Approach**: `overflow-auto`に変更（縦横両方のスクロールを許可）
- **Rationale**: 要件で縦横両方のスクロールが求められているため
- **Trade-offs**: テーブルなど横幅が広いコンテンツも正しくスクロール可能
- **Follow-up**: リサイズ時のレイアウト確認

## Risks & Mitigations
- 既存ページの見た目が変わる可能性 → 各ページでの動作確認を実施
- スクロールバーの表示スタイル差異 → CSSでスクロールバーのスタイル統一を検討（スコープ外）

## References
- [shadcn/ui Sidebar](https://ui.shadcn.com/docs/components/sidebar) — サイドバーコンポーネントの公式ドキュメント
- [Radix UI Sheet](https://www.radix-ui.com/primitives/docs/components/dialog) — モバイルメニューのベースコンポーネント
