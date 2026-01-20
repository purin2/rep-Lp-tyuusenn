"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus } from "lucide-react"
import { addClientMember, type AssignmentRole } from "./actions"
import { toast } from "sonner"

type Position = "executive_partner" | "partner" | "senior_manager" | "manager" | "senior_staff" | "staff"

type User = {
  id: string
  email: string
  name: string | null
  position: Position | null
  isPartner: boolean
}

type AddMemberDialogProps = {
  clientId: string
  availableUsers: User[]
}

const positionLabels: Record<Position, string> = {
  executive_partner: "統括代表社員",
  partner: "パートナー",
  senior_manager: "シニアマネージャー",
  manager: "マネージャー",
  senior_staff: "シニアスタッフ",
  staff: "スタッフ",
}

export function AddMemberDialog({ clientId, availableUsers }: AddMemberDialogProps) {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState<string>("")
  const [assignmentRole, setAssignmentRole] = useState<AssignmentRole>("worker")

  const selectedUser = availableUsers.find((u) => u.id === selectedUserId)

  const resetForm = () => {
    setSelectedUserId("")
    setAssignmentRole("worker")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUserId) return

    setIsLoading(true)
    const result = await addClientMember(clientId, selectedUserId, assignmentRole)
    setIsLoading(false)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("メンバーを追加しました")
      resetForm()
      setOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
      setOpen(newOpen)
      if (!newOpen) resetForm()
    }}>
      <DialogTrigger asChild>
        <Button disabled={availableUsers.length === 0}>
          <Plus className="mr-2 size-4" />
          メンバー追加
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>メンバー追加</DialogTitle>
            <DialogDescription>
              このクライアントにアサインするメンバーを選択してください。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="user">ユーザー</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="ユーザーを選択" />
                </SelectTrigger>
                <SelectContent>
                  {availableUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      <div className="flex items-center gap-2">
                        <span>{user.name || user.email}</span>
                        {user.position && (
                          <span className="text-muted-foreground text-xs">
                            ({positionLabels[user.position]})
                          </span>
                        )}
                        {user.isPartner && (
                          <span className="text-xs text-blue-600">[P]</span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="role">アサイン役割</Label>
              <Select value={assignmentRole} onValueChange={(v) => setAssignmentRole(v as AssignmentRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reviewer">レビュワー</SelectItem>
                  <SelectItem value="worker">作業担当</SelectItem>
                  <SelectItem
                    value="signer"
                    disabled={!selectedUser?.isPartner}
                  >
                    Signer {selectedUser && !selectedUser.isPartner && "(要パートナー)"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {selectedUser && (
              <div className="text-muted-foreground text-sm">
                <p>選択中: {selectedUser.name || selectedUser.email}</p>
                {selectedUser.position && (
                  <p>役職: {positionLabels[selectedUser.position]}</p>
                )}
                <p>パートナー: {selectedUser.isPartner ? "はい" : "いいえ"}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              キャンセル
            </Button>
            <Button type="submit" disabled={isLoading || !selectedUserId}>
              {isLoading ? "追加中..." : "追加"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
