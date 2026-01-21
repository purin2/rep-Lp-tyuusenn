# Design Document: exam-panel-scroll

## Overview

**Purpose**: 候補者テスト画面の左右パネル（問題文・コードエディタ）に独立したスクロール機能を提供し、長いコンテンツを快適に閲覧・編集可能にする。

**Users**: 候補者がプログラミングテストを受験する際に、問題文を参照しながらコードを編集するワークフローで使用。

**Impact**: 既存の`exam-client.tsx`のCSSクラスを調整し、flexレイアウトの高さコンテキストとoverflow設定を修正。

### Goals
- 問題パネルの独立スクロール実現
- コードエディタパネルの独立スクロール実現
- 左右パネル間のスクロール分離
- ヘッダー固定とレイアウト安定性の維持

### Non-Goals
- パネル幅のリサイズ機能（ドラッグ）
- スクロール位置の永続化
- 横スクロールの対応

## Architecture

### Existing Architecture Analysis

現在の`exam-client.tsx`レイアウト構造:

```
div.flex.h-screen.flex-col          // メインコンテナ（✓正しい）
├── header                           // ヘッダー（固定）
└── div.flex.flex-1.overflow-hidden  // コンテンツエリア（✓正しい）
    ├── div.flex.w-1/2.flex-col      // 左パネル（❌overflow-hidden不足）
    │   ├── div.border-b             // 問題タブ
    │   └── ScrollArea.flex-1        // 問題文（❌親の高さコンテキスト不明確）
    └── div.flex.w-1/2.flex-col      // 右パネル（❌overflow-hidden不足）
        ├── div.border-b             // エディタヘッダー
        ├── div.flex-1               // Monaco Editor（❌overflow-hidden不足）
        └── div.border-t             // エディタフッター
```

**問題点**:
1. 左右パネルに`overflow-hidden`がなく、コンテンツがはみ出す
2. ScrollAreaとMonaco Editorの親要素に適切な高さコンテキストがない

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph ExamScreen
        Header[ヘッダー 固定]
        subgraph ContentArea[コンテンツエリア flex-1 overflow-hidden]
            subgraph LeftPanel[左パネル w-1/2 overflow-hidden]
                ProblemTabs[問題タブ 固定]
                ProblemScroll[ScrollArea flex-1]
            end
            subgraph RightPanel[右パネル w-1/2 overflow-hidden]
                EditorHeader[エディタヘッダー 固定]
                EditorWrapper[Monaco Wrapper flex-1 overflow-hidden]
                EditorFooter[エディタフッター 固定]
            end
        end
    end
```

**Architecture Integration**:
- Selected pattern: Flexboxレイアウトによる高さ分配（既存パターン維持）
- 修正箇所: overflow設定とflex高さコンテキストの追加のみ
- Existing patterns preserved: shadcn/ui ScrollArea、Monaco Editor設定
- Steering compliance: Tailwind CSSによるスタイリング維持

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| UI Framework | React 19 | コンポーネント構造 | 既存 |
| Styling | Tailwind CSS v4 | レイアウトクラス | 既存 |
| Scroll Component | shadcn/ui ScrollArea | 問題パネルスクロール | 既存 |
| Code Editor | @monaco-editor/react | エディタスクロール | 既存 |

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1 | 問題パネルスクロールバー表示 | LeftPanel, ScrollArea | - | - |
| 1.2 | 問題パネルのみスクロール | LeftPanel | - | - |
| 1.3 | 問題切替時スクロールリセット | ScrollArea | useEffect | 問題選択 |
| 1.4 | 問題タブ固定表示 | ProblemTabs | - | - |
| 2.1 | エディタスクロールバー表示 | RightPanel, MonacoEditor | - | - |
| 2.2 | エディタのみスクロール | RightPanel | - | - |
| 2.3 | 行番号同期スクロール | MonacoEditor | - | - |
| 3.1 | 独立スクロールコンテナ | LeftPanel, RightPanel | - | - |
| 3.2 | パネル間スクロール独立 | ContentArea | - | - |
| 3.3 | body スクロール無効化 | ExamScreen | - | - |
| 4.1 | ヘッダー固定 | Header | - | - |
| 4.2 | 50:50 比率維持 | ContentArea | - | - |
| 4.3 | パネル境界線表示 | LeftPanel | - | - |

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------------|--------|--------------|------------------|-----------|
| ExamClient | UI | 試験画面全体のレイアウト管理 | 3.3, 4.1 | React, Tailwind | State |
| ContentArea | UI/Layout | 左右パネルのflexコンテナ | 3.2, 4.2 | - | - |
| LeftPanel | UI/Layout | 問題パネルのスクロールコンテナ | 1.1-1.4, 3.1, 4.3 | ScrollArea | State |
| RightPanel | UI/Layout | エディタパネルのスクロールコンテナ | 2.1-2.3, 3.1 | MonacoEditor | - |

### UI Layer

#### LeftPanel（問題パネル）

| Field | Detail |
|-------|--------|
| Intent | 問題文の独立スクロール領域を提供 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 3.1, 4.3 |

**Responsibilities & Constraints**
- 問題タブを上部に固定表示
- 問題文をScrollArea内でスクロール可能に
- 問題切替時にスクロール位置をリセット

**Dependencies**
- Inbound: ExamClient — 問題データ、選択状態 (P0)
- External: shadcn/ui ScrollArea — スクロールコンポーネント (P0)

**Contracts**: State [x]

##### State Management

```typescript
// スクロールリセット用のref
const scrollAreaRef = useRef<HTMLDivElement>(null);

