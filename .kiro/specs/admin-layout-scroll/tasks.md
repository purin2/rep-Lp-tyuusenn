# Implementation Plan

## Tasks

- [x] 1. SidebarInset のスクロール設定修正
  - `components/ui/sidebar.tsx`の`SidebarInset`コンポーネントで`overflow-hidden`を`overflow-auto`に変更
  - _Requirements: 1.1, 1.2, 1.4, 4.1, 4.2, 4.3_

- [x] 2. AdminHeader コンポーネント作成
  - `components/admin-header.tsx`を新規作成
  - SidebarTrigger、Separator、Breadcrumbを含むヘッダー構造を実装
  - `breadcrumbs`プロップでパンくずリストの内容を受け取る
  - _Requirements: 1.3, 2.1, 3.1, 3.2, 3.3, 3.4_

- [x] 3. 各ページへの AdminHeader 適用
- [x] 3.1 (P) ダッシュボードページの修正
  - `app/(protected)/dashboard/page.tsx`を`AdminHeader`コンポーネントを使用するよう修正
  - 既存のヘッダー構造を置き換え
  - _Requirements: 3.1_

- [x] 3.2 (P) 候補者管理ページへの適用
  - `app/(protected)/recruitment/candidates/page.tsx`に`AdminHeader`を追加
  - `app/(protected)/recruitment/candidates/[id]/page.tsx`に`AdminHeader`を追加
  - _Requirements: 2.1, 3.1_

- [x] 3.3 (P) 問題管理ページへの適用
  - `app/(protected)/recruitment/problems/page.tsx`に`AdminHeader`を追加
  - `app/(protected)/recruitment/problems/[id]/page.tsx`に`AdminHeader`を追加
  - `app/(protected)/recruitment/problems/[id]/edit/page.tsx`に`AdminHeader`を追加
  - _Requirements: 2.1, 3.1_

- [x] 3.4 (P) その他ページへの適用
  - `app/(protected)/recruitment/page.tsx`に`AdminHeader`を追加
  - `app/(protected)/recruitment/analytics/page.tsx`に`AdminHeader`を追加
  - _Requirements: 2.1, 3.1_

- [ ] 4. 動作確認
- [ ] 4.1 (P) スクロール動作確認
  - 長いコンテンツで縦スクロールが機能することを確認
  - 広いテーブルで横スクロールが機能することを確認
  - スクロール中にヘッダーとサイドバーが固定表示されることを確認
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 4.2_

- [ ] 4.2 (P) サイドバー開閉確認
  - SidebarTriggerをクリックしてサイドバーが開閉することを確認
  - Ctrl+B（Cmd+B）でサイドバーが開閉することを確認
  - ブラウザリロード後に開閉状態が復元されることを確認
  - _Requirements: 2.2, 2.3, 2.4_

- [ ] 4.3 (P) レスポンシブ確認
  - モバイルサイズでSidebarTriggerがシートメニューを開くことを確認
  - ブラウザリサイズでレイアウトが崩れないことを確認
  - _Requirements: 3.4, 4.1_

## Requirements Coverage

| Requirement | Task(s) |
|-------------|---------|
| 1.1 | 1, 4.1 |
| 1.2 | 1, 4.1 |
| 1.3 | 2, 4.1 |
| 1.4 | 1, 4.1 |
| 2.1 | 2, 3.2, 3.3, 3.4 |
| 2.2 | 4.2 |
| 2.3 | 4.2 |
| 2.4 | 4.2 |
| 3.1 | 2, 3.1, 3.2, 3.3, 3.4 |
| 3.2 | 2 |
| 3.3 | 2 |
| 3.4 | 2, 4.3 |
| 4.1 | 1, 4.3 |
| 4.2 | 1, 4.1 |
| 4.3 | 1 |
