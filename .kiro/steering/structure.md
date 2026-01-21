# Project Structure

## Organization Philosophy

Next.js App Router規約に準拠したルートベース構成。機能別ページは`app/`配下、再利用可能コンポーネントは`components/`、ユーティリティは`lib/`に配置。

## Directory Patterns

### App Routes (`/app/`)
**Location**: `/app/(protected)/`, `/app/(auth)/`, `/app/(public)/`
**Purpose**: Route Groupsによる認証状態別レイアウト分離
**Example**: `(protected)/dashboard/page.tsx` - 認証必須ページ

### UI Components (`/components/ui/`)
**Location**: `/components/ui/`
**Purpose**: shadcn/ui由来の汎用UIプリミティブ
**Example**: `button.tsx`, `dialog.tsx`, `sidebar.tsx`

### Feature Components (`/components/`)
**Location**: `/components/`（ui/以外）
**Purpose**: アプリ固有の機能コンポーネント
**Example**: `app-sidebar.tsx`, `nav-user.tsx`

### Library Utilities (`/lib/`)
**Location**: `/lib/`
**Purpose**: 共通ロジック、外部サービス連携
**Example**: `lib/supabase/server.ts`, `lib/auth.ts`

### Database (`/db/`)
**Location**: `/db/`
**Purpose**: Drizzle ORMスキーマ、マイグレーション
**Example**: `schema.ts`, `migrations/`

## Naming Conventions

- **Files**: kebab-case (`nav-user.tsx`)
- **Components**: PascalCase (`NavUser`)
- **Functions**: camelCase (`getUser`)

## Import Organization

```typescript
// 外部ライブラリ
import { redirect } from "next/navigation"
import { createServerClient } from "@supabase/ssr"

// 内部モジュール（絶対パス）
import { AppSidebar } from "@/components/app-sidebar"
import { getUser } from "@/lib/auth"

// 相対インポート（同階層のみ）
import { SomeLocalComponent } from "./some-local"
```

**Path Aliases**:
- `@/*`: プロジェクトルートからの絶対パス

## Code Organization Principles

- **Server/Client分離**: `"use server"` / `"use client"` ディレクティブ明示
- **Route Groups**: 認証状態でレイアウト分離（`(protected)`, `(auth)`, `(public)`）
- **Colocation**: ページ固有コンポーネントは同ディレクトリに配置

---
_Document patterns, not file trees. New files following patterns shouldn't require updates_
