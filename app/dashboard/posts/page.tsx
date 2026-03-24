"use client"

import { useEffect, useState } from "react"
import { postsApi } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { PlusIcon, TrashIcon, PencilIcon, LoaderIcon, FileTextIcon } from "lucide-react"

interface Post {
  id: number
  title: string
  content: string
  author: string
  createdAt: string
}

export default function PostsPage() {
  const { user, hasAnyRole } = useAuth()
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [editPost, setEditPost] = useState<Post | null>(null)
  const [deletePost, setDeletePost] = useState<Post | null>(null)
  const [form, setForm] = useState({ title: '', content: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const canCreate = hasAnyRole(['editor', 'admin', 'superadmin'])
  const canEdit = hasAnyRole(['editor', 'admin', 'superadmin'])
  const canDelete = hasAnyRole(['admin', 'superadmin'])

  async function loadPosts() {
    setIsLoading(true)
    try {
      const res = await postsApi.getAll()
      setPosts(res.data.data)
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      if (status === 403) {
        toast.error("Akses ditolak. Anda tidak memiliki izin untuk melihat posts.")
      } else {
        toast.error("Gagal memuat posts")
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadPosts() }, [])

  async function handleCreate() {
    if (!form.title || !form.content) return toast.error("Title dan content wajib diisi")
    setIsSubmitting(true)
    try {
      await postsApi.create(form.title, form.content)
      toast.success("Post berhasil dibuat")
      setCreateOpen(false)
      setForm({ title: '', content: '' })
      loadPosts()
    } catch {
      toast.error("Gagal membuat post")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleEdit() {
    if (!editPost) return
    setIsSubmitting(true)
    try {
      await postsApi.update(editPost.id, form)
      toast.success("Post berhasil diupdate")
      setEditPost(null)
      setForm({ title: '', content: '' })
      loadPosts()
    } catch {
      toast.error("Gagal mengupdate post")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!deletePost) return
    setIsSubmitting(true)
    try {
      await postsApi.delete(deletePost.id)
      toast.success("Post berhasil dihapus")
      setDeletePost(null)
      loadPosts()
    } catch {
      toast.error("Gagal menghapus post")
    } finally {
      setIsSubmitting(false)
    }
  }

  function openEdit(post: Post) {
    setEditPost(post)
    setForm({ title: post.title, content: post.content })
  }

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Posts</h2>
          <p className="text-sm text-muted-foreground">Demo resource - {posts.length} posts</p>
        </div>
        {canCreate && (
          <Dialog open={createOpen} onOpenChange={(o) => { setCreateOpen(o); if (!o) setForm({ title: '', content: '' }) }}>
            <DialogTrigger asChild>
              <Button size="sm"><PlusIcon className="h-4 w-4 mr-2" /> Buat Post</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Buat Post Baru</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Judul</Label>
                  <Input placeholder="Judul post" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Konten</Label>
                  <Textarea placeholder="Tulis konten post..." value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} rows={4} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
                <Button onClick={handleCreate} disabled={isSubmitting}>
                  {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : null} Buat
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Access info */}
      <div className="flex gap-2 flex-wrap">
        <Badge variant={!isLoading ? "default" : "secondary"} className="text-xs">
          READ: {hasAnyRole(['guest', 'user', 'editor', 'admin', 'superadmin']) ? '✓' : '✗'}
        </Badge>
        <Badge variant={canCreate ? "default" : "secondary"} className="text-xs">
          CREATE: {canCreate ? '✓' : '✗'}
        </Badge>
        <Badge variant={canEdit ? "default" : "secondary"} className="text-xs">
          EDIT: {canEdit ? '✓' : '✗'}
        </Badge>
        <Badge variant={canDelete ? "default" : "secondary"} className="text-xs">
          DELETE: {canDelete ? '✓' : '✗'}
        </Badge>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <LoaderIcon className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <FileTextIcon className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground">Belum ada posts</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {posts.map(post => (
            <Card key={post.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-tight">{post.title}</CardTitle>
                  <div className="flex gap-1 shrink-0">
                    {canEdit && (
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(post)}>
                        <PencilIcon className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canDelete && (
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeletePost(post)}>
                        <TrashIcon className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
                <CardDescription className="text-xs">by {post.author}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-3">{post.content}</p>
              </CardContent>
              <CardFooter className="pt-0">
                <p className="text-xs text-muted-foreground">
                  {new Date(post.createdAt).toLocaleDateString('id-ID')}
                </p>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editPost} onOpenChange={(o) => { if (!o) { setEditPost(null); setForm({ title: '', content: '' }) } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Post</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Judul</Label>
              <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Konten</Label>
              <Textarea value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} rows={4} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditPost(null)}>Batal</Button>
            <Button onClick={handleEdit} disabled={isSubmitting}>
              {isSubmitting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : null} Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deletePost} onOpenChange={(o) => { if (!o) setDeletePost(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Post?</AlertDialogTitle>
            <AlertDialogDescription>Post <strong>"{deletePost?.title}"</strong> akan dihapus permanen.</AlertDialogDescription>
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
