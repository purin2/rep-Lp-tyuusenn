"use server"

import { db } from "@/db"
import { clients, clientUsers, users } from "@/db/schema"
import { getUser } from "@/lib/auth"
import { eq, and, inArray } from "drizzle-orm"
import { revalidatePath } from "next/cache"

export type AssignmentRole = "reviewer" | "worker" | "signer"

export async function getClient(clientId: string) {
  const [client] = await db
    .select()
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1)
  return client || null
}

export async function getClientMembers(clientId: string) {
  const members = await db
    .select({
      id: clientUsers.id,
      userId: clientUsers.userId,
      assignmentRole: clientUsers.assignmentRole,
      createdAt: clientUsers.createdAt,
      user: {
        id: users.id,
        email: users.email,
        name: users.name,
        position: users.position,
        isPartner: users.isPartner,
      },
    })
    .from(clientUsers)
    .innerJoin(users, eq(clientUsers.userId, users.id))
    .where(eq(clientUsers.clientId, clientId))
    .orderBy(clientUsers.assignmentRole, users.name)

  return members
}

export async function getAllUsers() {
  return db.select().from(users).orderBy(users.name)
}

export async function addClientMember(
  clientId: string,
  userId: string,
  assignmentRole: AssignmentRole
) {
  const currentUser = await getUser()
  if (!currentUser) {
    return { error: "認証が必要です" }
  }

  // Check if user is Partner for Signer role
  if (assignmentRole === "signer") {
    const [user] = await db
      .select({ isPartner: users.isPartner })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)

    if (!user?.isPartner) {
      return { error: "Signerにはパートナーのみ設定できます" }
    }
  }

  try {
    await db.insert(clientUsers).values({
      clientId,
      userId,
      assignmentRole,
    })

    revalidatePath(`/clients/${clientId}/members`)
    return { success: true }
  } catch (error) {
    // Handle unique constraint violation
    if ((error as { code?: string }).code === "23505") {
      return { error: "このユーザーは既にこの役割でアサインされています" }
    }
    console.error("Failed to add client member:", error)
    return { error: "メンバーの追加に失敗しました" }
  }
}

export async function removeClientMember(clientId: string, membershipId: string) {
  const currentUser = await getUser()
  if (!currentUser) {
    return { error: "認証が必要です" }
  }

  await db.delete(clientUsers).where(
    and(
      eq(clientUsers.id, membershipId),
      eq(clientUsers.clientId, clientId)
    )
  )

  revalidatePath(`/clients/${clientId}/members`)
  return { success: true }
}

export async function updateMemberRole(
  clientId: string,
  membershipId: string,
  newRole: AssignmentRole
) {
  const currentUser = await getUser()
  if (!currentUser) {
    return { error: "認証が必要です" }
  }

  // Get the membership to check user
  const [membership] = await db
    .select({ userId: clientUsers.userId })
    .from(clientUsers)
    .where(eq(clientUsers.id, membershipId))
    .limit(1)

  if (!membership) {
    return { error: "メンバーが見つかりません" }
  }

  // Check if user is Partner for Signer role
  if (newRole === "signer") {
    const [user] = await db
      .select({ isPartner: users.isPartner })
      .from(users)
      .where(eq(users.id, membership.userId))
      .limit(1)

    if (!user?.isPartner) {
      return { error: "Signerにはパートナーのみ設定できます" }
    }
  }

  try {
    await db
      .update(clientUsers)
      .set({ assignmentRole: newRole, updatedAt: new Date() })
      .where(
        and(
          eq(clientUsers.id, membershipId),
          eq(clientUsers.clientId, clientId)
        )
      )

    revalidatePath(`/clients/${clientId}/members`)
    return { success: true }
  } catch (error) {
    // Handle unique constraint violation
    if ((error as { code?: string }).code === "23505") {
      return { error: "このユーザーは既にこの役割でアサインされています" }
    }
    console.error("Failed to update member role:", error)
    return { error: "役割の変更に失敗しました" }
  }
}
