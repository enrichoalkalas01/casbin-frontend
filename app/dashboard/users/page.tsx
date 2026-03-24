"use client"

import { useEffect, useState } from "react"
import { usersApi, rolesApi } from "@/lib/api"
import type { User } from "@/lib/types"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { PlusIcon, EllipsisIcon, PencilIcon, TrashIcon, ShieldIcon, KeyIcon, LoaderIcon } from "lucide-react"

const USER_TYPES = ['guest', 'user', 'editor', 'admin', 'superadmin'] as const

interface CreateUserForm {
  username: string
  password: string
  email: string
  userType: string
  roles: string
  department: string
  level: string
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [allRoles, setAllRoles] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [editRolesOpen, setEditRolesOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [createForm, setCreateForm] = useState<CreateUserForm>({
    username: '', password: '', email: '', userType: 'user', roles: '', department: '', level: '1'
  })

  async function loadData() {
    setIsLoading(true)
    try {
      const [usersRes, rolesRes] = await Promise.all([usersApi.getAll(), rolesApi.getAll()])
      setUsers(usersRes.data.data)
      setAllRoles(rolesRes.data.data)
    } catch {
      toast.error("Gagal memuat data")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  async function handleCreate() {
    if (!createForm.username || !createForm.password) {
      return toast.error("Username dan password wajib diisi")
    }
    setIsSubmitting(true)
    try {
      const roles = createForm.roles ? createForm.roles.split(',').map(r => r.trim()).filter(Boolean) : []
      await usersApi.create({
        username: createForm.username,
        password: createForm.password,
        email: createForm.email || undefined,
        userType: createForm.userType,
        roles,
        attributes: {
          department: createForm.department || null,
          level: parseInt(createForm.level) || 1,
        }
      })
      toast.success("User berhasil dibuat")
      setCreateOpen(false)
      setCreateForm({ username: '', password: '', email: '', userType: 'user', roles: '', department: '', level: '1' })
      loadData()
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "Gagal membuat user")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleUpdateRoles() {
    if (!selectedUser) return
    setIsSubmitting(true)
    try {
      await usersApi.updateRoles(selectedUser._id, selectedRoles)
      toast.success("Roles berhasil diupdate")
      setEditRolesOpen(false)
      loadData()
    } catch {
      toast.error("Gagal update roles")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!selectedUser) return
    setIsSubmitting(true)
    try {
      await usersApi.delete(selectedUser._id)
      toast.success(`User '${selectedUser.username}' berhasil dihapus`)
      setDeleteOpen(false)
      loadData()
    } catch {
      toast.error("Gagal menghapus user")
    } finally {
      setIsSubmitting(false)
    }
  }

  function openEditRoles(user: User) {
    setSelectedUser(user)
    setSelectedRoles([...user.directRoles])
    setEditRolesOpen(true)
  }

  function toggleRole(role: string) {
    setSelectedRoles(prev =>
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    )
  }

  const USER_TYPE_COLORS: Record<string, string> = {
    superadmin: "bg-red-100 text-red-700",
    admin: "bg-orange-100 text-orange-700",
    editor: "bg-blue-100 text-blue-700",
    user: "bg-gray-100 text-gray-700",
    guest: "bg-green-100 text-green-700",
  }

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">User Management</h2>
          <p className="text-sm text-muted-foreground">Kelola semua user dan role mereka</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><PlusIcon className="h-4 w-4 mr-2" /> Tambah User</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Buat User Baru</DialogTitle>
              <DialogDescription>Tambah user baru ke sistem</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Username *</Label>
                  <Input placeholder="username" value={createForm.username} onChange={e => setCreateForm(p => ({ ...p, username: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Password *</Label>
                  <Input type="password" placeholder="min. 6 karakter" value={createForm.password} onChange={e => setCreateForm(p => ({ ...p, password: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" placeholder="email@example.com" value={createForm.email} onChange={e => setCreateForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>User Type</Label>
                  <Select value={createForm.userType} onValueChange={v => setCreateForm(p => ({ ...p, userType: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{USER_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Level</Label>
                  <Input type="number" min="1" max="10" value={createForm.level} onChange={e => setCreateForm(p => ({ ...p, level: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Input placeholder="IT, Sales, HR, dll" value={createForm.department} onChange={e => setCreateForm(p => ({ ...p, department: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Roles (pisah koma)</Label>
                <Input placeholder="admin, editor" value={createForm.roles} onChange={e => setCreateForm(p => ({ ...p, roles: e.target.value }))} />
                <p className="text-xs text-muted-foreground">Contoh: admin, editor</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
              <Button onClick={handleCreate} disabled={isSubmitting}>
                {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : null}Buat User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <LoaderIcon className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Dept / Level</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map(user => (
                  <TableRow key={user._id}>
                    <TableCell className="font-medium">{user.username}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{user.email || '-'}</TableCell>
                    <TableCell>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${USER_TYPE_COLORS[user.userType] || ''}`}>
                        {user.userType}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.attributes?.department || '-'} / Lv.{user.attributes?.level || 1}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.directRoles?.length ? (
                          user.directRoles.map(r => <Badge key={r} variant="secondary" className="text-xs">{r}</Badge>)
                        ) : (
                          <span className="text-xs text-muted-foreground italic">no role</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.isActive ? "default" : "secondary"} className="text-xs">
                        {user.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <EllipsisIcon className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditRoles(user)}>
                            <ShieldIcon className="h-4 w-4 mr-2" /> Kelola Roles
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => { setSelectedUser(user); setDeleteOpen(true) }}>
                            <TrashIcon className="h-4 w-4 mr-2" /> Hapus
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Roles Dialog */}
      <Dialog open={editRolesOpen} onOpenChange={setEditRolesOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kelola Roles: {selectedUser?.username}</DialogTitle>
            <DialogDescription>Pilih roles untuk user ini</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {allRoles.map(role => (
              <button
                key={role}
                onClick={() => toggleRole(role)}
                className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                  selectedRoles.includes(role)
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border hover:border-primary hover:text-primary'
                }`}
              >
                {role}
              </button>
            ))}
            {allRoles.length === 0 && <p className="text-sm text-muted-foreground">Belum ada roles. Buat di Role Manager.</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRolesOpen(false)}>Batal</Button>
            <Button onClick={handleUpdateRoles} disabled={isSubmitting}>
              {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : null} Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus User?</AlertDialogTitle>
            <AlertDialogDescription>
              User <strong>{selectedUser?.username}</strong> akan dihapus permanen beserta semua role-nya.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : null} Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
