"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { configApi, rolesApi, usersApi, policiesApi, abacApi } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  UsersIcon,
  ShieldIcon,
  ListIcon,
  DatabaseIcon,
  ActivityIcon,
  CheckCircleIcon,
} from "lucide-react"

interface Stats {
  totalUsers: number
  totalRoles: number
  totalPolicies: number
  totalAbacPolicies: number
  casbinMode: string
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadStats() {
      try {
        const [usersRes, rolesRes, policiesRes, abacRes, modeRes] = await Promise.allSettled([
          usersApi.getAll(),
          rolesApi.getAll(),
          policiesApi.getAll(),
          abacApi.getAll(),
          configApi.getMode(),
        ])

        setStats({
          totalUsers: usersRes.status === 'fulfilled' ? usersRes.value.data.count : 0,
          totalRoles: rolesRes.status === 'fulfilled' ? rolesRes.value.data.data.length : 0,
          totalPolicies: policiesRes.status === 'fulfilled' ? policiesRes.value.data.count : 0,
          totalAbacPolicies: abacRes.status === 'fulfilled' ? abacRes.value.data.count : 0,
          casbinMode: modeRes.status === 'fulfilled' ? modeRes.value.data.data.currentMode : 'rbac',
        })
      } catch {
        // ignore - user might not have access to all stats
      } finally {
        setIsLoading(false)
      }
    }
    loadStats()
  }, [])

  const MODE_INFO: Record<string, { label: string; desc: string; color: string }> = {
    rbac: { label: "RBAC", desc: "Role Based Access Control", color: "text-blue-600" },
    abac: { label: "ABAC", desc: "Attribute Based Access Control", color: "text-purple-600" },
    hybrid: { label: "HYBRID", desc: "RBAC + ABAC Combined", color: "text-green-600" },
  }

  const modeInfo = MODE_INFO[stats?.casbinMode || 'rbac']

  const ROLE_DESCRIPTIONS: Record<string, string> = {
    superadmin: "Akses penuh ke semua fitur dan konfigurasi sistem",
    admin: "Kelola users, roles, dan policies",
    editor: "Buat dan edit konten (posts)",
    user: "Akses konten dasar",
    guest: "Akses view-only yang sangat terbatas",
  }

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">

        {/* Welcome */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Selamat datang, {user?.username}!
            </h2>
            <p className="text-muted-foreground">
              {ROLE_DESCRIPTIONS[user?.directRoles?.[0] || ''] || "Lihat akses dan permission Anda di sini."}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant="outline" className="text-sm px-3 py-1 capitalize">
              {user?.userType}
            </Badge>
            {user?.directRoles?.map(role => (
              <Badge key={role} variant="secondary" className="text-xs">{role}</Badge>
            ))}
          </div>
        </div>

        {/* Casbin Mode Card */}
        {stats && (
          <Card className="border-2 border-dashed">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                  <ShieldIcon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Mode Casbin Aktif</p>
                  <p className={`text-xl font-bold ${modeInfo?.color}`}>{modeInfo?.label}</p>
                  <p className="text-xs text-muted-foreground">{modeInfo?.desc}</p>
                </div>
                <div className="ml-auto">
                  <CheckCircleIcon className="w-6 h-6 text-green-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Cards */}
        {stats && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <UsersIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalUsers}</div>
                <p className="text-xs text-muted-foreground">Registered accounts</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Roles</CardTitle>
                <ShieldIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalRoles}</div>
                <p className="text-xs text-muted-foreground">Active roles in system</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">RBAC Policies</CardTitle>
                <ListIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalPolicies}</div>
                <p className="text-xs text-muted-foreground">Role-based rules</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">ABAC Policies</CardTitle>
                <DatabaseIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalAbacPolicies}</div>
                <p className="text-xs text-muted-foreground">Attribute-based rules</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* User Info Card */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informasi Akun</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Username</span>
                <span className="font-medium">{user?.username}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{user?.email || '-'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">User Type</span>
                <Badge variant="outline" className="capitalize text-xs">{user?.userType}</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Department</span>
                <span className="font-medium">{user?.attributes?.department || '-'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Level</span>
                <span className="font-medium">{user?.attributes?.level || 1}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Roles & Permissions</CardTitle>
              <CardDescription>Roles yang Anda miliki (termasuk inheritance)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">Direct Roles</p>
                  <div className="flex flex-wrap gap-1.5">
                    {user?.directRoles?.length ? (
                      user.directRoles.map(role => (
                        <Badge key={role} className="text-xs">{role}</Badge>
                      ))
                    ) : (
                      <span className="text-sm text-muted-foreground italic">Tidak ada role</span>
                    )}
                  </div>
                </div>
                {user?.allRoles && user.allRoles.length > user.directRoles?.length && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5 mt-2">Inherited Roles</p>
                    <div className="flex flex-wrap gap-1.5">
                      {user.allRoles
                        .filter(r => !user.directRoles?.includes(r))
                        .map(role => (
                          <Badge key={role} variant="outline" className="text-xs">{role}</Badge>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}
