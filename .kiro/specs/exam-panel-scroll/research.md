# Research & Design Decisions

## Summary
- **Feature**: `exam-panel-scroll`
- **Discovery Scope**: Simple Addition（既存UIのレイアウト修正）
- **Key Findings**:
  - 左側パネルは既に`ScrollArea`コンポーネントを使用しているが、親要素の高さ制約が不十分
  - 右側エディタパネルは`flex-1`で高さを確保しているが、Monaco Editorの`height="100%"`が親コンテキストなしで機能していない
  - メインコンテナの`overflow-hidden`は設定されているが、子要素のflex構造が不適切

## Research Log

### 現在のレイアウト構造分析
- **Context**: スクロールできない問題の根本原因調査
- **Sources Consulted**: `app/(test)/test/[token]/exam/exam-client.tsx`
- **Findings**:
  - メインコンテナ: `flex h-screen flex-col` → 正しい
  - コンテンツエリア: `flex flex-1 overflow-hidden` → 正しい
  - 左パネル: `flex w-1/2 flex-col border-r` → `overflow-hidden`が不足
  - 右パネル: `flex w-1/2 flex-col` → `overflow-hidden`が不足
  - ScrollAreaの親: 問題タブのborderの後に`flex-1`がなく、高さコンテキストが不明確
- **Implications**: 各パネルに`overflow-hidden`を追加し、内部スクロールコンテナに`flex-1`を適用する必要がある

### shadcn/ui ScrollAreaの使用方法
- **Context**: 正しいScrollArea使用パターンの確認
- **Sources Consulted**: shadcn/ui公式ドキュメント、Radix UI ScrollArea
- **Findings**:
  - ScrollAreaは親要素から高さを継承する必要がある
  - `className="flex-1"`で残りの高さを占有させる
  - `h-full`または明示的な高さが必要
- **Implications**: ScrollAreaの親にflex構造と高さ指定を確保

### Monaco Editorの高さ管理
- **Context**: エディタが正しくスクロールするための条件
- **Sources Consulted**: @monaco-editor/react
- **Findings**:
  - `height="100%"`は親要素に明示的な高さコンテキストが必要
  - `automaticLayout: true`は既に設定済み（リサイズ対応）
  - 親divに`flex-1 overflow-hidden`を設定することで機能する
- **Implications**: エディタラッパーのdivを`flex-1`で確保

## Design Decisions

### Decision: CSSのみでの修正アプローチ
- **Context**: スクロール問題の修正方法
- **Alternatives Considered**:
  1. コンポーネント構造の大幅な変更
  2. 固定高さ（px）の使用
  3. CSSクラスの調整のみ
- **Selected Approach**: CSSクラスの調整のみ（Tailwind CSS）
- **Rationale**:
  - 既存のコンポーネント構造は正しい
  - shadcn/ui ScrollAreaは既に使用されている
  - 問題は高さコンテキストとoverflow設定の不足のみ
- **Trade-offs**: 最小限の変更で済むが、根本的な構造問題があれば再発の可能性
- **Follow-up**: 長い問題文と長いコードでの動作確認

## Risks & Mitigations
- 他の画面サイズでレイアウト崩れ → リサイズテストで検証
- ブラウザ互換性 → 主要ブラウザ（Chrome, Firefox, Safari）で確認

## References
- [shadcn/ui ScrollArea](https://ui.shadcn.com/docs/components/scroll-area)
- [Monaco Editor React](https://github.com/suren-atoyan/monaco-react)
- [CSS Flexbox Layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Flexible_Box_Layout)
