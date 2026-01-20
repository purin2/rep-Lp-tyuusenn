"use server"

import { db } from "@/db"
import { users } from "@/db/schema"
import { getUser } from "@/lib/auth"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

export type Position = "executive_partner" | "partner" | "senior_manager" | "manager" | "senior_staff" | "staff"

export async function getUsers() {
  return db.select().from(users).orderBy(users.createdAt)
}

export async function createUser(data: {
  email: string
  name: string
  role: "owner" | "admin" | "user"
  position: Position | null
  isPartner: boolean
  password: string
}) {
  const currentUser = await getCurrentUserWithRole()
  if (!currentUser || currentUser.role !== "owner") {
    return { error: "権限がありません" }
  }

  try {
    // Supabase Authでユーザーを作成
    const supabase = await createClient()
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    })

    if (authError) {
      return { error: authError.message }
    }

    if (!authData.user) {
      return { error: "ユーザーの作成に失敗しました" }
    }

    // DBにユーザー情報を保存
    await db.insert(users).values({
      id: authData.user.id,
      email: data.email,
      name: data.name,
      role: data.role,
      position: data.position,
      isPartner: data.isPartner,
    })

    revalidatePath("/users")
    return { success: true }
  } catch (error) {
    console.error("Failed to create user:", error)
    return { error: "ユーザーの作成に失敗しました" }
  }
}

export async function updateUserPosition(userId: string, position: Position | null) {
  const currentUser = await getCurrentUserWithRole()
  if (!currentUser || currentUser.role !== "owner") {
    return { error: "権限がありません" }
  }

  await db
    .update(users)
    .set({ position, updatedAt: new Date() })
    .where(eq(users.id, userId))

  revalidatePath("/users")
  return { success: true }
}

export async function updateUserPartner(userId: string, isPartner: boolean) {
  const currentUser = await getCurrentUserWithRole()
  if (!currentUser || currentUser.role !== "owner") {
    return { error: "権限がありません" }
  }

  await db
    .update(users)
    .set({ isPartner, updatedAt: new Date() })
    .where(eq(users.id, userId))

  revalidatePath("/users")
  return { success: true }
}

export async function getCurrentUserWithRole() {
  const authUser = await getUser()
  if (!authUser) return null

  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, authUser.id))
    .limit(1)

  return dbUser || null
}

export async function updateUserRole(userId: string, role: "owner" | "admin" | "user") {
  const currentUser = await getCurrentUserWithRole()
  if (!currentUser || currentUser.role !== "owner") {
    return { error: "権限がありません" }
  }

  // Prevent owner from changing their own role
  if (currentUser.id === userId) {
    return { error: "自分のロールは変更できません" }
  }

  await db
    .update(users)
    .set({ role, updatedAt: new Date() })
    .where(eq(users.id, userId))

  revalidatePath("/users")
  return { success: true }
}

export async function deleteUser(userId: string) {
  const currentUser = await getCurrentUserWithRole()
  if (!currentUser || currentUser.role !== "owner") {
    return { error: "権限がありません" }
  }

  // Prevent owner from deleting themselves
  if (currentUser.id === userId) {
    return { error: "自分自身は削除できません" }
  }

  await db.delete(users).where(eq(users.id, userId))

  revalidatePath("/users")
  return { success: true }
}
