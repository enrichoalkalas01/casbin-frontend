"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { orgApi } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card"
import { ArrowLeftIcon, BuildingIcon } from "lucide-react"
import { toast } from "sonner"

export default function NewOrganizationPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: "",
    description: "",
    isPublic:        true,
    allowMemberPost: true,
    requireApproval: false,
  })

  function set(key: string, value: unknown) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error("Nama organisasi wajib diisi.")
      return
    }
    setLoading(true)
    try {
      const res = await orgApi.create({
        name: form.name,
        description: form.description,
        settings: {
          isPublic:        form.isPublic,
          allowMemberPost: form.allowMemberPost,
          requireApproval: form.requireApproval,
        },
      })
      toast.success("Organisasi berhasil dibuat!")
      router.push(`/dashboard/organizations/${res.data.data._id}`)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal membuat organisasi")
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-xl">
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        onClick={() => router.back()}
      >
        <ArrowLeftIcon className="size-4 mr-2" />
        Kembali
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BuildingIcon className="size-5" />
            Buat Organisasi Baru
          </CardTitle>
          <CardDescription>
            Kamu akan otomatis menjadi owner organisasi ini.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Nama Organisasi *</Label>
              <Input
                id="name"
                placeholder="Contoh: Tim Frontend"
                value={form.name}
                onChange={e => set("name", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Deskripsi</Label>
              <Textarea
                id="description"
                placeholder="Jelaskan tujuan organisasi ini..."
                value={form.description}
                onChange={e => set("description", e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-3 border rounded-lg p-4">
              <p className="text-sm font-medium">Pengaturan</p>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Organisasi Publik</Label>
                  <p className="text-xs text-muted-foreground">Siapa pun bisa lihat dan gabung</p>
                </div>
                <Switch
                  checked={form.isPublic}
                  onCheckedChange={v => set("isPublic", v)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Member Boleh Posting</Label>
                  <p className="text-xs text-muted-foreground">Member biasa bisa buat post</p>
                </div>
                <Switch
                  checked={form.allowMemberPost}
                  onCheckedChange={v => set("allowMemberPost", v)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Perlu Persetujuan</Label>
                  <p className="text-xs text-muted-foreground">Admin harus approve bergabung</p>
                </div>
                <Switch
                  checked={form.requireApproval}
                  onCheckedChange={v => set("requireApproval", v)}
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Membuat..." : "Buat Organisasi"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
