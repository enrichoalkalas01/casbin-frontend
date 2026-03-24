"use client"

import { useEffect, useState } from "react"
import { configApi, rolesApi } from "@/lib/api"
import type { CasbinMode } from "@/lib/types"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LoaderIcon, ShieldIcon, CheckCircleIcon, AlertTriangleIcon, ZapIcon } from "lucide-react"

interface ModeInfo {
  label: string
  desc: string
  features: string[]
  limitations: string[]
  color: string
  bgColor: string
}

const MODE_INFO: Record<CasbinMode, ModeInfo> = {
  rbac: {
    label: "RBAC",
    desc: "Role Based Access Control",
    features: ["Role assignment ke user", "Role hierarchy (inheritance)", "Simple dan cepat", "Mudah dipahami"],
    limitations: ["Kurang fleksibel untuk kondisi kompleks", "Tidak mempertimbangkan attributes"],
    color: "text-blue-600",
    bgColor: "bg-blue-50 border-blue-200",
  },
  abac: {
    label: "ABAC",
    desc: "Attribute Based Access Control",
    features: ["Policy berdasarkan attributes user", "Lebih fleksibel", "Support kondisi kompleks", "Operator: eq, ne, gt, gte, in, dll"],
    limitations: ["Lebih kompleks untuk dikelola", "Role hierarchy tidak berlaku"],
    color: "text-purple-600",
    bgColor: "bg-purple-50 border-purple-200",
  },
  hybrid: {
    label: "HYBRID",
    desc: "RBAC + ABAC Combined",
    features: ["Cek RBAC terlebih dahulu", "Jika RBAC denied, cek ABAC", "Fleksibilitas maksimal", "Support semua kasus"],
    limitations: ["Evaluasi lebih lambat", "Konfigurasi lebih kompleks"],
    color: "text-green-600",
    bgColor: "bg-green-50 border-green-200",
  },
}

