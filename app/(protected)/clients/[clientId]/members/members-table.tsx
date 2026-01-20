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
import { Trash2 } from "lucide-react"
import { removeClientMember, updateMemberRole, type AssignmentRole } from "./actions"
import { toast } from "sonner"

type Position = "executive_partner" | "partner" | "senior_manager" | "manager" | "senior_staff" | "staff"

type Member = {
  id: string
  userId: string
  assignmentRole: AssignmentRole
  createdAt: Date
  user: {
    id: string
    email: string
    name: string | null
    position: Position | null
    isPartner: boolean
  }
}

type MembersTableProps = {
  members: Member[]
  clientId: string
}

const roleLabels: Record<AssignmentRole, string> = {
  reviewer: "レビュワー",
  worker: "作業担当",
  signer: "Signer",
}

const roleBadgeVariant: Record<AssignmentRole, "default" | "secondary" | "outline"> = {
  signer: "default",
  reviewer: "secondary",
  worker: "outline",
}

const positionLabels: Record<Position, string> = {
  executive_partner: "統括代表社員",
  partner: "パートナー",
  senior_manager: "シニアマネージャー",
  manager: "マネージャー",
  senior_staff: "シニアスタッフ",
  staff: "スタッフ",
}

export function MembersTable({ members, clientId }: MembersTableProps) {
  const [isUpdating, setIsUpdating] = useState<string | null>(null)

  const handleRoleChange = async (membershipId: string, role: AssignmentRole) => {
    setIsUpdating(membershipId)
    const result = await updateMemberRole(clientId, membershipId, role)
    setIsUpdating(null)

    if (result.error) {
      toast.error(result.error)
    }
  }

  const handleRemove = async (membershipId: string) => {
    const result = await removeClientMember(clientId, membershipId)
    if (result.error) {
      toast.error(result.error)
    }
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>名前</TableHead>
          <TableHead>メールアドレス</TableHead>
          <TableHead>役職</TableHead>
          <TableHead>パートナー</TableHead>
          <TableHead>アサイン役割</TableHead>
          <TableHead className="w-[100px]">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member.id}>
            <TableCell>
              {member.user.name || "-"}
            </TableCell>
            <TableCell>{member.user.email}</TableCell>
            <TableCell>
              {member.user.position ? (
                <Badge variant="outline">{positionLabels[member.user.position]}</Badge>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
            <TableCell>
              {member.user.isPartner ? (
                <Badge>パートナー</Badge>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
            <TableCell>
              <Select
                value={member.assignmentRole}
                onValueChange={(value) =>
                  handleRoleChange(member.id, value as AssignmentRole)
                }
                disabled={isUpdating === member.id}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reviewer">レビュワー</SelectItem>
                  <SelectItem value="worker">作業担当</SelectItem>
                  <SelectItem
                    value="signer"
                    disabled={!member.user.isPartner}
                  >
                    Signer {!member.user.isPartner && "(要パートナー)"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </TableCell>
            <TableCell>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Trash2 className="size-4 text-red-500" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>メンバーを削除</AlertDialogTitle>
                    <AlertDialogDescription>
                      {member.user.name || member.user.email} をこのクライアントから削除しますか？
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>キャンセル</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => handleRemove(member.id)}
                      className="bg-red-500 hover:bg-red-600"
                    >
                      削除
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
