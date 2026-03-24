"use client"

import { useEffect, useState } from "react"
import { rolesApi } from "@/lib/api"
import type { RoleAssignment } from "@/lib/types"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PlusIcon, TrashIcon, LoaderIcon, ArrowRightIcon, ShieldCheckIcon } from "lucide-react"

interface CheckResult {
  username: string
  resource: string
  action: string
  allowed: boolean
}

export default function RolesPage() {
  const [assignments, setAssignments] = useState<RoleAssignment[]>([])
  const [allRoles, setAllRoles] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Forms
  const [assignForm, setAssignForm] = useState({ username: '', role: '' })
  const [hierarchyForm, setHierarchyForm] = useState({ parentRole: '', childRole: '' })
  const [checkForm, setCheckForm] = useState({ username: '', resource: '', action: 'GET' })
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function loadData() {
    setIsLoading(true)
    try {
      const [assignRes, rolesRes] = await Promise.all([
        rolesApi.getAssignments(),
        rolesApi.getAll(),
      ])
      setAssignments(assignRes.data.data)
      setAllRoles(rolesRes.data.data)
    } catch {
      toast.error("Gagal memuat data")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  async function handleAssign() {
    if (!assignForm.username || !assignForm.role) return toast.error("Username dan role wajib diisi")
    setIsSubmitting(true)
    try {
      await rolesApi.assign(assignForm.username, assignForm.role)
      toast.success(`Role '${assignForm.role}' berhasil di-assign ke '${assignForm.username}'`)
      setAssignForm({ username: '', role: '' })
      loadData()
    } catch {
      toast.error("Gagal assign role")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRemoveAssignment(entity: string, role: string) {
    try {
      await rolesApi.remove(entity, role)
      toast.success("Assignment berhasil dihapus")
      loadData()
    } catch {
      toast.error("Gagal menghapus assignment")
    }
  }

  async function handleAddHierarchy() {
    if (!hierarchyForm.parentRole || !hierarchyForm.childRole) return toast.error("Parent dan child role wajib diisi")
    setIsSubmitting(true)
    try {
      await rolesApi.addHierarchy(hierarchyForm.parentRole, hierarchyForm.childRole)
      toast.success(`Hierarchy: ${hierarchyForm.parentRole} → ${hierarchyForm.childRole}`)
      setHierarchyForm({ parentRole: '', childRole: '' })
      loadData()
    } catch {
      toast.error("Gagal menambahkan hierarchy")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCheck() {
    if (!checkForm.username || !checkForm.resource || !checkForm.action) {
      return toast.error("Semua field wajib diisi")
    }
    setIsSubmitting(true)
    try {
      const res = await rolesApi.check(checkForm.username, checkForm.resource, checkForm.action)
      setCheckResult(res.data.data)
    } catch {
      toast.error("Gagal melakukan check")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Separate user assignments from role hierarchy
  const userAssignments = assignments.filter(a =>
    !allRoles.includes(a.entity) // entity is a user (not a role)
  )
  const hierarchyAssignments = assignments.filter(a =>
    allRoles.includes(a.entity) // entity is a role
  )

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">
      <div>
        <h2 className="text-xl font-semibold">Role Manager</h2>
        <p className="text-sm text-muted-foreground">Kelola role assignment dan hierarchy</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total Roles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allRoles.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">User Assignments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userAssignments.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Hierarchy Rules</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{hierarchyAssignments.length}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="assignments">
        <TabsList>
          <TabsTrigger value="assignments">User → Role</TabsTrigger>
          <TabsTrigger value="hierarchy">Role Hierarchy</TabsTrigger>
          <TabsTrigger value="check">Permission Check</TabsTrigger>
        </TabsList>

        {/* Tab: Assign Role to User */}
        <TabsContent value="assignments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assign Role ke User</CardTitle>
              <CardDescription>Berikan role kepada user tertentu</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <div className="flex-1 space-y-1.5">
                  <Label>Username</Label>
                  <Input
                    placeholder="username"
                    value={assignForm.username}
                    onChange={e => setAssignForm(p => ({ ...p, username: e.target.value }))}
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label>Role</Label>
                  <Input
                    placeholder="role name"
                    value={assignForm.role}
                    onChange={e => setAssignForm(p => ({ ...p, role: e.target.value }))}
                  />
                </div>
                <div className="flex items-end">
                  <Button onClick={handleAssign} disabled={isSubmitting}>
                    {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin" /> : <PlusIcon className="h-4 w-4" />}
                    <span className="ml-2">Assign</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {userAssignments.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">Tidak ada assignments</TableCell></TableRow>
                  ) : (
                    userAssignments.map((a, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{a.entity}</TableCell>
                        <TableCell><Badge variant="secondary">{a.role}</Badge></TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleRemoveAssignment(a.entity, a.role)}>
                            <TrashIcon className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Role Hierarchy */}
        <TabsContent value="hierarchy" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tambah Role Hierarchy</CardTitle>
              <CardDescription>Parent role mewarisi semua permissions dari child role</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-3">
                <div className="flex-1 space-y-1.5">
                  <Label>Parent Role</Label>
                  <Input placeholder="admin" value={hierarchyForm.parentRole} onChange={e => setHierarchyForm(p => ({ ...p, parentRole: e.target.value }))} />
                </div>
                <div className="flex items-center pb-2">
                  <ArrowRightIcon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label>Inherits From (Child Role)</Label>
                  <Input placeholder="editor" value={hierarchyForm.childRole} onChange={e => setHierarchyForm(p => ({ ...p, childRole: e.target.value }))} />
                </div>
                <Button onClick={handleAddHierarchy} disabled={isSubmitting}>
                  {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin" /> : <PlusIcon className="h-4 w-4" />}
                  <span className="ml-2">Tambah</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parent Role</TableHead>
                    <TableHead></TableHead>
                    <TableHead>Inherits</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {hierarchyAssignments.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">Tidak ada hierarchy</TableCell></TableRow>
                  ) : (
                    hierarchyAssignments.map((a, idx) => (
                      <TableRow key={idx}>
                        <TableCell><Badge>{a.entity}</Badge></TableCell>
                        <TableCell><ArrowRightIcon className="h-4 w-4 text-muted-foreground" /></TableCell>
                        <TableCell><Badge variant="outline">{a.role}</Badge></TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleRemoveAssignment(a.entity, a.role)}>
                            <TrashIcon className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Permission Check */}
        <TabsContent value="check" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Test Permission Check</CardTitle>
              <CardDescription>Uji apakah user memiliki akses ke resource tertentu</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Username</Label>
                  <Input placeholder="username" value={checkForm.username} onChange={e => setCheckForm(p => ({ ...p, username: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Resource</Label>
                  <Input placeholder="/api/posts" value={checkForm.resource} onChange={e => setCheckForm(p => ({ ...p, resource: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Action</Label>
                  <Input placeholder="GET" value={checkForm.action} onChange={e => setCheckForm(p => ({ ...p, action: e.target.value }))} />
                </div>
              </div>
              <Button onClick={handleCheck} disabled={isSubmitting}>
                {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheckIcon className="h-4 w-4 mr-2" />}
                Check Permission
              </Button>

              {checkResult && (
                <div className={`p-4 rounded-lg border-2 ${checkResult.allowed ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`text-3xl font-bold ${checkResult.allowed ? 'text-green-600' : 'text-red-600'}`}>
                      {checkResult.allowed ? '✓ ALLOWED' : '✗ DENIED'}
                    </div>
                  </div>
                  <div className="mt-2 text-sm space-y-1">
                    <p><strong>User:</strong> {checkResult.username}</p>
                    <p><strong>Resource:</strong> {checkResult.resource}</p>
                    <p><strong>Action:</strong> {checkResult.action}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
