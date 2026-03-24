"use client"

import { useEffect, useState } from "react"
import { policiesApi, rolesApi } from "@/lib/api"
import type { Policy } from "@/lib/types"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PlusIcon, TrashIcon, LoaderIcon, RefreshCwIcon, SearchIcon } from "lucide-react"

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'VIEW', '*']
const COMMON_RESOURCES = [
  '/api/posts', '/api/users', '/api/policies', '/api/roles',
  '/api/abac/policies', '/api/config', '/api/menus',
  '/dashboard', '/dashboard/posts', '/dashboard/users',
  '/dashboard/policies', '/dashboard/roles', '/dashboard/abac',
  '/dashboard/menus', '/dashboard/casbin', '/dashboard/analytics',
]

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([])
  const [allRoles, setAllRoles] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [search, setSearch] = useState("")
  const [filterRole, setFilterRole] = useState("all")

  const [form, setForm] = useState({ role: '', resource: '', action: 'GET' })

  async function loadData() {
    setIsLoading(true)
    try {
      const [polRes, roleRes] = await Promise.all([policiesApi.getAll(), rolesApi.getAll()])
      setPolicies(polRes.data.data)
      setAllRoles(roleRes.data.data)
    } catch {
      toast.error("Gagal memuat policies")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  async function handleAdd() {
    if (!form.role || !form.resource || !form.action) {
      return toast.error("Semua field wajib diisi")
    }
    setIsSubmitting(true)
    try {
      await policiesApi.add(form.role, form.resource, form.action)
      toast.success("Policy berhasil ditambahkan")
      setAddOpen(false)
      setForm({ role: '', resource: '', action: 'GET' })
      loadData()
    } catch {
      toast.error("Gagal menambahkan policy (mungkin sudah ada)")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(policy: Policy) {
    try {
      await policiesApi.remove(policy.role, policy.resource, policy.action)
      toast.success("Policy berhasil dihapus")
      loadData()
    } catch {
      toast.error("Gagal menghapus policy")
    }
  }

  async function handleReload() {
    try {
      await policiesApi.reload()
      toast.success("Policies berhasil di-reload dari database")
      loadData()
    } catch {
      toast.error("Gagal reload")
    }
  }

  const filteredPolicies = policies.filter(p => {
    const matchSearch = !search ||
      p.role.includes(search) ||
      p.resource.includes(search) ||
      p.action.includes(search)
    const matchRole = filterRole === 'all' || p.role === filterRole
    return matchSearch && matchRole
  })

  const ACTION_COLORS: Record<string, string> = {
    GET: 'bg-green-100 text-green-700',
    POST: 'bg-blue-100 text-blue-700',
    PUT: 'bg-yellow-100 text-yellow-700',
    DELETE: 'bg-red-100 text-red-700',
    PATCH: 'bg-orange-100 text-orange-700',
    VIEW: 'bg-purple-100 text-purple-700',
    '*': 'bg-gray-100 text-gray-700',
  }

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">RBAC Policies</h2>
          <p className="text-sm text-muted-foreground">{policies.length} policies terdaftar</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleReload}>
            <RefreshCwIcon className="h-4 w-4 mr-2" /> Reload
          </Button>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><PlusIcon className="h-4 w-4 mr-2" /> Tambah Policy</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tambah Policy Baru</DialogTitle>
                <DialogDescription>Buat aturan akses baru untuk role tertentu</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nama role (contoh: admin, editor)"
                      value={form.role}
                      onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                    />
                    {allRoles.length > 0 && (
                      <Select onValueChange={v => setForm(p => ({ ...p, role: v }))}>
                        <SelectTrigger className="w-32"><SelectValue placeholder="Pilih" /></SelectTrigger>
                        <SelectContent>{allRoles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Resource (URL path)</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="/api/posts"
                      value={form.resource}
                      onChange={e => setForm(p => ({ ...p, resource: e.target.value }))}
                    />
                    <Select onValueChange={v => setForm(p => ({ ...p, resource: v }))}>
                      <SelectTrigger className="w-32"><SelectValue placeholder="Pilih" /></SelectTrigger>
                      <SelectContent>
                        {COMMON_RESOURCES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Action</Label>
                  <Select value={form.action} onValueChange={v => setForm(p => ({ ...p, action: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{HTTP_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="p-3 rounded-lg bg-muted text-sm">
                  <p className="font-medium mb-1">Preview:</p>
                  <code className="text-xs">{form.role || '?'} dapat {form.action} ke {form.resource || '?'}</code>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddOpen(false)}>Batal</Button>
                <Button onClick={handleAdd} disabled={isSubmitting}>
                  {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : null} Tambah
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Cari role, resource, atau action..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={filterRole} onValueChange={setFilterRole}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Filter role" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Role</SelectItem>
            {allRoles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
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
                  <TableHead>Role</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPolicies.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      Tidak ada policies yang cocok
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPolicies.map((policy, idx) => (
                    <TableRow key={idx}>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">{policy.role}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{policy.resource}</TableCell>
                      <TableCell>
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${ACTION_COLORS[policy.action] || 'bg-gray-100 text-gray-700'}`}>
                          {policy.action}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(policy)}
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
