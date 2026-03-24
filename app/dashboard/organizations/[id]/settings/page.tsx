"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { orgApi } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import type { Organization } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"

export default function OrgSettingsPage() {
  const { user } = useAuth()
  const params   = useParams()
  const router   = useRouter()
  const orgId    = params.id as string

  const [org, setOrg]         = useState<Organization | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [form, setForm]       = useState({
    name: "", description: "",
    isPublic: true, allowMemberPost: true, requireApproval: false,
  })

  const isPlatAdmin = user?.userType === "admin" || user?.userType === "superadmin"

  async function loadOrg() {
    try {
      const res = await orgApi.get(orgId)
      const o: Organization = res.data.data
      setOrg(o)
      setForm({
        name:            o.name,
        description:     o.description,
        isPublic:        o.settings.isPublic,
        allowMemberPost: o.settings.allowMemberPost,
        requireApproval: o.settings.requireApproval,
      })
    } catch {
      toast.error("Gagal memuat setting organisasi")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadOrg() }, [orgId])

  const canEdit = isPlatAdmin || org?.myRole === "owner" || org?.myRole === "admin"
  const canDelete = isPlatAdmin || org?.myRole === "owner"

  async function handleSave() {
    if (!form.name.trim()) return toast.error("Nama tidak boleh kosong.")
    setSaving(true)
    try {
      await orgApi.update(orgId, {
        name:        form.name.trim(),
        description: form.description,
        settings: {
          isPublic:        form.isPublic,
          allowMemberPost: form.allowMemberPost,
          requireApproval: form.requireApproval,
        },
      })
      toast.success("Pengaturan berhasil disimpan.")
      loadOrg()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal menyimpan")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    const orgName = org?.name || ""
    const input   = prompt(`Ketik nama organisasi "${orgName}" untuk mengkonfirmasi penghapusan:`)
    if (input !== orgName) {
      toast.error("Nama tidak cocok, penghapusan dibatalkan.")
      return
    }
    try {
      await orgApi.delete(orgId)
      toast.success("Organisasi berhasil dihapus.")
      router.push("/dashboard/organizations")
    } catch {
      toast.error("Gagal menghapus organisasi")
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!org || !canEdit) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Anda tidak punya akses ke halaman ini.
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-xl">
      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Pengaturan Umum</CardTitle>
          <CardDescription>Nama, deskripsi, dan visibilitas organisasi.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nama Organisasi</Label>
            <Input
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label>Deskripsi</Label>
            <Textarea
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              rows={3}
            />
          </div>

          <Separator />

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Label>Organisasi Publik</Label>
                <p className="text-xs text-muted-foreground">Terlihat dan bisa diikuti siapa pun</p>
              </div>
              <Switch
                checked={form.isPublic}
                onCheckedChange={v => setForm(p => ({ ...p, isPublic: v }))}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Member Boleh Posting</Label>
                <p className="text-xs text-muted-foreground">Member biasa bisa membuat post</p>
              </div>
              <Switch
                checked={form.allowMemberPost}
                onCheckedChange={v => setForm(p => ({ ...p, allowMemberPost: v }))}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Perlu Persetujuan</Label>
                <p className="text-xs text-muted-foreground">Admin harus approve permintaan bergabung</p>
              </div>
              <Switch
                checked={form.requireApproval}
                onCheckedChange={v => setForm(p => ({ ...p, requireApproval: v }))}
              />
            </div>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </CardContent>
      </Card>

      {/* Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Informasi</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2 text-muted-foreground">
          <div className="flex justify-between">
            <span>Slug</span>
            <code className="text-foreground">@{org.slug}</code>
          </div>
          <div className="flex justify-between">
            <span>Status</span>
            <span className={org.isActive ? "text-green-600" : "text-red-500"}>
              {org.isActive ? "Aktif" : "Nonaktif"}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Dibuat</span>
            <span>{new Date(org.createdAt).toLocaleDateString("id-ID")}</span>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      {canDelete && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive text-sm">Danger Zone</CardTitle>
            <CardDescription>Tindakan ini tidak bisa dibatalkan.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" onClick={handleDelete} className="w-full">
              Hapus Organisasi
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
