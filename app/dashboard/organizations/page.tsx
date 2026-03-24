"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { orgApi } from "@/lib/api"
import type { Organization } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  PlusIcon, UsersIcon, GlobeIcon, LockIcon, MoreVerticalIcon,
  BuildingIcon, SearchIcon, LogInIcon, LogOutIcon, Trash2Icon, SettingsIcon,
} from "lucide-react"
import { toast } from "sonner"

const ROLE_COLOR: Record<string, string> = {
  owner:     "bg-yellow-100 text-yellow-800",
  admin:     "bg-blue-100 text-blue-800",
  moderator: "bg-purple-100 text-purple-800",
  member:    "bg-green-100 text-green-800",
}

export default function OrganizationsPage() {
  const { user } = useAuth()
  const router   = useRouter()
  const [orgs, setOrgs]       = useState<Organization[]>([])
  const [search, setSearch]   = useState("")
  const [loading, setLoading] = useState(true)

  const isPlatAdmin = user?.userType === "admin" || user?.userType === "superadmin"

  async function loadOrgs() {
    try {
      const res = await orgApi.list()
      setOrgs(res.data.data)
    } catch {
      toast.error("Gagal memuat organisasi")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadOrgs() }, [])

  async function handleJoin(id: string) {
    try {
      await orgApi.join(id)
      toast.success("Berhasil bergabung!")
      loadOrgs()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal bergabung")
    }
  }

  async function handleLeave(id: string) {
    try {
      await orgApi.leave(id)
      toast.success("Berhasil keluar dari organisasi.")
      loadOrgs()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg || "Gagal keluar")
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus organisasi "${name}"? Semua data akan ikut terhapus.`)) return
    try {
      await orgApi.delete(id)
      toast.success("Organisasi dihapus.")
      loadOrgs()
    } catch {
      toast.error("Gagal menghapus organisasi")
    }
  }

  async function handleToggleStatus(id: string) {
    try {
      await orgApi.toggleStatus(id)
      toast.success("Status diperbarui.")
      loadOrgs()
    } catch {
      toast.error("Gagal mengubah status")
    }
  }

  const filtered = orgs.filter(o =>
    o.name.toLowerCase().includes(search.toLowerCase()) ||
    o.description.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BuildingIcon className="size-6" />
            Organisations
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Kelola organisasi dan komunitas
          </p>
        </div>
        <Button onClick={() => router.push("/dashboard/organizations/new")}>
          <PlusIcon className="size-4 mr-2" />
          Buat Organisasi
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Cari organisasi..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BuildingIcon className="size-12 mx-auto mb-3 opacity-30" />
          <p>Belum ada organisasi.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(org => (
            <Card
              key={org._id}
              className={`relative transition-all hover:shadow-md ${!org.isActive ? "opacity-60" : ""}`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base truncate">{org.name}</CardTitle>
                    <CardDescription className="text-xs mt-0.5">@{org.slug}</CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-7 shrink-0">
                        <MoreVerticalIcon className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => router.push(`/dashboard/organizations/${org._id}`)}>
                        <SettingsIcon className="size-4 mr-2" /> Buka
                      </DropdownMenuItem>
                      {org.isMember && org.myRole !== "owner" && (
                        <DropdownMenuItem onClick={() => handleLeave(org._id)} className="text-orange-600">
                          <LogOutIcon className="size-4 mr-2" /> Keluar
                        </DropdownMenuItem>
                      )}
                      {(isPlatAdmin || org.myRole === "owner") && (
                        <DropdownMenuItem onClick={() => handleDelete(org._id, org.name)} className="text-destructive">
                          <Trash2Icon className="size-4 mr-2" /> Hapus
                        </DropdownMenuItem>
                      )}
                      {isPlatAdmin && (
                        <DropdownMenuItem onClick={() => handleToggleStatus(org._id)}>
                          {org.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
                  {org.description || "Tidak ada deskripsi."}
                </p>

                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <UsersIcon className="size-3" />
                    {org.memberCount} member
                  </span>
                  <span className="flex items-center gap-1">
                    {org.settings.isPublic
                      ? <><GlobeIcon className="size-3" /> Public</>
                      : <><LockIcon className="size-3" /> Private</>}
                  </span>
                  {!org.isActive && <Badge variant="secondary">Nonaktif</Badge>}
                </div>

                <div className="flex items-center justify-between pt-1">
                  {org.myRole ? (
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLOR[org.myRole]}`}>
                      {org.myRole}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Bukan member</span>
                  )}

                  {org.isMember ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/dashboard/organizations/${org._id}`)}
                    >
                      Buka
                    </Button>
                  ) : org.settings.isPublic ? (
                    <Button size="sm" onClick={() => handleJoin(org._id)}>
                      <LogInIcon className="size-3 mr-1" /> Gabung
                    </Button>
                  ) : (
                    <Badge variant="outline">Private</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