export default function CasbinConfigPage() {
  const [currentMode, setCurrentMode] = useState<CasbinMode>('rbac')
  const [selectedMode, setSelectedMode] = useState<CasbinMode>('rbac')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Permission test
  const [testForm, setTestForm] = useState({ username: '', resource: '/api/posts', action: 'GET' })
  const [testResult, setTestResult] = useState<{ allowed: boolean; username: string; resource: string; action: string } | null>(null)
  const [isTesting, setIsTesting] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const res = await configApi.getMode()
        const mode = res.data.data.currentMode as CasbinMode
        setCurrentMode(mode)
        setSelectedMode(mode)
      } catch {
        toast.error("Gagal memuat config")
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

  async function handleSaveMode() {
    if (selectedMode === currentMode) {
      return toast.info("Mode sudah sama, tidak ada perubahan")
    }
    setIsSaving(true)
    try {
      await configApi.setMode(selectedMode)
      setCurrentMode(selectedMode)
      toast.success(`Mode berhasil diubah ke ${selectedMode.toUpperCase()}`)
    } catch {
      toast.error("Gagal mengubah mode")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleTest() {
    if (!testForm.username || !testForm.resource || !testForm.action) {
      return toast.error("Semua field wajib diisi")
    }
    setIsTesting(true)
    try {
      const res = await rolesApi.check(testForm.username, testForm.resource, testForm.action)
      setTestResult(res.data.data)
    } catch {
      toast.error("Gagal melakukan test")
    } finally {
      setIsTesting(false)
    }
  }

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
        <h2 className="text-xl font-semibold">Casbin Configuration</h2>
        <p className="text-sm text-muted-foreground">Konfigurasi mode Casbin dan test permission</p>
      </div>

      {/* Current Mode */}
      <Card className={`border-2 ${MODE_INFO[currentMode].bgColor}`}>
        <CardContent className="pt-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-white shadow-sm">
              <ShieldIcon className={`w-7 h-7 ${MODE_INFO[currentMode].color}`} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground">Mode Aktif</p>
                <Badge className={`${MODE_INFO[currentMode].color} bg-white border`}>LIVE</Badge>
              </div>
              <p className={`text-3xl font-bold ${MODE_INFO[currentMode].color}`}>{MODE_INFO[currentMode].label}</p>
              <p className="text-sm text-muted-foreground">{MODE_INFO[currentMode].desc}</p>
            </div>
            <CheckCircleIcon className="w-8 h-8 text-green-500" />
          </div>
        </CardContent>
      </Card>

      {/* Mode Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ubah Mode Casbin</CardTitle>
          <CardDescription>Pilih mode authorization yang ingin digunakan. Perubahan langsung berlaku.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {(Object.keys(MODE_INFO) as CasbinMode[]).map(mode => {
              const info = MODE_INFO[mode]
              const isSelected = selectedMode === mode
              const isCurrent = currentMode === mode
              return (
                <button
                  key={mode}
                  onClick={() => setSelectedMode(mode)}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    isSelected ? `${info.bgColor} border-current ${info.color}` : 'border-border hover:border-muted-foreground'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className={`text-lg font-bold ${isSelected ? info.color : ''}`}>{info.label}</p>
                    {isCurrent && <Badge variant="secondary" className="text-xs">Current</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{info.desc}</p>
                  <ul className="space-y-0.5">
                    {info.features.map((f, i) => (
                      <li key={i} className="text-xs flex items-start gap-1">
                        <span className="text-green-500 mt-0.5">✓</span> {f}
                      </li>
                    ))}
                  </ul>
                  {info.limitations.length > 0 && (
                    <ul className="space-y-0.5 mt-2">
                      {info.limitations.map((l, i) => (
                        <li key={i} className="text-xs flex items-start gap-1 text-muted-foreground">
                          <span className="text-yellow-500 mt-0.5">⚠</span> {l}
                        </li>
                      ))}
                    </ul>
                  )}
                </button>
              )
            })}
          </div>

          {selectedMode !== currentMode && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200">
              <AlertTriangleIcon className="h-4 w-4 text-amber-600 shrink-0" />
              <p className="text-sm text-amber-700">
                Mengubah mode dari <strong>{currentMode.toUpperCase()}</strong> ke <strong>{selectedMode.toUpperCase()}</strong>. Perubahan berlaku langsung untuk semua request baru.
              </p>
            </div>
          )}

          <Button onClick={handleSaveMode} disabled={isSaving || selectedMode === currentMode}>
            {isSaving ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : <ZapIcon className="h-4 w-4 mr-2" />}
            {selectedMode === currentMode ? "Mode Sama" : `Aktifkan ${selectedMode.toUpperCase()}`}
          </Button>
        </CardContent>
      </Card>

      {/* Permission Test */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Test Permission (Mode Saat Ini: {currentMode.toUpperCase()})</CardTitle>
          <CardDescription>Uji apakah user tertentu bisa akses resource, menggunakan mode yang aktif</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Username</Label>
              <Input placeholder="superadmin" value={testForm.username} onChange={e => setTestForm(p => ({ ...p, username: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Resource</Label>
              <Input placeholder="/api/posts" value={testForm.resource} onChange={e => setTestForm(p => ({ ...p, resource: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Action</Label>
              <Select value={testForm.action} onValueChange={v => setTestForm(p => ({ ...p, action: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['GET', 'POST', 'PUT', 'DELETE', 'VIEW', '*'].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={handleTest} disabled={isTesting}>
            {isTesting ? <LoaderIcon className="h-4 w-4 animate-spin mr-2" /> : <ZapIcon className="h-4 w-4 mr-2" />}
            Test Sekarang
          </Button>

          {testResult && (
            <div className={`p-4 rounded-xl border-2 ${testResult.allowed ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
              <div className={`text-3xl font-bold mb-2 ${testResult.allowed ? 'text-green-600' : 'text-red-600'}`}>
                {testResult.allowed ? '✓ ALLOWED' : '✗ DENIED'}
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div><p className="text-xs text-muted-foreground">User</p><p className="font-medium">{testResult.username}</p></div>
                <div><p className="text-xs text-muted-foreground">Resource</p><p className="font-medium font-mono">{testResult.resource}</p></div>
                <div><p className="text-xs text-muted-foreground">Action</p><p className="font-medium">{testResult.action}</p></div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
