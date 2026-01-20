"use client"

import { useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Trash2 } from "lucide-react"
import { updateUserRole, deleteUser, updateUserPosition, updateUserPartner, type Position } from "./actions"

type User = {
  id: string
  email: string
  name: string | null
  role: "owner" | "admin" | "user"
  position: Position | null
  isPartner: boolean
  createdAt: Date
  updatedAt: Date
}

type UsersTableProps = {
  users: User[]
  currentUserId: string | undefined
  isOwner: boolean
}

const roleLabels = {
  owner: "オーナー",
  admin: "管理者",
  user: "ユーザー",
}

const roleBadgeVariant = {
  owner: "default" as const,
  admin: "secondary" as const,
  user: "outline" as const,
}

const positionLabels: Record<Position, string> = {
  executive_partner: "統括代表社員",
  partner: "パートナー",
  senior_manager: "シニアマネージャー",
  manager: "マネージャー",
  senior_staff: "シニアスタッフ",
  staff: "スタッフ",
}

export function UsersTable({ users, currentUserId, isOwner }: UsersTableProps) {
  const [isUpdating, setIsUpdating] = useState<string | null>(null)

  const handleRoleChange = async (userId: string, role: "owner" | "admin" | "user") => {
    setIsUpdating(userId)
    await updateUserRole(userId, role)
    setIsUpdating(null)
  }

  const handlePositionChange = async (userId: string, position: string) => {
    setIsUpdating(userId)
    const positionValue = position === "none" ? null : position as Position
    await updateUserPosition(userId, positionValue)
    setIsUpdating(null)
  }

  const handlePartnerChange = async (userId: string, checked: boolean) => {
    setIsUpdating(userId)
    await updateUserPartner(userId, checked)
    setIsUpdating(null)
  }

  const handleDelete = async (userId: string) => {
    await deleteUser(userId)
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>名前</TableHead>
          <TableHead>メールアドレス</TableHead>
          <TableHead>ロール</TableHead>
          <TableHead>役職</TableHead>
          <TableHead className="text-center">パートナー</TableHead>
          <TableHead>作成日</TableHead>
          {isOwner && <TableHead className="w-[100px]">操作</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              {user.name || "-"}
              {user.id === currentUserId && (
                <span className="text-muted-foreground ml-2 text-xs">(あなた)</span>
              )}
            </TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>
              {isOwner && user.id !== currentUserId ? (
                <Select
                  value={user.role}
                  onValueChange={(value) =>
                    handleRoleChange(user.id, value as "owner" | "admin" | "user")
                  }
                  disabled={isUpdating === user.id}
                >
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="owner">オーナー</SelectItem>
                    <SelectItem value="admin">管理者</SelectItem>
                    <SelectItem value="user">ユーザー</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge variant={roleBadgeVariant[user.role]}>
                  {roleLabels[user.role]}
                </Badge>
              )}
            </TableCell>
            <TableCell>
              {isOwner ? (
                <Select
                  value={user.position || "none"}
                  onValueChange={(value) => handlePositionChange(user.id, value)}
                  disabled={isUpdating === user.id}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="未設定" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">未設定</SelectItem>
                    <SelectItem value="executive_partner">統括代表社員</SelectItem>
                    <SelectItem value="partner">パートナー</SelectItem>
                    <SelectItem value="senior_manager">シニアマネージャー</SelectItem>
                    <SelectItem value="manager">マネージャー</SelectItem>
                    <SelectItem value="senior_staff">シニアスタッフ</SelectItem>
                    <SelectItem value="staff">スタッフ</SelectItem>
                  </SelectContent>
                </Select>
              ) : user.position ? (
                <Badge variant="outline">{positionLabels[user.position]}</Badge>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
            <TableCell className="text-center">
              {isOwner ? (
                <Checkbox
                  checked={user.isPartner}
                  onCheckedChange={(checked) =>
                    handlePartnerChange(user.id, checked === true)
                  }
                  disabled={isUpdating === user.id}
                />
              ) : user.isPartner ? (
                <Badge>パートナー</Badge>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
            <TableCell>
              {user.createdAt.toLocaleString("ja-JP")}
            </TableCell>
            {isOwner && (
              <TableCell>
                {user.id !== currentUserId && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <Trash2 className="size-4 text-red-500" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>ユーザーを削除</AlertDialogTitle>
                        <AlertDialogDescription>
                          {user.name || user.email} を削除しますか？
                          この操作は取り消せません。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>キャンセル</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(user.id)}
                          className="bg-red-500 hover:bg-red-600"
                        >
                          削除
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
