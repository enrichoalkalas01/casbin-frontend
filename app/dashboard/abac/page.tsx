"use client"

import { useEffect, useState } from "react"
import { abacApi } from "@/lib/api"
import type { AbacPolicy } from "@/lib/types"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PlusIcon, TrashIcon, LoaderIcon, TestTubeIcon, PencilIcon } from "lucide-react"

const OPERATORS = [
  { value: 'eq', label: '== (equals)' },
  { value: 'ne', label: '!= (not equals)' },
  { value: 'gt', label: '> (greater than)' },
  { value: 'gte', label: '>= (greater or equal)' },
  { value: 'lt', label: '< (less than)' },
  { value: 'lte', label: '<= (less or equal)' },
  { value: 'in', label: 'in (list)' },
  { value: 'not_in', label: 'not in (list)' },
  { value: 'contains', label: 'contains' },
]

const COMMON_ATTRIBUTES = ['userType', 'attributes.department', 'attributes.level', 'attributes.location']
const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'VIEW', '*']
const COMMON_RESOURCES = ['/api/posts', '/api/users', '/api/policies', '/dashboard', '/dashboard/posts', '/dashboard/users', '/dashboard/analytics']

interface PolicyForm {
  attribute: string
  operator: string
  value: string
  resource: string
  action: string
  effect: 'allow' | 'deny'
  description: string
  priority: string
}

const DEFAULT_FORM: PolicyForm = {
  attribute: 'userType', operator: 'eq', value: '', resource: '', action: 'GET',
  effect: 'allow', description: '', priority: '0'
}

