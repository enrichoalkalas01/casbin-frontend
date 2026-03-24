"use client"

import { useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { usersApi } from "@/lib/api"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { LoaderIcon, ShieldIcon } from "lucide-react"

export default function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' })
  const [isSaving, setIsSaving] = useState(false)

  const initials = user?.username?.slice(0, 2).toUpperCase() || 'U'

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error("Password tidak cocok")
    }
    if (passwordForm.newPassword.length < 6) {
      return toast.error("Password minimal 6 karakter")
    }
    setIsSaving(true)
    try {
      await usersApi.updatePassword(user!._id, passwordForm.newPassword)
      toast.success("Password berhasil diubah")
      setPasswordForm({ newPassword: '', confirmPassword: '' })
    } catch {
      toast.error("Gagal mengubah password")
    } finally {
      setIsSaving(false)
    }
  }

  const USER_TYPE_COLORS: Record<string, string> = {
    superadmin: "bg-red-100 text-red-700 border-red-200",
    admin: "bg-orange-100 text-orange-700 border-orange-200",
    editor: "bg-blue-100 text-blue-700 border-blue-200",
    user: "bg-gray-100 text-gray-700 border-gray-200",
    guest: "bg-green-100 text-green-700 border-green-200",
  }

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold">Profile</h2>
        <p className="text-sm text-muted-foreground">Informasi akun Anda</p>
      </div>

      {/* Profile Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <CardTitle>{user?.username}</CardTitle>
              <CardDescription>{user?.email || 'Tidak ada email'}</CardDescription>
              <div className="flex gap-2 mt-1">
                <Badge variant="outline" className={`text-xs ${USER_TYPE_COLORS[user?.userType || 'user']}`}>
                  {user?.userType}
                </Badge>
                {user?.directRoles?.map(role => (
                  <Badge key={role} variant="secondary" className="text-xs">{role}</Badge>
                ))}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">User ID</p>
              <p className="font-mono text-xs">{user?._id}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Member since</p>
              <p>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Department</p>
              <p>{user?.attributes?.department || '-'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Level</p>
              <p>{user?.attributes?.level || 1}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Roles & Permissions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldIcon className="h-4 w-4" /> Roles & Permissions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-xs text-muted-foreground mb-2">Direct Roles</p>
            <div className="flex flex-wrap gap-1.5">
              {user?.directRoles?.length ? (
                user.directRoles.map(role => <Badge key={role}>{role}</Badge>)
              ) : (
                <span className="text-sm text-muted-foreground italic">Tidak ada direct role</span>
              )}
            </div>
          </div>
          {user?.allRoles && user.allRoles.filter(r => !user.directRoles?.includes(r)).length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">Inherited Roles</p>
              <div className="flex flex-wrap gap-1.5">
                {user.allRoles
                  .filter(r => !user.directRoles?.includes(r))
                  .map(role => <Badge key={role} variant="outline">{role}</Badge>)}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ganti Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <div className="space-y-1.5">
              <Label>Password Baru</Label>
              <Input
                type="password"
                placeholder="Min. 6 karakter"
                value={passwordForm.newPassword}
                onChange={e => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Konfirmasi Password</Label>
              <Input
                type="password"
                placeholder="Ulangi password baru"
                value={passwordForm.confirmPassword}
                onChange={e => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))}
                required
              />
            </div>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : null}
              Ganti Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
