"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { orgApi } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import type { OrgMember, OrgRole } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { UserPlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { id as localeId } from "date-fns/locale"

const ROLE_COLOR: Record<string, string> = {
  owner:     "bg-yellow-100 text-yellow-700",
  admin:     "bg-blue-100 text-blue-700",
  moderator: "bg-purple-100 text-purple-700",
  member:    "bg-green-100 text-green-700",
}

const ORG_ROLES: OrgRole[] = ["admin", "moderator", "member"]

export default function OrgMembersPage() {
  const { user } = useAuth()
  const params   = useParams()
  const orgId    = params.id as string

  const [members, setMembers] = useState<OrgMember[]>([])
  const [myRole, setMyRole]   = useState<OrgRole | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState("")
  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({ username: "", role: "member" as OrgRole })
  const [adding, setAdding]   = useState(false)

  const isPlatAdmin = user?.userType === "admin" || user?.userType === "superadmin"

  async function loadMembers() {
    try {
      const res = await orgApi.getMembers(orgId)
      const list: OrgMember[] = res.data.data
      setMembers(list)
      const me = list.find(m => m.user._id === user?._id || m.user.username === user?.username)
      setMyRole(me?.role || null)
    } catch {
      toast.error("Gagal memuat member")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadMembers() }, [orgId])

  const canManage = isPlatAdmin || myRole === "owner" || myRole === "admin"

  async function handleAddMember() {
    if (!addForm.username.trim()) return toast.error("Username diperlukan.")
    setAdding(true)
    try {
      await orgApi.addMember(orgId, { username: addForm.username.trim(), role: addForm.role })
      toast.success(`${addForm.username} berhasil ditambahkan.`)
      setAddOpen(false)
      setAddForm({ username: "", role: "member" })
      loadMembers()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal menambahkan member")
    } finally {
      setAdding(false)
    }
  }

  async function handleChangeRole(userId: string, role: string) {
    try {
      await orgApi.updateMember(orgId, userId, role)
      toast.success("Role berhasil diubah.")
      loadMembers()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal mengubah role")
    }
  }

  async function handleRemove(userId: string, username: string) {
    if (!confirm(`Hapus ${username} dari organisasi?`)) return
    try {
      await orgApi.removeMember(orgId, userId)
      toast.success(`${username} dihapus.`)
      loadMembers()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal menghapus member")
    }
  }

  const filtered = members.filter(m =>
    m.user.username.toLowerCase().includes(search.toLowerCase()) ||
    m.user.email?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Members</h2>
          <p className="text-sm text-muted-foreground">{members.length} anggota</p>
        </div>
        {canManage && (
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <UserPlusIcon className="size-4 mr-2" />
                Tambah Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tambah Member</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Username</Label>
                  <Input
                    placeholder="Username member"
                    value={addForm.username}
                    onChange={e => setAddForm(p => ({ ...p, username: e.target.value }))}
                    onKeyDown={e => e.key === "Enter" && handleAddMember()}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select
                    value={addForm.role}
                    onValueChange={v => setAddForm(p => ({ ...p, role: v as OrgRole }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ORG_ROLES.map(r => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full" onClick={handleAddMember} disabled={adding}>
                  {adding ? "Menambahkan..." : "Tambah"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Input
        placeholder="Cari member..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="max-w-xs"
      />

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Bergabung</TableHead>
                <TableHead>Diundang oleh</TableHead>
                {canManage && <TableHead className="w-24">Aksi</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(m => {
                const isMe    = m.user.username === user?.username
                const isOwner = m.role === "owner"
                return (
                  <TableRow key={m._id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {m.user.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {m.user.username}
                            {isMe && <span className="ml-1 text-xs text-muted-foreground">(kamu)</span>}
                          </p>
                          <p className="text-xs text-muted-foreground">{m.user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {canManage && !isOwner ? (
                        <Select
                          value={m.role}
                          onValueChange={v => handleChangeRole(m.user._id, v)}
                        >
                          <SelectTrigger className="w-32 h-7 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ORG_ROLES.map(r => (
                              <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLOR[m.role]}`}>
                          {m.role}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(m.createdAt), { addSuffix: true, locale: localeId })}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {(m.invitedBy as { username?: string } | null)?.username || (isOwner ? "Founder" : "-")}
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        {!isOwner && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-destructive hover:text-destructive"
                            onClick={() => handleRemove(m.user._id, m.user.username)}
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