export default function AbacPage() {
  const [policies, setPolicies] = useState<AbacPolicy[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [form, setForm] = useState<PolicyForm>(DEFAULT_FORM)

  // Check form
  const [checkForm, setCheckForm] = useState({ userType: '', department: '', level: '1', resource: '', action: 'GET' })
  const [checkResult, setCheckResult] = useState<{ allowed: boolean; userAttributes: object; resource: string; action: string } | null>(null)

  function setField(key: keyof PolicyForm, value: string) {
    setForm(p => ({ ...p, [key]: value }))
  }

  async function loadData() {
    setIsLoading(true)
    try {
      const res = await abacApi.getAll()
      setPolicies(res.data.data)
    } catch {
      toast.error("Gagal memuat ABAC policies")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  async function handleAdd() {
    if (!form.attribute || !form.operator || !form.value || !form.resource || !form.action) {
      return toast.error("Semua field wajib diisi")
    }
    setIsSubmitting(true)
    try {
      // Parse value: jika operator 'in' atau 'not_in', value bisa comma-separated
      let parsedValue: string | string[] | number = form.value
      if (['in', 'not_in'].includes(form.operator)) {
        parsedValue = form.value.split(',').map(v => v.trim())
      } else if (['gt', 'gte', 'lt', 'lte'].includes(form.operator)) {
        parsedValue = parseFloat(form.value) || 0
      }

      await abacApi.add({
        attribute: form.attribute,
        operator: form.operator,
        value: parsedValue,
        resource: form.resource,
        action: form.action,
        effect: form.effect,
        description: form.description,
        priority: parseInt(form.priority) || 0,
      })
      toast.success("ABAC Policy berhasil ditambahkan")
      setAddOpen(false)
      setForm(DEFAULT_FORM)
      loadData()
    } catch {
      toast.error("Gagal menambahkan policy")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    try {
      await abacApi.delete(id)
      toast.success("Policy berhasil dihapus")
      loadData()
    } catch {
      toast.error("Gagal menghapus policy")
    }
  }

  async function handleCheck() {
    setIsSubmitting(true)
    try {
      const userAttributes = {
        userType: checkForm.userType,
        attributes: {
          department: checkForm.department,
          level: parseInt(checkForm.level) || 1,
        }
      }
      const res = await abacApi.check(userAttributes, checkForm.resource, checkForm.action)
      setCheckResult(res.data.data)
    } catch {
      toast.error("Gagal melakukan check")
    } finally {
      setIsSubmitting(false)
    }
  }

  function formatValue(policy: AbacPolicy) {
    if (Array.isArray(policy.value)) return policy.value.join(', ')
    return String(policy.value)
  }

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">ABAC Policies</h2>
          <p className="text-sm text-muted-foreground">Attribute Based Access Control - {policies.length} policies</p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><PlusIcon className="h-4 w-4 mr-2" /> Tambah Policy</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Tambah ABAC Policy</DialogTitle>
              <DialogDescription>Buat aturan akses berdasarkan attribute user</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Attribute</Label>
                  <div className="flex gap-1">
                    <Input placeholder="userType" value={form.attribute} onChange={e => setField('attribute', e.target.value)} />
                    <Select onValueChange={v => setField('attribute', v)}>
                      <SelectTrigger className="w-10 px-2"><span>↓</span></SelectTrigger>
                      <SelectContent>{COMMON_ATTRIBUTES.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Operator</Label>
                  <Select value={form.operator} onValueChange={v => setField('operator', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{OPERATORS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Value {['in', 'not_in'].includes(form.operator) && <span className="text-xs text-muted-foreground">(pisah koma untuk array)</span>}</Label>
                <Input placeholder={['in', 'not_in'].includes(form.operator) ? "admin, superadmin" : "nilai"} value={form.value} onChange={e => setField('value', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Resource</Label>
                  <div className="flex gap-1">
                    <Input placeholder="/api/posts" value={form.resource} onChange={e => setField('resource', e.target.value)} />
                    <Select onValueChange={v => setField('resource', v)}>
                      <SelectTrigger className="w-10 px-2"><span>↓</span></SelectTrigger>
                      <SelectContent>{COMMON_RESOURCES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Action</Label>
                  <Select value={form.action} onValueChange={v => setField('action', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{HTTP_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Effect</Label>
                  <Select value={form.effect} onValueChange={(v: 'allow' | 'deny') => setField('effect', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="allow">✓ Allow</SelectItem>
                      <SelectItem value="deny">✗ Deny</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Input type="number" value={form.priority} onChange={e => setField('priority', e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Deskripsi (opsional)</Label>
                <Input placeholder="Keterangan policy ini" value={form.description} onChange={e => setField('description', e.target.value)} />
              </div>

              {/* Preview */}
              <div className="p-3 rounded-lg bg-muted text-xs">
                <p className="font-medium mb-1">Preview:</p>
                <code>
                  {form.effect === 'allow' ? '✓ ALLOW' : '✗ DENY'} jika user.{form.attribute} {form.operator} "{form.value}" → {form.action} {form.resource}
                </code>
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

      <Tabs defaultValue="policies">
        <TabsList>
          <TabsTrigger value="policies">Policies</TabsTrigger>
          <TabsTrigger value="check">ABAC Check</TabsTrigger>
        </TabsList>

        <TabsContent value="policies">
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
                      <TableHead>Attribute</TableHead>
                      <TableHead>Operator</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Resource</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Effect</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {policies.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Belum ada ABAC policies</TableCell></TableRow>
                    ) : (
                      policies.map(policy => (
                        <TableRow key={policy._id}>
                          <TableCell className="font-mono text-xs">{policy.attribute}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{policy.operator}</TableCell>
                          <TableCell className="font-mono text-xs">{formatValue(policy)}</TableCell>
                          <TableCell className="font-mono text-xs">{policy.resource}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{policy.action}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={`text-xs ${policy.effect === 'allow' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} border-0`}>
                              {policy.effect}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{policy.priority}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(policy._id)}>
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
        </TabsContent>

        <TabsContent value="check">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Test ABAC Check</CardTitle>
              <CardDescription>Masukkan attribute user dan resource untuk dicek</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>User Type</Label>
                  <Select value={checkForm.userType} onValueChange={v => setCheckForm(p => ({ ...p, userType: v }))}>
                    <SelectTrigger><SelectValue placeholder="Pilih userType" /></SelectTrigger>
                    <SelectContent>
                      {['guest', 'user', 'editor', 'admin', 'superadmin'].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Input placeholder="IT, Sales, HR" value={checkForm.department} onChange={e => setCheckForm(p => ({ ...p, department: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Level</Label>
                  <Input type="number" min="1" max="10" value={checkForm.level} onChange={e => setCheckForm(p => ({ ...p, level: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Resource</Label>
                  <Input placeholder="/api/posts" value={checkForm.resource} onChange={e => setCheckForm(p => ({ ...p, resource: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Action</Label>
                  <Select value={checkForm.action} onValueChange={v => setCheckForm(p => ({ ...p, action: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{HTTP_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={handleCheck} disabled={isSubmitting}>
                {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : <TestTubeIcon className="h-4 w-4 mr-2" />}
                Test ABAC Check
              </Button>

              {checkResult && (
                <div className={`p-4 rounded-lg border-2 ${checkResult.allowed ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                  <div className={`text-2xl font-bold ${checkResult.allowed ? 'text-green-600' : 'text-red-600'}`}>
                    {checkResult.allowed ? '✓ ALLOWED' : '✗ DENIED'}
                  </div>
                  <div className="mt-2 text-sm">
                    <p><strong>Resource:</strong> {checkResult.resource}</p>
                    <p><strong>Action:</strong> {checkResult.action}</p>
                    <p><strong>User Attributes:</strong> <code className="text-xs">{JSON.stringify(checkResult.userAttributes)}</code></p>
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
