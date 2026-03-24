"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { authApi } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ShieldIcon, LoaderIcon } from "lucide-react"

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ username: "", password: "", confirmPassword: "", email: "", userType: "user" })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  function handleChange(key: string, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (form.password !== form.confirmPassword) {
      return setError("Password dan konfirmasi password tidak cocok.")
    }
    if (form.password.length < 6) {
      return setError("Password minimal 6 karakter.")
    }

    setIsLoading(true)
    try {
      await authApi.register(form.username.trim(), form.password, form.email || undefined, form.userType)
      setSuccess("Akun berhasil dibuat! Hubungi admin untuk mendapatkan role. Silakan login.")
      setTimeout(() => router.push("/login"), 2000)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg || "Registrasi gagal.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-1 text-center">
        <div className="flex justify-center mb-2">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
            <ShieldIcon className="w-6 h-6 text-primary" />
          </div>
        </div>
        <CardTitle className="text-2xl">Buat Akun</CardTitle>
        <CardDescription>Daftar ke Casbin Dashboard</CardDescription>
      </CardHeader>

      <CardContent>
        {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert className="mb-4 border-green-200 bg-green-50"><AlertDescription className="text-green-700">{success}</AlertDescription></Alert>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input id="username" placeholder="Username" value={form.username} onChange={e => handleChange('username', e.target.value)} required autoFocus />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email (opsional)</Label>
            <Input id="email" type="email" placeholder="email@example.com" value={form.email} onChange={e => handleChange('email', e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="userType">Tipe User</Label>
            <Select value={form.userType} onValueChange={(v) => handleChange('userType', v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="guest">Guest</SelectItem>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="editor">Editor</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" placeholder="Min. 6 karakter" value={form.password} onChange={e => handleChange('password', e.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
            <Input id="confirmPassword" type="password" placeholder="Ulangi password" value={form.confirmPassword} onChange={e => handleChange('confirmPassword', e.target.value)} required />
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? <><LoaderIcon className="mr-2 h-4 w-4 animate-spin" /> Mendaftar...</> : "Daftar"}
          </Button>
        </form>
      </CardContent>

      <CardFooter>
        <p className="text-sm text-muted-foreground text-center w-full">
          Sudah punya akun?{" "}
          <Link href="/login" className="text-primary hover:underline font-medium">Masuk</Link>
        </p>
      </CardFooter>
    </Card>
  )
}
