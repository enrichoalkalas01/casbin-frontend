"use client"

import { useEffect, useState } from "react"
import { useParams, usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import { orgApi } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import type { Organization } from "@/lib/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ArrowLeftIcon, UsersIcon, GlobeIcon, LockIcon,
  LayoutDashboardIcon, FileTextIcon, SettingsIcon, ShieldIcon,
} from "lucide-react"

const ROLE_COLOR: Record<string, string> = {
  owner:          "bg-yellow-100 text-yellow-800 border-yellow-200",
  admin:          "bg-blue-100 text-blue-800 border-blue-200",
  moderator:      "bg-purple-100 text-purple-800 border-purple-200",
  member:         "bg-green-100 text-green-800 border-green-200",
  platform_admin: "bg-red-100 text-red-800 border-red-200",
}

const TABS = [
  { label: "Overview",  href: "",           icon: LayoutDashboardIcon },
  { label: "Posts",     href: "/posts",      icon: FileTextIcon },
  { label: "Members",   href: "/members",    icon: UsersIcon },
  { label: "Settings",  href: "/settings",   icon: SettingsIcon },
]

export default function OrgLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const params   = useParams()
  const pathname = usePathname()
  const router   = useRouter()
  const id       = params.id as string

  const [org, setOrg]         = useState<Organization | null>(null)
  const [loading, setLoading] = useState(true)

  const isPlatAdmin = user?.userType === "admin" || user?.userType === "superadmin"

  useEffect(() => {
    async function load() {
      try {
        const res = await orgApi.get(id)
        setOrg(res.data.data)
      } catch {
        router.push("/dashboard/organizations")
      } finally {
        setLoading(false)
      }
    }
    if (id) load()
  }, [id])

  // Determine if user can see Settings tab
  const canSettings = isPlatAdmin || org?.myRole === "owner" || org?.myRole === "admin"

  const visibleTabs = TABS.filter(t => t.href !== "/settings" || canSettings)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!org) return null

  const base = `/dashboard/organizations/${id}`

  const myRole = isPlatAdmin && !org.myRole ? "platform_admin" : org.myRole

  return (
    <div className="flex flex-col h-full">
      {/* Org Header */}
      <div className="border-b bg-card px-6 py-4">
        <div className="flex items-start gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="mt-0.5 shrink-0"
            onClick={() => router.push("/dashboard/organizations")}
          >
            <ArrowLeftIcon className="size-4" />
          </Button>

          {/* Avatar placeholder */}
          <div className="size-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 text-lg font-bold text-primary">
            {org.name.charAt(0).toUpperCase()}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold truncate">{org.name}</h1>
              {!org.isActive && <Badge variant="secondary">Nonaktif</Badge>}
              {myRole && (
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${ROLE_COLOR[myRole] || ""}`}>
                  {myRole === "platform_admin" ? (
                    <span className="flex items-center gap-1"><ShieldIcon className="size-3" /> Platform Admin</span>
                  ) : myRole}
                </span>
              )}
            </div>

            <p className="text-sm text-muted-foreground mt-0.5 truncate">
              {org.description || "Tidak ada deskripsi"}
            </p>

            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <UsersIcon className="size-3" /> {org.memberCount} member
              </span>
              <span className="flex items-center gap-1">
                {org.settings.isPublic
                  ? <><GlobeIcon className="size-3" /> Public</>
                  : <><LockIcon className="size-3" /> Private</>}
              </span>
              <span>@{org.slug}</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <nav className="flex gap-1 mt-4 -mb-4">
          {visibleTabs.map(tab => {
            const href      = base + tab.href
            const isActive  = tab.href === ""
              ? pathname === base
              : pathname.startsWith(href)
            return (
              <Link
                key={tab.href}
                href={href}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-t-md border-b-2 transition-colors ${
                  isActive
                    ? "border-primary text-primary font-medium"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <tab.icon className="size-4" />
                {tab.label}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Page content */}
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  )
}
