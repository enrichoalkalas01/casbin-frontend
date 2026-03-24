"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { orgApi } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import type { OrgPost, Organization } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Card, CardContent, CardHeader,
} from "@/components/ui/card"
import { PlusIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { id as localeId } from "date-fns/locale"

const STATUS_COLOR: Record<string, string> = {
  published: "bg-green-100 text-green-700",
  draft:     "bg-yellow-100 text-yellow-700",
  archived:  "bg-gray-100 text-gray-600",
}

type PostForm = { title: string; content: string; status: string; tags: string }

const EMPTY: PostForm = { title: "", content: "", status: "published", tags: "" }

export default function OrgPostsPage() {
  const { user } = useAuth()
  const params   = useParams()
  const orgId    = params.id as string

  const [posts, setPosts]       = useState<OrgPost[]>([])
  const [org, setOrg]           = useState<Organization | null>(null)
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing]   = useState<OrgPost | null>(null)
  const [form, setForm]         = useState<PostForm>(EMPTY)
  const [saving, setSaving]     = useState(false)

  const isPlatAdmin = user?.userType === "admin" || user?.userType === "superadmin"

  async function loadData() {
    try {
      const [orgRes, postsRes] = await Promise.all([
        orgApi.get(orgId),
        orgApi.getPosts(orgId),
      ])
      setOrg(orgRes.data.data)
      setPosts(postsRes.data.data)
    } catch {
      toast.error("Gagal memuat posts")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [orgId])

  function canEdit(post: OrgPost) {
    if (isPlatAdmin) return true
    if (post.author.username === user?.username) return true
    if (!org) return false
    return org.myRole === "owner" || org.myRole === "admin"
  }

  function canDelete(post: OrgPost) {
    if (isPlatAdmin) return true
    if (post.author.username === user?.username) return true
    if (!org) return false
    return ["owner", "admin", "moderator"].includes(org.myRole || "")
  }

  function canCreate() {
    if (isPlatAdmin) return true
    if (!org?.isMember) return false
    if (org.myRole === "member" && !org.settings.allowMemberPost) return false
    return true
  }

  function openCreate() {
    setEditing(null)
    setForm(EMPTY)
    setDialogOpen(true)
  }

  function openEdit(post: OrgPost) {
    setEditing(post)
    setForm({
      title:   post.title,
      content: post.content,
      status:  post.status,
      tags:    post.tags.join(", "),
    })
    setDialogOpen(true)
  }

  async function handleSave() {
    if (!form.title.trim() || !form.content.trim()) {
      return toast.error("Title dan content wajib diisi.")
    }
    setSaving(true)
    try {
      const payload = {
        title:   form.title.trim(),
        content: form.content,
        status:  form.status,
        tags:    form.tags.split(",").map(t => t.trim()).filter(Boolean),
      }
      if (editing) {
        await orgApi.updatePost(orgId, editing._id, payload)
        toast.success("Post diperbarui.")
      } else {
        await orgApi.createPost(orgId, payload)
        toast.success("Post berhasil dibuat.")
      }
      setDialogOpen(false)
      loadData()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal menyimpan post")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(post: OrgPost) {
    if (!confirm(`Hapus post "${post.title}"?`)) return
    try {
      await orgApi.deletePost(orgId, post._id)
      toast.success("Post dihapus.")
      loadData()
    } catch {
      toast.error("Gagal menghapus post")
    }
  }

  const filtered = posts.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.author.username.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Posts</h2>
          <p className="text-sm text-muted-foreground">{posts.length} post</p>
        </div>
        {canCreate() && (
          <Button size="sm" onClick={openCreate}>
            <PlusIcon className="size-4 mr-2" />
            Buat Post
          </Button>
        )}
      </div>

      <Input
        placeholder="Cari post..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="max-w-xs"
      />

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          Belum ada post.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(post => (
            <Card key={post._id}>
              <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-sm">{post.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLOR[post.status]}`}>
                      {post.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    oleh <strong>{post.author.username}</strong>
                    {" · "}
                    {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: localeId })}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  {canEdit(post) && (
                    <Button variant="ghost" size="icon" className="size-7" onClick={() => openEdit(post)}>
                      <PencilIcon className="size-3.5" />
                    </Button>
                  )}
                  {canDelete(post) && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(post)}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground line-clamp-3">{post.content}</p>
                {post.tags.length > 0 && (
                  <div className="flex gap-1 flex-wrap mt-2">
                    {post.tags.map(t => (
                      <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Post" : "Buat Post Baru"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                placeholder="Judul post"
                value={form.title}
                onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Konten *</Label>
              <Textarea
                placeholder="Tulis konten di sini..."
                value={form.content}
                onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
                rows={5}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Tags (pisah koma)</Label>
                <Input
                  placeholder="tag1, tag2"
                  value={form.tags}
                  onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
                />
              </div>
            </div>
            <Button className="w-full" onClick={handleSave} disabled={saving}>
              {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Buat Post"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
