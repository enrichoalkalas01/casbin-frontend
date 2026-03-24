"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { orgApi } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import type { Organization, OrgPost, OrgMember } from "@/lib/types"
import {
  Card, CardContent, CardHeader, CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  FileTextIcon, UsersIcon, CalendarIcon, CheckCircleIcon,
  LogInIcon, LogOutIcon,
} from "lucide-react"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { id as localeId } from "date-fns/locale"

export default function OrgOverviewPage() {
  const { user }  = useAuth()
  const params    = useParams()
  const router    = useRouter()
  const orgId     = params.id as string

  const [org, setOrg]             = useState<Organization | null>(null)
  const [posts, setPosts]         = useState<OrgPost[]>([])
  const [members, setMembers]     = useState<OrgMember[]>([])
  const [loading, setLoading]     = useState(true)

  async function loadData() {
    try {
      const [orgRes, postsRes] = await Promise.all([
        orgApi.get(orgId),
        orgApi.getPosts(orgId).catch(() => ({ data: { data: [] } })),
      ])
      setOrg(orgRes.data.data)
      setPosts(postsRes.data.data)

      if (orgRes.data.data.isMember) {
        const membersRes = await orgApi.getMembers(orgId).catch(() => ({ data: { data: [] } }))
        setMembers(membersRes.data.data)
      }
    } catch {
      toast.error("Gagal memuat data organisasi")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [orgId])

  async function handleJoin() {
    try {
      await orgApi.join(orgId)
      toast.success("Berhasil bergabung!")
      loadData()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal bergabung")
    }
  }

  async function handleLeave() {
    if (!confirm("Keluar dari organisasi ini?")) return
    try {
      await orgApi.leave(orgId)
      toast.success("Berhasil keluar.")
      router.push("/dashboard/organizations")
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal keluar")
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!org) return null

  const recentPosts   = posts.slice(0, 3)
  const recentMembers = members.slice(0, 5)

  return (
    <div className="p-6 space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <UsersIcon className="size-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{org.memberCount}</p>
                <p className="text-xs text-muted-foreground">Member</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <FileTextIcon className="size-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{posts.length}</p>
                <p className="text-xs text-muted-foreground">Post</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <CheckCircleIcon className="size-8 text-purple-500" />
              <div>
                <p className="text-sm font-semibold">
                  {org.settings.allowMemberPost ? "Terbuka" : "Terbatas"}
                </p>
                <p className="text-xs text-muted-foreground">Akses post</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Join / Leave */}
      {!org.isMember && org.settings.isPublic && (
        <Card className="border-dashed">
          <CardContent className="pt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Kamu belum bergabung ke organisasi ini.</p>
            <Button onClick={handleJoin}>
              <LogInIcon className="size-4 mr-2" />
              Gabung Sekarang
            </Button>
          </CardContent>
        </Card>
      )}
      {org.isMember && org.myRole !== "owner" && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={handleLeave} className="text-orange-600 border-orange-200">
            <LogOutIcon className="size-4 mr-2" />
            Keluar Organisasi
          </Button>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Posts */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">Post Terbaru</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => router.push(`/dashboard/organizations/${orgId}/posts`)}>
              Lihat semua
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentPosts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Belum ada post.</p>
            ) : recentPosts.map(post => (
              <div key={post._id} className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium line-clamp-1">{post.title}</p>
                  <Badge variant="outline" className="text-xs shrink-0">{post.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <CalendarIcon className="size-3" />
                  {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: localeId })}
                  {" · "}{post.author.username}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Members */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">Member</CardTitle>
            {org.isMember && (
              <Button variant="ghost" size="sm" onClick={() => router.push(`/dashboard/organizations/${orgId}/members`)}>
                Lihat semua
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-2">
            {recentMembers.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                {org.isMember ? "Belum ada member lain." : "Bergabung untuk lihat member."}
              </p>
            ) : recentMembers.map(m => (
              <div key={m._id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                    {m.user.username.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm">{m.user.username}</span>
                </div>
                <Badge variant="outline" className="text-xs">{m.role}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
