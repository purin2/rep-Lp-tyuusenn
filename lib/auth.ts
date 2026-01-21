"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

// 開発用モックユーザー
const MOCK_USER = {
  id: "dev-user-001",
  email: "admin@test.com",
  user_metadata: {
    full_name: "開発者",
    avatar_url: "/avatars/shadcn.jpg",
  },
}

function isDevMode(): boolean {
  return process.env.SKIP_AUTH === "true"
}

export async function login(
  _prevState: { error: string } | null,
  formData: FormData
): Promise<{ error: string } | null> {
  // 開発モード: 認証スキップ
  if (isDevMode()) {
    redirect("/recruitment")
  }

  const email = formData.get("email") as string
  const password = formData.get("password") as string

  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: "メールアドレスまたはパスワードが正しくありません" }
  }

  redirect("/dashboard")
}

export async function logout(): Promise<void> {
  // 開発モード: ログインページにリダイレクトのみ
  if (isDevMode()) {
    redirect("/login")
  }

  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}

export async function isAuthenticated(): Promise<boolean> {
  // 開発モード: 常に認証済み
  if (isDevMode()) {
    return true
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return !!user
}

export async function getUser() {
  // 開発モード: モックユーザーを返す
  if (isDevMode()) {
    return MOCK_USER
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}
