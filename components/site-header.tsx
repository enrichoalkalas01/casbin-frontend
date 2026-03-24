"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Badge } from "@/components/ui/badge"
import { configApi } from "@/lib/api"

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/posts": "Posts",
  "/dashboard/analytics": "Analytics",
  "/dashboard/users": "User Management",
  "/dashboard/roles": "Role Manager",
  "/dashboard/policies": "RBAC Policies",
  "/dashboard/abac": "ABAC Policies",
  "/dashboard/menus": "Menu Access",
  "/dashboard/casbin": "Casbin Config",
  "/dashboard/profile": "Profile",
}

const MODE_COLORS: Record<string, string> = {
  rbac: "bg-blue-100 text-blue-700 border-blue-200",
  abac: "bg-purple-100 text-purple-700 border-purple-200",
  hybrid: "bg-green-100 text-green-700 border-green-200",
}

export function SiteHeader() {
  const pathname = usePathname()
  const [mode, setMode] = useState<string>("rbac")

  const title = PAGE_TITLES[pathname] || "Dashboard"

  useEffect(() => {
    configApi.getMode()
      .then(res => setMode(res.data.data.currentMode))
      .catch(() => {})
  }, [pathname])

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
        <h1 className="text-base font-medium flex-1">{title}</h1>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground hidden sm:block">Casbin Mode:</span>
          <Badge
            variant="outline"
            className={`text-xs font-semibold ${MODE_COLORS[mode] || MODE_COLORS.rbac}`}
          >
            {mode?.toUpperCase()}
          </Badge>
        </div>
      </div>
    </header>
  )
}
