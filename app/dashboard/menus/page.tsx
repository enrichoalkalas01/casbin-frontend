"use client"

import { useEffect, useState } from "react"
import { menusApi, rolesApi } from "@/lib/api"
import type { MenuItem } from "@/lib/types"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PlusIcon, PencilIcon, LoaderIcon, EyeIcon, EyeOffIcon } from "lucide-react"

const USER_TYPES = ['guest', 'user', 'editor', 'admin', 'superadmin']

const SECTION_LABELS: Record<string, string> = {
  main: 'Main',
  admin: 'Administration',
  secondary: 'Secondary',
  documents: 'Documents',
}

export default function MenusPage() {
  const [menus, setMenus] = useState<MenuItem[]>([])
  const [allRoles, setAllRoles] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null)
  const [editRoles, setEditRoles] = useState<string[]>([])
  const [editUserTypes, setEditUserTypes] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function loadData() {
    setIsLoading(true)
    try {
      const [menusRes, rolesRes] = await Promise.all([
        menusApi.getAll(),
        rolesApi.getAll(),
      ])
      setMenus(menusRes.data.data)
      setAllRoles(rolesRes.data.data)
    } catch {
      toast.error("Gagal memuat data")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  function openEdit(menu: MenuItem) {
    setSelectedMenu(menu)
    setEditRoles([...menu.allowedRoles])
    setEditUserTypes([...menu.allowedUserTypes])
    setEditOpen(true)
  }

  function toggleRole(role: string) {
    setEditRoles(prev => prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role])
  }

  function toggleUserType(type: string) {
    setEditUserTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type])
  }

  async function handleSave() {
    if (!selectedMenu) return
    setIsSubmitting(true)
    try {
      await menusApi.updateRoles(selectedMenu._id, editRoles, editUserTypes)
      toast.success(`Menu '${selectedMenu.title}' berhasil diupdate`)
      setEditOpen(false)
      loadData()
    } catch {
      toast.error("Gagal update menu access")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Group by section
  const grouped = menus.reduce<Record<string, MenuItem[]>>((acc, m) => {
    if (!acc[m.section]) acc[m.section] = []
    acc[m.section].push(m)
    return acc
  }, {})

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">
      <div>
        <h2 className="text-xl font-semibold">Menu Access Configuration</h2>
        <p className="text-sm text-muted-foreground">Atur siapa yang bisa melihat menu apa di sidebar</p>
      </div>

      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-700">
        <strong>Catatan:</strong> Pengaturan ini mengontrol visibilitas menu di sidebar. Untuk mengontrol akses API, gunakan halaman Policies.
        Dalam mode RBAC, <em>allowedRoles</em> dipakai. Dalam mode ABAC, <em>allowedUserTypes</em> dipakai. Dalam mode HYBRID, salah satu cukup memenuhi.
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <LoaderIcon className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        Object.entries(grouped).map(([section, items]) => (
          <Card key={section}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{SECTION_LABELS[section] || section}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Menu</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Allowed Roles (RBAC)</TableHead>
                    <TableHead>Allowed UserTypes (ABAC)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.sort((a, b) => a.order - b.order).map(menu => (
                    <TableRow key={menu._id}>
                      <TableCell className="font-medium">{menu.title}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{menu.url}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {menu.allowedRoles.length ? (
                            menu.allowedRoles.map(r => <Badge key={r} variant="secondary" className="text-xs">{r}</Badge>)
                          ) : (
                            <span className="text-xs text-muted-foreground italic">semua</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {menu.allowedUserTypes.length ? (
                            menu.allowedUserTypes.map(t => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)
                          ) : (
                            <span className="text-xs text-muted-foreground italic">semua</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {menu.isActive
                          ? <span className="flex items-center gap-1 text-xs text-green-600"><EyeIcon className="h-3 w-3" /> Aktif</span>
                          : <span className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOffIcon className="h-3 w-3" /> Nonaktif</span>
                        }
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(menu)}>
                          <PencilIcon className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Menu Access: {selectedMenu?.title}</DialogTitle>
            <DialogDescription>Atur siapa yang bisa melihat menu ini</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">Allowed Roles (untuk RBAC)</Label>
              <p className="text-xs text-muted-foreground mb-2">User yang memiliki salah satu role ini akan dapat melihat menu</p>
              <div className="flex flex-wrap gap-2">
                {allRoles.map(role => (
                  <button
                    key={role}
                    onClick={() => toggleRole(role)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                      editRoles.includes(role)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'border-border hover:border-primary'
                    }`}
                  >
                    {role}
                  </button>
                ))}
                {allRoles.length === 0 && <p className="text-sm text-muted-foreground">Belum ada roles</p>}
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium mb-2 block">Allowed User Types (untuk ABAC)</Label>
              <p className="text-xs text-muted-foreground mb-2">User dengan userType ini akan dapat melihat menu</p>
              <div className="flex flex-wrap gap-2">
                {USER_TYPES.map(type => (
                  <button
                    key={type}
                    onClick={() => toggleUserType(type)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                      editUserTypes.includes(type)
                        ? 'bg-secondary text-secondary-foreground border-secondary-foreground/30'
                        : 'border-border hover:border-muted-foreground'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {editRoles.length === 0 && editUserTypes.length === 0 && (
              <div className="p-2 rounded bg-blue-50 border border-blue-200 text-xs text-blue-600">
                Jika tidak ada role/userType dipilih, menu akan tampil untuk semua user.
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Batal</Button>
            <Button onClick={handleSave} disabled={isSubmitting}>
              {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : null} Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