// 問題切替時のスクロールリセット
useEffect(() => {
  if (scrollAreaRef.current) {
    scrollAreaRef.current.scrollTop = 0;
  }
}, [currentProblemId]);
```

**Implementation Notes**
- CSSクラス変更: `flex w-1/2 flex-col border-r` → `flex w-1/2 flex-col border-r overflow-hidden`
- ScrollAreaに`className="flex-1"`を確保（既存）
- scrollAreaRefをScrollAreaのviewportに設定してリセット機能を実装

#### RightPanel（エディタパネル）

| Field | Detail |
|-------|--------|
| Intent | コードエディタの独立スクロール領域を提供 |
| Requirements | 2.1, 2.2, 2.3, 3.1 |

**Responsibilities & Constraints**
- エディタヘッダー（言語選択、フォントサイズ）を上部に固定
- Monaco Editorが残りの高さを占有してスクロール
- エディタフッターを下部に固定

**Dependencies**
- Inbound: ExamClient — コード、言語設定 (P0)
- External: @monaco-editor/react — コードエディタ (P0)

**Contracts**: State [x]

**Implementation Notes**
- CSSクラス変更: `flex w-1/2 flex-col` → `flex w-1/2 flex-col overflow-hidden`
- エディタラッパー: `flex-1` → `flex-1 overflow-hidden`（またはmin-h-0追加）
- Monaco Editorは既に`height="100%"`と`automaticLayout: true`が設定済み

## CSS Changes Summary

```diff
// メインコンテンツエリア（変更なし）
<div className="flex flex-1 overflow-hidden">

// 左パネル
- <div className="flex w-1/2 flex-col border-r">
+ <div className="flex w-1/2 flex-col border-r overflow-hidden">

// 右パネル
- <div className="flex w-1/2 flex-col">
+ <div className="flex w-1/2 flex-col overflow-hidden">

// エディタラッパー
- <div className="flex-1">
+ <div className="flex-1 min-h-0">
```

## Error Handling

### Error Strategy
この機能はCSSレイアウト修正のため、ランタイムエラーは発生しない。

### Monitoring
- ブラウザの開発者ツールでレイアウトを確認
- 異なる画面サイズでの動作確認

## Testing Strategy

### Visual/Manual Tests
1. 長い問題文（全入出力例を含む）で左パネルがスクロール可能か確認
2. 長いコード（100行以上）でエディタがスクロール可能か確認
3. 左パネルをスクロール中に右パネルが影響を受けないか確認
4. 右パネルをスクロール中に左パネルが影響を受けないか確認
5. 問題タブを切り替えた時に左パネルのスクロール位置がリセットされるか確認
6. ブラウザウィンドウをリサイズした時にレイアウトが崩れないか確認
7. 問題タブとエディタヘッダーが常に表示されているか確認

### Browser Compatibility
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
