"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { menusApi } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { MenuItem } from "@/lib/types";
import { NavUser } from "@/components/nav-user";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarGroupContent,
} from "@/components/ui/sidebar";
import {
    ShieldIcon,
    LayoutDashboardIcon,
    FileTextIcon,
    ChartBarIcon,
    UsersIcon,
    ListIcon,
    DatabaseIcon,
    FolderIcon,
    Settings2Icon,
    UserIcon,
    CircleIcon,
} from "lucide-react";

// Icon map - dari string key ke React component
const ICON_MAP: Record<string, React.ReactNode> = {
    LayoutDashboardIcon: <LayoutDashboardIcon className="size-4" />,
    FileTextIcon: <FileTextIcon className="size-4" />,
    ChartBarIcon: <ChartBarIcon className="size-4" />,
    UsersIcon: <UsersIcon className="size-4" />,
    ListIcon: <ListIcon className="size-4" />,
    DatabaseIcon: <DatabaseIcon className="size-4" />,
    FolderIcon: <FolderIcon className="size-4" />,
    Settings2Icon: <Settings2Icon className="size-4" />,
    ShieldIcon: <ShieldIcon className="size-4" />,
    UserIcon: <UserIcon className="size-4" />,
};

function getIcon(iconName: string) {
    return ICON_MAP[iconName] || <CircleIcon className="size-4" />;
}

const SECTION_LABELS: Record<string, string> = {
    main: "Main",
    admin: "Administration",
    secondary: "Settings",
    documents: "Documents",
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { user } = useAuth();
    const pathname = usePathname();
    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function loadMenus() {
            try {
                const res = await menusApi.getAccessible();
                setMenuItems(res.data.data);
            } catch {
                setMenuItems([]);
            } finally {
                setIsLoading(false);
            }
        }
        if (user) loadMenus();
    }, [user]);

    // Group menu items by section
    const sections = menuItems.reduce<Record<string, MenuItem[]>>(
        (acc, item) => {
            if (!acc[item.section]) acc[item.section] = [];
            acc[item.section].push(item);
            return acc;
        },
        {},
    );

    const sectionOrder = ["main", "admin", "documents", "secondary"];

    return (
        <Sidebar collapsible="offcanvas" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            className="data-[slot=sidebar-menu-button]:p-1.5!"
                        >
                            <Link href="/dashboard">
                                <ShieldIcon className="size-5!" />
                                <span className="text-base font-semibold">
                                    Casbin Dashboard
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {isLoading ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary" />
                    </div>
                ) : (
                    sectionOrder.map((section) => {
                        const items = sections[section];
                        if (!items || items.length === 0) return null;

                        return (
                            <SidebarGroup key={section}>
                                {section !== "main" && (
                                    <SidebarGroupLabel>
                                        {SECTION_LABELS[section] || section}
                                    </SidebarGroupLabel>
                                )}
                                <SidebarGroupContent>
                                    <SidebarMenu>
                                        {items
                                            .sort((a, b) => a.order - b.order)
                                            .map((item) => {
                                                console.log(item);
                                                const isActive =
                                                    pathname === item.url ||
                                                    pathname.startsWith(
                                                        item.url + "/",
                                                    );
                                                return (
                                                    <SidebarMenuItem
                                                        key={item.key}
                                                    >
                                                        <SidebarMenuButton
                                                            asChild
                                                            isActive={isActive}
                                                        >
                                                            <Link
                                                                href={item.url}
                                                            >
                                                                {getIcon(
                                                                    item.icon,
                                                                )}
                                                                <span>
                                                                    {item.title}
                                                                </span>
                                                            </Link>
                                                        </SidebarMenuButton>
                                                    </SidebarMenuItem>
                                                );
                                            })}
                                    </SidebarMenu>
                                </SidebarGroupContent>
                            </SidebarGroup>
                        );
                    })
                )}
            </SidebarContent>

            <SidebarFooter>
                {user && (
                    <NavUser
                        user={{
                            name: user.username,
                            email: user.email || user.username,
                            avatar: "",
                            userType: user.userType,
                            roles: user.directRoles || [],
                        }}
                    />
                )}
            </SidebarFooter>
        </Sidebar>
    );
}
