"use client"

import { useEffect, useState } from "react"
import { rolesApi, policiesApi, usersApi, abacApi } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ChartBarIcon, UsersIcon, ShieldIcon, ListIcon, DatabaseIcon, LoaderIcon } from "lucide-react"

interface Stats {
  totalUsers: number
  totalRoles: string[]
  totalPolicies: number
  totalAbacPolicies: number
  roleDistribution: Record<string, number>
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [usersRes, rolesRes, policiesRes, abacRes, assignmentsRes] = await Promise.allSettled([
          usersApi.getAll(),
          rolesApi.getAll(),
          policiesApi.getAll(),
          abacApi.getAll(),
          rolesApi.getAssignments(),
        ])

        const users = usersRes.status === 'fulfilled' ? usersRes.value.data.data : []
        const roles = rolesRes.status === 'fulfilled' ? rolesRes.value.data.data : []
        const policies = policiesRes.status === 'fulfilled' ? policiesRes.value.data.count : 0
        const abacPolicies = abacRes.status === 'fulfilled' ? abacRes.value.data.count : 0
        const assignments = assignmentsRes.status === 'fulfilled' ? assignmentsRes.value.data.data : []

        // Count users per role
        const roleDistribution: Record<string, number> = {}
        roles.forEach((r: string) => { roleDistribution[r] = 0 })
        assignments.forEach((a: { entity: string; role: string }) => {
          if (!roles.includes(a.entity)) { // entity is a user
            roleDistribution[a.role] = (roleDistribution[a.role] || 0) + 1
          }
        })

        setStats({
          totalUsers: users.length,
          totalRoles: roles,
          totalPolicies: policies,
          totalAbacPolicies: abacPolicies,
          roleDistribution,
        })
      } catch {
        // silent fail
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <LoaderIcon className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">
      <div>
        <h2 className="text-xl font-semibold">Analytics</h2>
        <p className="text-sm text-muted-foreground">Ringkasan sistem authorization</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalUsers ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Registered accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Roles</CardTitle>
            <ShieldIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalRoles?.length ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Active roles</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">RBAC Policies</CardTitle>
            <ListIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalPolicies ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Role-based rules</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ABAC Policies</CardTitle>
            <DatabaseIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalAbacPolicies ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Attribute-based rules</p>
          </CardContent>
        </Card>
      </div>

      {/* Role Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Distribusi User per Role</CardTitle>
          <CardDescription>Berapa banyak user yang memiliki setiap role</CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.roleDistribution && Object.keys(stats.roleDistribution).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(stats.roleDistribution)
                .sort((a, b) => b[1] - a[1])
                .map(([role, count]) => (
                  <div key={role} className="flex items-center gap-3">
                    <Badge variant="outline" className="w-24 text-center justify-center">{role}</Badge>
                    <div className="flex-1 bg-muted rounded-full h-2">
                      <div
                        className="bg-primary rounded-full h-2 transition-all"
                        style={{ width: `${stats.totalUsers > 0 ? (count / stats.totalUsers) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium w-8 text-right">{count}</span>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Tidak ada data</p>
          )}
        </CardContent>
      </Card>

      {/* All Roles */}
      {stats?.totalRoles && stats.totalRoles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Semua Roles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {stats.totalRoles.map(role => (
                <Badge key={role} variant="secondary">{role}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
