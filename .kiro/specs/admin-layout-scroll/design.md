# Design Document: admin-layout-scroll

## Overview

**Purpose**: 管理画面のコンテンツエリアにスクロール機能を追加し、全ページで統一されたヘッダーレイアウトを提供する。

**Users**: 管理者がテスト候補者や問題を管理する際に、長いコンテンツやテーブルを快適に閲覧・操作できるようにする。

**Impact**: 既存の`SidebarInset`のCSSクラスを変更し、新規`AdminHeader`コンポーネントを作成して各ページに適用する。

### Goals
- コンテンツエリアの縦横スクロールを実現
- 全ページで統一されたヘッダー（SidebarTrigger + パンくずリスト）を提供
- 既存のサイドバー開閉機能（キーボードショートカット、Cookie保存）を全ページで利用可能に

### Non-Goals
- スクロールバーのカスタムスタイリング
- 新しいサイドバー開閉ロジックの実装（既存機能を使用）
- レスポンシブブレークポイントの変更

## Architecture

### Existing Architecture Analysis

現在のレイアウト構造:

```
SidebarProvider
├── AppSidebar (固定、開閉可能)
└── SidebarInset (overflow-hidden ← 問題)
    └── [各ページコンテンツ]
        └── div.flex.flex-1.flex-col (ヘッダーなし)
```

**問題点**:
1. `SidebarInset`に`overflow-hidden`が設定されておりスクロール不可
2. ダッシュボード以外のページにヘッダー（SidebarTrigger）がない
3. 各ページでレイアウト構造が統一されていない

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph ProtectedLayout
        SidebarProvider
        AppSidebar[AppSidebar 固定サイドバー]
        SidebarInset[SidebarInset overflow-auto]
    end

    subgraph PageContent
        AdminHeader[AdminHeader 共通ヘッダー]
        ScrollableContent[Scrollable Content]
    end

    SidebarProvider --> AppSidebar
    SidebarProvider --> SidebarInset
    SidebarInset --> AdminHeader
    SidebarInset --> ScrollableContent
    AdminHeader --> SidebarTrigger[SidebarTrigger]
    AdminHeader --> Breadcrumb[Breadcrumb]
```

**Architecture Integration**:
- Selected pattern: 共通コンポーネント + レイアウトCSS修正
- Existing patterns preserved: shadcn/ui Sidebar、Next.js App Router layouts
- New components rationale: `AdminHeader`で統一されたヘッダー構造を提供
- Steering compliance: Tailwind CSSによるスタイリング、shadcn/uiコンポーネント活用

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| UI Framework | React 19 | コンポーネント構造 | 既存 |
| Styling | Tailwind CSS v4 | レイアウトクラス | 既存 |
| Component Library | shadcn/ui | SidebarTrigger, Breadcrumb | 既存 |

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1 | 縦スクロールバー表示 | SidebarInset | - | - |
| 1.2 | 横スクロールバー表示 | SidebarInset | - | - |
| 1.3 | ヘッダー固定表示 | AdminHeader | Props | - |
| 1.4 | サイドバー固定表示 | SidebarInset | - | - |
| 2.1 | 全ページにトリガー表示 | AdminHeader | Props | - |
| 2.2 | クリックで開閉 | SidebarTrigger | - | - |
| 2.3 | キーボードショートカット | SidebarProvider | - | - |
| 2.4 | Cookie保存 | SidebarProvider | - | - |
| 3.1 | 共通ヘッダー使用 | AdminHeader | Props | - |
| 3.2 | ヘッダー構成要素 | AdminHeader | Props | - |
| 3.3 | ヘッダー高さ固定 | AdminHeader | - | - |
| 3.4 | モバイルシートメニュー | SidebarTrigger | - | - |
| 4.1 | リサイズ時レイアウト維持 | SidebarInset | - | - |
| 4.2 | テーブル横スクロール | SidebarInset | - | - |
| 4.3 | body スクロール無効化 | SidebarInset | - | - |

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------------|--------|--------------|------------------|-----------|
| SidebarInset | UI/Layout | スクロール可能なコンテンツエリア | 1.1-1.4, 4.1-4.3 | shadcn/ui (P0) | - |
| AdminHeader | UI/Layout | 共通ページヘッダー | 2.1, 3.1-3.4 | SidebarTrigger (P0), Breadcrumb (P1) | Props |

### UI Layer

#### SidebarInset（CSS修正）

| Field | Detail |
|-------|--------|
| Intent | スクロール可能なメインコンテンツエリアを提供 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 4.1, 4.2, 4.3 |

**Responsibilities & Constraints**
- メインコンテンツエリアのスクロールコンテナとして機能
- サイドバーとは独立したスクロールコンテキストを維持
- ヘッダーが固定表示されるようflexレイアウトを維持

**Dependencies**
- External: shadcn/ui — Sidebarコンポーネントの一部 (P0)

**Implementation Notes**
- CSSクラス変更: `overflow-hidden` → `overflow-auto`
- 既存のflex構造は維持: `flex w-full flex-1 flex-col min-h-0 max-h-svh`

#### AdminHeader（新規コンポーネント）

| Field | Detail |
|-------|--------|
| Intent | 全ページで統一されたヘッダーを提供 |
| Requirements | 2.1, 3.1, 3.2, 3.3, 3.4 |

**Responsibilities & Constraints**
- SidebarTrigger、セパレーター、パンくずリストを表示
- 高さ64px（折りたたみ時48px）で固定表示
- パンくずリストの内容は各ページから受け取る

**Dependencies**
- External: SidebarTrigger — サイドバー開閉ボタン (P0)
- External: Breadcrumb — パンくずリストコンポーネント (P1)
- External: Separator — 区切り線 (P2)

**Contracts**: State [x]

##### Props Interface

```typescript
interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface AdminHeaderProps {
  breadcrumbs: BreadcrumbItem[];
}
```

**Implementation Notes**
- ダッシュボードのヘッダー構造をそのまま抽出
- `shrink-0`で高さを固定し、スクロールの影響を受けないようにする
- モバイル表示時はSidebarTriggerがシートメニューを開く（既存機能）

## CSS Changes Summary

```diff
// components/ui/sidebar.tsx - SidebarInset
- "bg-background relative flex w-full flex-1 flex-col min-h-0 max-h-svh overflow-hidden"
+ "bg-background relative flex w-full flex-1 flex-col min-h-0 max-h-svh overflow-auto"
```

## Error Handling

### Error Strategy
この機能はCSSレイアウト修正と新規UIコンポーネントのため、ランタイムエラーは発生しない。

### Monitoring
- ブラウザの開発者ツールでレイアウトを確認
- 異なる画面サイズでの動作確認
- スクロール位置がリサイズ時に正しく維持されることを確認

## Testing Strategy

### Visual/Manual Tests
1. 長いコンテンツ（候補者一覧100件など）で縦スクロールが機能することを確認
2. 広いテーブル（多数のカラム）で横スクロールが機能することを確認
3. スクロール中にヘッダーが固定表示されることを確認
4. スクロール中にサイドバーが影響を受けないことを確認
5. SidebarTriggerをクリックしてサイドバーが開閉することを確認
6. Ctrl+B（Cmd+B）でサイドバーが開閉することを確認
7. ブラウザリロード後にサイドバーの開閉状態が復元されることを確認
8. モバイルサイズでSidebarTriggerがシートメニューを開くことを確認
9. ブラウザウィンドウのリサイズでレイアウトが崩れないことを確認

### Browser Compatibility
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
