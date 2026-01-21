# Technology Stack

## Architecture

Next.js App Routerベースのフルスタックアプリケーション。Supabase BaaSを認証・データベース基盤として活用。

## Core Technologies

- **Language**: TypeScript (strict mode)
- **Framework**: Next.js 16 (App Router)
- **Runtime**: Node.js
- **Database**: PostgreSQL (Supabase)
- **ORM**: Drizzle ORM
- **Auth**: Supabase Auth

## Key Libraries

- **UI**: shadcn/ui + Radix UI primitives
- **Styling**: Tailwind CSS v4
- **Forms**: react-hook-form + Zod validation

## Development Standards

### Type Safety
- TypeScript strict mode有効
- 型定義は明示的に記述

### Code Quality
- ESLint (Next.js config)

## Development Environment

### Required Tools
- Node.js
- pnpm (パッケージマネージャー)
- Supabase CLI (ローカル開発)

### Common Commands
```bash
# Dev: pnpm dev
# Build: pnpm build
# Lint: pnpm lint
# DB Migration: pnpm db:migrate
# DB Studio: pnpm db:studio
```

## Key Technical Decisions

- **App Router採用**: RSC (React Server Components) によるサーバーサイドデータフェッチ
- **Supabase選択**: 認証・DB・ストレージを統合BaaSで管理
- **shadcn/ui採用**: カスタマイズ可能なUIコンポーネント（`components/ui/`にコピー）
- **Drizzle ORM**: 型安全なDB操作、マイグレーション管理

---
_Document standards and patterns, not every dependency_
