import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Restaurant } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ImageUpload } from '@/components/ImageUpload'
import {
  Plus,
  Trash2,
  ImagePlus,
  Settings,
  Images,
  Users,
  ChefHat,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  Monitor,
  Sparkles,
  CreditCard,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import QRCode from 'qrcode'

interface GalleryImage {
  id: string
  url: string
  caption: string | null
  sort_order: number
  image_type: string
  created_at: string
}

export interface Waiter {
  id: string
  restaurant_id: string
  telegram_id: number
  username: string | null
  full_name: string | null
  phone: string | null
  is_active: boolean
  language: string
  created_at: string
  updated_at: string
}

export interface WaiterConfig {
  bot_username: string | null
  restaurant_id: string
  join_code: string | null
}

const TYPE_LABELS: Record<string, string> = {
  interior: 'Ichkari',
  exterior: 'Tashqi',
  food: 'Taom',
  team: 'Jamoa',
  other: 'Boshqa',
}

export function SettingsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  
  // Tab state
  const [activeTab, setActiveTab] = useState<'general' | 'portals' | 'gallery' | 'waiters' | 'payments'>('general')

  // Payments State
  const [payments, setPayments] = useState({
    payme: { is_active: false, is_test: true, merchant_id: '', secret_key: '' },
    click: { is_active: false, is_test: true, service_id: '', merchant_id: '', secret_key: '' },
    uzum: { is_active: false, is_test: true, terminal_id: '', api_key: '' },
    cash: { is_active: true },
    card_terminal: { is_active: true },
  })

  // Portals nav toggles state
  const [showKdsNav, setShowKdsNav] = useState(() => localStorage.getItem('zaad_show_kds_in_nav') !== 'false')
  const [showWaiterNav, setShowWaiterNav] = useState(() => localStorage.getItem('zaad_show_waiter_in_nav') !== 'false')
  const [copiedKds, setCopiedKds] = useState(false)
  const [copiedWaiter, setCopiedWaiter] = useState(false)

  const toggleKdsNav = () => {
    const next = !showKdsNav
    setShowKdsNav(next)
    localStorage.setItem('zaad_show_kds_in_nav', String(next))
    window.dispatchEvent(new Event('zaad-portal-settings-changed'))
  }

  const toggleWaiterNav = () => {
    const next = !showWaiterNav
    setShowWaiterNav(next)
    localStorage.setItem('zaad_show_waiter_in_nav', String(next))
    window.dispatchEvent(new Event('zaad-portal-settings-changed'))
  }

  const copyPortalLink = (url: string, type: 'kds' | 'waiter') => {
    navigator.clipboard.writeText(url)
    if (type === 'kds') {
      setCopiedKds(true)
      setTimeout(() => setCopiedKds(false), 2000)
    } else {
      setCopiedWaiter(true)
      setTimeout(() => setCopiedWaiter(false), 2000)
    }
  }

  // Restaurant details state
  const [r, setR] = useState<Restaurant | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  // Gallery states
  const [addingImage, setAddingImage] = useState(false)
  const [newImageUrl, setNewImageUrl] = useState<string | null>(null)
  const [newCaption, setNewCaption] = useState('')
  const [newType, setNewType] = useState('interior')

  // Waiters tab states
  const [waiterQrUrl, setWaiterQrUrl] = useState('')

  useEffect(() => {
    void api.get<Restaurant>('/admin/restaurant').then((res) => setR(res.data))
  }, [])

  // Waiters queries/mutations
  const { data: waiters = [] } = useQuery<Waiter[]>({
    queryKey: ['waiters'],
    queryFn: async () => (await api.get<Waiter[]>('/admin/waiters')).data,
    enabled: activeTab === 'waiters',
  })

  const { data: waiterConfig } = useQuery<WaiterConfig>({
    queryKey: ['waiter-config'],
    queryFn: async () => (await api.get<WaiterConfig>('/admin/waiters/config')).data,
    enabled: activeTab === 'waiters',
  })

  const removeWaiter = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/waiters/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['waiters'] }),
  })

  const regenerateJoinCode = useMutation({
    mutationFn: async () => {
      await api.post('/admin/waiters/config/regenerate')
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['waiter-config'] }),
  })

  const waiterBotLink = waiterConfig?.bot_username
    ? `https://t.me/${waiterConfig.bot_username}`
    : ''

  useEffect(() => {
    if (waiterBotLink) {
      QRCode.toDataURL(waiterBotLink, {
        width: 512,
        margin: 2,
        color: { dark: '#111111', light: '#FFFFFF' },
      })
        .then(setWaiterQrUrl)
        .catch((err) => console.error('Waiter QR generate error:', err))
    }
  }, [waiterBotLink])

  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (r?.payment_settings) {
      setPayments({
        payme: {
          is_active: !!r.payment_settings.payme?.is_active,
          is_test: r.payment_settings.payme?.is_test !== false,
          merchant_id: r.payment_settings.payme?.merchant_id || '',
          secret_key: r.payment_settings.payme?.secret_key || '',
        },
        click: {
          is_active: !!r.payment_settings.click?.is_active,
          is_test: r.payment_settings.click?.is_test !== false,
          service_id: r.payment_settings.click?.service_id || '',
          merchant_id: r.payment_settings.click?.merchant_id || '',
          secret_key: r.payment_settings.click?.secret_key || '',
        },
        uzum: {
          is_active: !!r.payment_settings.uzum?.is_active,
          is_test: r.payment_settings.uzum?.is_test !== false,
          terminal_id: r.payment_settings.uzum?.terminal_id || '',
          api_key: r.payment_settings.uzum?.api_key || '',
        },
        cash: {
          is_active: r.payment_settings.cash?.is_active !== false,
        },
        card_terminal: {
          is_active: r.payment_settings.card_terminal?.is_active !== false,
        },
      })
    }
  }, [r])

  // ================= General Settings Query/Mutations =================
  async function saveGeneralSettings(e: FormEvent) {
    e.preventDefault()
    if (!r) return
    setSaving(true)
    setErrorMsg(null)
    try {
      await api.patch('/admin/restaurant', {
        name: r.name,
        description: r.description,
        phone: r.phone,
        address: r.address,
        default_language: r.default_language,
        logo_url: r.logo_url,
        working_hours_open: r.working_hours_open || '09:00',
        working_hours_close: r.working_hours_close || '22:00',
        reservation_advance_min_hours: Number(r.reservation_advance_min_hours || 0),
        bot_token: r.bot_token || '',
        waiter_bot_token: r.waiter_bot_token || '',
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      
      // Yangilangan ma'lumotlarni olish
      const res = await api.get<Restaurant>('/admin/restaurant')
      setR(res.data)
    } catch (err: any) {
      console.error(err)
      const msg = err.response?.data?.detail || 'Xatolik yuz berdi'
      setErrorMsg(msg)
    } finally {
      setSaving(false)
    }
  }

  // ================= Payments Settings Handler =================
  async function savePaymentSettings(e: FormEvent) {
    e.preventDefault()
    if (!r) return
    setSaving(true)
    setErrorMsg(null)
    try {
      await api.patch('/admin/restaurant', {
        payment_settings: payments,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      
      const res = await api.get<Restaurant>('/admin/restaurant')
      setR(res.data)
    } catch (err: any) {
      console.error(err)
      const msg = err.response?.data?.detail || 'Xatolik yuz berdi'
      setErrorMsg(msg)
    } finally {
      setSaving(false)
    }
  }

  // ================= Gallery Queries/Mutations =================
  const { data: images = [] } = useQuery({
    queryKey: ['gallery'],
    queryFn: async () => (await api.get<GalleryImage[]>('/admin/gallery')).data,
    enabled: activeTab === 'gallery',
  })

  const addImage = useMutation({
    mutationFn: async () => {
      if (!newImageUrl) throw new Error('Rasm tanlang')
      await api.post('/admin/gallery', {
        url: newImageUrl,
        caption: newCaption.trim() || null,
        sort_order: images.length,
        image_type: newType,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gallery'] })
      setAddingImage(false)
      setNewImageUrl(null)
      setNewCaption('')
      setNewType('interior')
    },
  })

  const removeImage = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/gallery/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['gallery'] }),
  })

  if (!r) return <div>{t('common.loading')}</div>

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/20 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5 text-slate-900 dark:text-white">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Settings className="h-6 w-6" />
            </div>
            {t('settings.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Restoran ma'lumotlari, terminallar va qo'shimcha havolalarni boshqarish
          </p>
        </div>
      </div>

      {/* Segmented Modern Tab Bar (Full-Width Responsive Pill Bar) */}
      <div className="bg-slate-200/80 dark:bg-zinc-900/80 p-1.5 rounded-2xl border border-slate-300/60 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-5 gap-1.5 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={cn(
            'flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all',
            activeTab === 'general'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md font-extrabold'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Settings className="h-4 w-4" />
          <span>Umumiy</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('portals')}
          className={cn(
            'flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all',
            activeTab === 'portals'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md font-extrabold'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Monitor className="h-4 w-4" />
          <span>Terminallar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('gallery')}
          className={cn(
            'flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all',
            activeTab === 'gallery'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md font-extrabold'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Images className="h-4 w-4" />
          <span>Galereya</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('waiters')}
          className={cn(
            'flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all',
            activeTab === 'waiters'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md font-extrabold'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Users className="h-4 w-4" />
          <span>Ofitsiantlar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={cn(
            'flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all',
            activeTab === 'payments'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md font-extrabold'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <CreditCard className="h-4 w-4" />
          <span>To'lovlar</span>
        </button>
      </div>

      {/* ========================================================
          TAB 1: GENERAL SETTINGS
          ======================================================== */}
      {activeTab === 'general' && (
        <Card className="max-w-2xl border-border/40">
          <CardHeader>
            <CardTitle className="text-xl font-bold">{r.name}</CardTitle>
            {r.bot_username && <div className="text-sm text-text-muted">@{r.bot_username}</div>}
          </CardHeader>
          <CardContent>
            <form onSubmit={saveGeneralSettings} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-500/10 border border-red-500/25 rounded-button text-sm text-red-500">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-1.5">
                <Label>{t('settings.name')}</Label>
                <Input value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label>{t('settings.description')}</Label>
                <Textarea value={r.description || ''} onChange={(e) => setR({ ...r, description: e.target.value })} rows={3} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t('settings.phone')}</Label>
                  <Input value={r.phone || ''} onChange={(e) => setR({ ...r, phone: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('settings.default_language')}</Label>
                  <Select value={r.default_language} onValueChange={(v) => setR({ ...r, default_language: v as 'uz' | 'ru' })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="uz">O'zbek</SelectItem>
                      <SelectItem value="ru">Русский</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t('settings.address')}</Label>
                <Input value={r.address || ''} onChange={(e) => setR({ ...r, address: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('settings.logo_url')}</Label>
                <Input value={r.logo_url || ''} onChange={(e) => setR({ ...r, logo_url: e.target.value })} placeholder="https://..." />
              </div>

              {/* Working Hours & Reservation Config */}
              <div className="border-t border-border/20 pt-4 mt-4 space-y-4">
                <h3 className="font-semibold text-sm text-text-secondary">Ish vaqti va Bron sozlamalari</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Ochilish vaqti (HH:MM)</Label>
                    <Input 
                      value={r.working_hours_open || '09:00'} 
                      onChange={(e) => setR({ ...r, working_hours_open: e.target.value })} 
                      placeholder="09:00" 
                      pattern="^\d{2}:\d{2}$"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Yopilish vaqti (HH:MM)</Label>
                    <Input 
                      value={r.working_hours_close || '22:00'} 
                      onChange={(e) => setR({ ...r, working_hours_close: e.target.value })} 
                      placeholder="22:00" 
                      pattern="^\d{2}:\d{2}$"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Bron oldindan (soat)</Label>
                    <Input 
                      type="number" 
                      min="0" 
                      max="72"
                      value={r.reservation_advance_min_hours ?? 2} 
                      onChange={(e) => setR({ ...r, reservation_advance_min_hours: Number(e.target.value) })} 
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Bot Tokens Configurations */}
              <div className="border-t border-border/20 pt-4 mt-4 space-y-4">
                <h3 className="font-semibold text-sm text-text-secondary">Telegram Bot Sozlamalari</h3>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Mijozlar (Bron qilish) boti tokeni</Label>
                    <Input 
                      type="password"
                      value={r.bot_token || ''} 
                      onChange={(e) => setR({ ...r, bot_token: e.target.value })} 
                      placeholder="Telegram BotToken (masalan, 123456:ABC...)"
                    />
                    {r.bot_username && (
                      <div className="text-xs text-emerald-500 font-medium">
                        Bot ulandi: <a href={`https://t.me/${r.bot_username}`} target="_blank" rel="noreferrer" className="underline">@{r.bot_username}</a>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Ofitsiantlar boti tokeni</Label>
                    <Input 
                      type="password"
                      value={r.waiter_bot_token || ''} 
                      onChange={(e) => setR({ ...r, waiter_bot_token: e.target.value })} 
                      placeholder="Waiter BotToken (masalan, 987654:XYZ...)"
                    />
                    {r.waiter_bot_username && (
                      <div className="text-xs text-emerald-500 font-medium">
                        Ofitsiantlar boti ulandi: <a href={`https://t.me/${r.waiter_bot_username}`} target="_blank" rel="noreferrer" className="underline">@{r.waiter_bot_username}</a>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-border/20">
                <Button type="submit" disabled={saving}>{saving ? '...' : t('settings.save')}</Button>
                {saved && <span className="text-sm text-emerald-500 font-medium">✓ {t('settings.saved')}</span>}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ========================================================
          TAB: TERMINALS & STANDALONE PORTALS (KDS / WAITER)
          ======================================================== */}
      {activeTab === 'portals' && (
        <div className="space-y-6 max-w-3xl">
          {/* Intro Card */}
          <Card className="border-border/40 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Monitor className="h-5 w-5 text-emerald-500" />
                Oshxona (KDS) va Ofitsiant Alohida Havolalari
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-text-muted space-y-1">
              <p>
                Ushbu havolalarni oshxona monitori (yoki plansheti) hamda ofitsiantlarning telefonlarida alohida ochib berishingiz mumkin.
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                💡 Alohida havolada ochilganda admin menyulari (kassa, hisobotlar, sozlamalar) ko'rinmaydi va to'liq ekranli (Fullscreen) maxsus rejimda ishlaydi.
              </p>
            </CardContent>
          </Card>

          {/* 1. KDS (Oshxona Ekrani) */}
          <Card className="border-border/40">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                    <ChefHat className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold">Oshxona Ekrani (KDS)</CardTitle>
                    <p className="text-xs text-text-muted">Oshpazlar uchun pishirish navbati va tayyor taomlar nazorati</p>
                  </div>
                </div>

                <Badge variant={showKdsNav ? 'default' : 'outline'}>
                  {showKdsNav ? "Admin Menyu: Faol" : "Admin Menyu: Yashirilgan"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-text-muted">Alohida Oynada Ochish Havolasi (Planshet/Monitor):</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={`${window.location.origin}/standalone/kitchen`}
                    className="font-mono text-xs bg-surface-elevated/40"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyPortalLink(`${window.location.origin}/standalone/kitchen`, 'kds')}
                    className="shrink-0"
                  >
                    {copiedKds ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => window.open(`${window.location.origin}/standalone/kitchen`, '_blank')}
                    className="shrink-0 bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Ochish
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-elevated/30 border border-border/20">
                <div>
                  <div className="text-sm font-semibold">Admin Panel Yon Menyusida Ko'rsatish</div>
                  <div className="text-xs text-text-muted">Agar o'chirsangiz, chapdagi menyudan yo'qoladi va faqat yuqoridagi alohida havola orqali ochiladi.</div>
                </div>
                <button
                  type="button"
                  onClick={toggleKdsNav}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative p-0.5",
                    showKdsNav ? "bg-emerald-500" : "bg-slate-300 dark:bg-zinc-800"
                  )}
                >
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full bg-white transition-transform shadow-md",
                      showKdsNav ? "translate-x-6" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </CardContent>
          </Card>

          {/* 2. Waiter Terminal (Ofitsiant Terminali) */}
          <Card className="border-border/40">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold">Ofitsiant Mobil Terminali</CardTitle>
                    <p className="text-xs text-text-muted">Smartfonlar uchun jonli stollar, chaqiruvlar va tayyor taomlar feedi</p>
                  </div>
                </div>

                <Badge variant={showWaiterNav ? 'default' : 'outline'}>
                  {showWaiterNav ? "Admin Menyu: Faol" : "Admin Menyu: Yashirilgan"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-text-muted">Alohida Oynada Ochish Havolasi (Ofitsiant Telefoni):</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={`${window.location.origin}/standalone/waiter`}
                    className="font-mono text-xs bg-surface-elevated/40"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyPortalLink(`${window.location.origin}/standalone/waiter`, 'waiter')}
                    className="shrink-0"
                  >
                    {copiedWaiter ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => window.open(`${window.location.origin}/standalone/waiter`, '_blank')}
                    className="shrink-0 bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Ochish
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-elevated/30 border border-border/20">
                <div>
                  <div className="text-sm font-semibold">Admin Panel Yon Menyusida Ko'rsatish</div>
                  <div className="text-xs text-text-muted">Agar o'chirsangiz, chapdagi menyudan yo'qoladi va faqat yuqoridagi alohida havola orqali ochiladi.</div>
                </div>
                <button
                  type="button"
                  onClick={toggleWaiterNav}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative p-0.5",
                    showWaiterNav ? "bg-emerald-500" : "bg-slate-300 dark:bg-zinc-800"
                  )}
                >
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full bg-white transition-transform shadow-md",
                      showWaiterNav ? "translate-x-6" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================
          TAB 2: GALLERY
          ======================================================== */}
      {activeTab === 'gallery' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-text-muted">
              Galereyadagi rasmlar: {images.length} ta (Mijozlar menyusi sahifasida ko'rinadi)
            </div>
            <Button onClick={() => setAddingImage(true)} size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Rasm qo‘shish
            </Button>
          </div>

          {images.length === 0 ? (
            <Card className="border border-border/40">
              <CardContent className="py-12 text-center text-text-muted">
                <ImagePlus className="h-12 w-12 mx-auto mb-3 opacity-30 text-accent" />
                <p className="font-medium text-base">Hozircha rasmlar yo‘q</p>
                <p className="text-xs mt-1 text-text-muted max-w-sm mx-auto">Restoraningiz ichki va tashqi ko'rinishi, taomlar va jamoangiz rasmlarini yuklang.</p>
                <Button
                  className="mt-4"
                  size="sm"
                  onClick={() => setAddingImage(true)}
                >
                  Birinchi rasmni qo‘shing
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((img) => (
                <Card key={img.id} className="overflow-hidden border border-border/40 hover:shadow-md transition-shadow relative group">
                  <div className="aspect-square bg-surface-elevated relative">
                    <img
                      src={img.url}
                      alt={img.caption ?? ''}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 text-[10px] px-2 py-0.5 rounded-full bg-black/60 text-white font-medium">
                      {TYPE_LABELS[img.image_type] ?? img.image_type}
                    </span>
                  </div>
                  <CardContent className="p-3 space-y-2">
                    {img.caption && (
                      <p className="text-sm font-medium line-clamp-1 text-text">{img.caption}</p>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-red-500 hover:text-red-600 hover:bg-red-50/10 h-8"
                      onClick={() => {
                        if (confirm('Rasmni o‘chirish?')) removeImage.mutate(img.id)
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      O‘chirish
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Add Image Dialog */}
          <Dialog open={addingImage} onOpenChange={setAddingImage}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Yangi rasm qo‘shish</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <ImageUpload
                  value={newImageUrl}
                  onChange={setNewImageUrl}
                  label="Rasm"
                  aspect="square"
                />
                <div className="space-y-1.5">
                  <Label>Izoh (ixtiyoriy)</Label>
                  <Input
                    value={newCaption}
                    onChange={(e) => setNewCaption(e.target.value)}
                    placeholder="Masalan: Bosh zal"
                    maxLength={200}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Turi</Label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-surface-elevated px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                  >
                    <option value="interior">Ichkari ko‘rinish</option>
                    <option value="exterior">Tashqi ko‘rinish</option>
                    <option value="food">Taom</option>
                    <option value="team">Jamoa</option>
                    <option value="other">Boshqa</option>
                  </select>
                </div>
              </div>
              <DialogFooter className="pt-2">
                <Button variant="outline" onClick={() => setAddingImage(false)}>
                  Bekor qilish
                </Button>
                <Button onClick={() => addImage.mutate()} disabled={!newImageUrl || addImage.isPending}>
                  {addImage.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* ========================================================
          TAB 3: WAITERS
          ======================================================== */}
      {activeTab === 'waiters' && (
        <div className="space-y-6">
          <Card className="border border-border/40">
            <CardHeader>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <Users className="h-5 w-5 text-accent" />
                Ofitsiantlarni ulash
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <p className="text-sm text-text-secondary leading-relaxed">
                    Yangi ofitsiantlarni botga ulanishlari uchun ularga bot havolasini yuboring va quyidagi <b>Oshxona ulanish kodi</b>ni kiriting.
                  </p>
                  
                  {waiterBotLink ? (
                    <div className="space-y-2">
                      <Label className="text-xs text-text-muted">Ofitsiantlar Telegram Boti</Label>
                      <div className="flex gap-2">
                        <Input value={waiterBotLink} readOnly className="font-mono text-xs select-all" />
                        <Button 
                          onClick={() => {
                            navigator.clipboard.writeText(waiterBotLink)
                            alert("Havola nusxalandi!")
                          }}
                          variant="secondary"
                          size="sm"
                        >
                          Nusxalash
                        </Button>
                      </div>
                      <a 
                        href={waiterBotLink} 
                        target="_blank" 
                        rel="noreferrer"
                        className="inline-block text-xs font-semibold text-accent hover:underline"
                      >
                        Botni Telegram'da ochish ↗
                      </a>
                    </div>
                  ) : (
                    <div className="text-sm text-text-muted">Ofitsiant bot tokenini sozlang (WAITER_BOT_TOKEN va WAITER_BOT_USERNAME)</div>
                  )}

                  {waiterConfig?.join_code && (
                    <div className="space-y-2 pt-3 border-t border-border/10">
                      <Label className="text-xs text-text-muted">Oshxona ulanish kodi</Label>
                      <div className="flex gap-2 items-center">
                        <span className="font-mono text-2xl font-extrabold tracking-wider bg-accent/10 text-accent px-4 py-1.5 rounded-lg border border-accent/20">
                          {waiterConfig.join_code}
                        </span>
                        <Button
                          onClick={() => {
                            navigator.clipboard.writeText(waiterConfig.join_code || '')
                            alert("Kod nusxalandi!")
                          }}
                          variant="outline"
                          size="sm"
                        >
                          Nusxalash
                        </Button>
                        <Button
                          onClick={() => {
                            if (confirm("Ulanish kodini yangilamoqchimisiz? Eski kod o'z kuchini yo'qotadi.")) {
                              regenerateJoinCode.mutate()
                            }
                          }}
                          variant="ghost"
                          size="sm"
                          className="text-text-secondary hover:text-accent font-semibold"
                          disabled={regenerateJoinCode.isPending}
                        >
                          {regenerateJoinCode.isPending ? '...' : 'Yangilash'}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center p-4 border border-dashed rounded-xl bg-surface-elevated/20">
                  {waiterQrUrl ? (
                    <div className="text-center space-y-2">
                      <img src={waiterQrUrl} alt="QR Code" className="w-44 h-44 rounded-lg border bg-white shadow-sm" />
                      <p className="text-xs text-text-muted">Telefon kamerasi orqali skanerlang</p>
                    </div>
                  ) : (
                    <div className="w-44 h-44 rounded-lg bg-surface-elevated animate-pulse flex items-center justify-center text-xs text-text-muted">
                      QR kod...
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-text">Ulangan ofitsiantlar ({waiters.length})</h2>
            
            {waiters.length === 0 ? (
              <Card className="border border-border/40">
                <CardContent className="py-12 text-center text-text-muted">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-30 text-accent" />
                  <p className="font-medium text-base">Hozircha ofitsiantlar ulanmagan</p>
                  <p className="text-xs mt-1 text-text-muted">Ofitsiantlar botni faollashtirgach ro'yxatda paydo bo'ladi.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {waiters.map((waiter) => (
                  <Card key={waiter.id} className="border border-border/40 hover:shadow-sm transition-shadow">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="font-bold text-sm text-text">{waiter.full_name}</p>
                        {waiter.phone && (
                          <p className="text-xs text-emerald-500 font-medium">📞 {waiter.phone}</p>
                        )}
                        {waiter.username && (
                          <p className="text-xs text-text-muted">@{waiter.username}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`w-2 h-2 rounded-full ${waiter.is_active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                          <span className="text-[10px] font-medium text-text-secondary uppercase">
                            {waiter.is_active ? 'Faol' : 'Nofaol'}
                          </span>
                          <span className="text-[10px] text-text-muted">• {waiter.language.toUpperCase()}</span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-600 hover:bg-red-50/10 shrink-0"
                        onClick={() => {
                          if (confirm('Ushbu ofitsiantni oʻchirish (tizimdan uzish) ni tasdiqlaysizmi?')) {
                            removeWaiter.mutate(waiter.id)
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 5: PAYMENT GATEWAYS (PAYME, CLICK, UZUM PAY)
          ======================================================== */}
      {activeTab === 'payments' && (
        <form onSubmit={savePaymentSettings} className="space-y-6">
          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* Payme Merchant Settings */}
          <Card className="border-border/40 overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-[#00CCCC]/10 to-transparent border-b border-border/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#00CCCC] text-white flex items-center justify-center font-black text-lg shadow-sm">
                    P
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      Payme
                      {payments.payme.is_active ? (
                        <Badge className="bg-[#00CCCC] text-white text-[10px]">FAOL</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">O'CHIRILGAN</Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-text-muted mt-0.5">
                      Payme ilovasi va kartalar orqali onlayn to'lov (JSON-RPC 2.0)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-text-secondary cursor-pointer">
                    {payments.payme.is_active ? 'Yoqilgan' : 'O\'chirilgan'}
                  </label>
                  <input
                    type="checkbox"
                    checked={payments.payme.is_active}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        payme: { ...prev.payme, is_active: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 rounded accent-[#00CCCC] cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elevated/30 border border-border/30">
                <div>
                  <p className="text-sm font-semibold text-text">Test (Sandbox) rejimi</p>
                  <p className="text-xs text-text-muted">Test.paycom.uz orqali to'lovlarni tekshirish</p>
                </div>
                <input
                  type="checkbox"
                  checked={payments.payme.is_test}
                  onChange={(e) =>
                    setPayments((prev) => ({
                      ...prev,
                      payme: { ...prev.payme, is_test: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 rounded accent-[#00CCCC] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Payme Merchant ID</Label>
                  <Input
                    type="text"
                    placeholder="Masalan: 65123abc456..."
                    value={payments.payme.merchant_id}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        payme: { ...prev.payme, merchant_id: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Payme Secret Key (Parol / Kalit)</Label>
                  <Input
                    type="password"
                    placeholder="••••••••••••••••"
                    value={payments.payme.secret_key}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        payme: { ...prev.payme, secret_key: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-border/30 text-xs space-y-1">
                <p className="font-semibold text-text-secondary">Payme Merchant kabinetingiz uchun Webhook URL (Endpoint):</p>
                <code className="text-[#00CCCC] font-mono select-all break-all">
                  https://api.zaad.uz/api/payments/payme
                </code>
              </div>
            </CardContent>
          </Card>

          {/* Click Merchant Settings */}
          <Card className="border-border/40 overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-[#008AE6]/10 to-transparent border-b border-border/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#008AE6] text-white flex items-center justify-center font-black text-lg shadow-sm">
                    C
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      Click
                      {payments.click.is_active ? (
                        <Badge className="bg-[#008AE6] text-white text-[10px]">FAOL</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">O'CHIRILGAN</Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-text-muted mt-0.5">
                      Click Evolution va Click UP orqali to'lov (Click Shop API)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-text-secondary cursor-pointer">
                    {payments.click.is_active ? 'Yoqilgan' : 'O\'chirilgan'}
                  </label>
                  <input
                    type="checkbox"
                    checked={payments.click.is_active}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        click: { ...prev.click, is_active: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 rounded accent-[#008AE6] cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elevated/30 border border-border/30">
                <div>
                  <p className="text-sm font-semibold text-text">Test (Sandbox) rejimi</p>
                  <p className="text-xs text-text-muted">Test tranzaksiyalarini o'tkazish</p>
                </div>
                <input
                  type="checkbox"
                  checked={payments.click.is_test}
                  onChange={(e) =>
                    setPayments((prev) => ({
                      ...prev,
                      click: { ...prev.click, is_test: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 rounded accent-[#008AE6] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>Click Service ID</Label>
                  <Input
                    type="text"
                    placeholder="Masalan: 12345"
                    value={payments.click.service_id}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        click: { ...prev.click, service_id: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Click Merchant ID</Label>
                  <Input
                    type="text"
                    placeholder="Masalan: 10203"
                    value={payments.click.merchant_id}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        click: { ...prev.click, merchant_id: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Click Secret Key</Label>
                  <Input
                    type="password"
                    placeholder="••••••••••••••••"
                    value={payments.click.secret_key}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        click: { ...prev.click, secret_key: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-border/30 text-xs space-y-1.5">
                <p className="font-semibold text-text-secondary">Click Merchant kabinetingiz uchun Webhook URL manzillari:</p>
                <div>
                  <span className="text-text-muted">Prepare URL: </span>
                  <code className="text-[#008AE6] font-mono select-all break-all">
                    https://api.zaad.uz/api/payments/click/prepare
                  </code>
                </div>
                <div>
                  <span className="text-text-muted">Complete URL: </span>
                  <code className="text-[#008AE6] font-mono select-all break-all">
                    https://api.zaad.uz/api/payments/click/complete
                  </code>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Uzum Pay Merchant Settings */}
          <Card className="border-border/40 overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-[#7000FF]/10 to-transparent border-b border-border/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#7000FF] text-white flex items-center justify-center font-black text-lg shadow-sm">
                    U
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      Uzum Pay
                      {payments.uzum.is_active ? (
                        <Badge className="bg-[#7000FF] text-white text-[10px]">FAOL</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">O'CHIRILGAN</Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-text-muted mt-0.5">
                      Uzum Bank va Uzum Nasiya orqali to'lov integratsiyasi
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-text-secondary cursor-pointer">
                    {payments.uzum.is_active ? 'Yoqilgan' : 'O\'chirilgan'}
                  </label>
                  <input
                    type="checkbox"
                    checked={payments.uzum.is_active}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        uzum: { ...prev.uzum, is_active: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 rounded accent-[#7000FF] cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elevated/30 border border-border/30">
                <div>
                  <p className="text-sm font-semibold text-text">Test (Sandbox) rejimi</p>
                  <p className="text-xs text-text-muted">Test to'lovlarini tekshirish</p>
                </div>
                <input
                  type="checkbox"
                  checked={payments.uzum.is_test}
                  onChange={(e) =>
                    setPayments((prev) => ({
                      ...prev,
                      uzum: { ...prev.uzum, is_test: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 rounded accent-[#7000FF] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Uzum Terminal ID / Service ID</Label>
                  <Input
                    type="text"
                    placeholder="Masalan: uzum_term_123"
                    value={payments.uzum.terminal_id}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        uzum: { ...prev.uzum, terminal_id: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Uzum API Key / Secret</Label>
                  <Input
                    type="password"
                    placeholder="••••••••••••••••"
                    value={payments.uzum.api_key}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        uzum: { ...prev.uzum, api_key: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-border/30 text-xs space-y-1">
                <p className="font-semibold text-text-secondary">Uzum Pay Webhook Callback URL:</p>
                <code className="text-[#7000FF] font-mono select-all break-all">
                  https://api.zaad.uz/api/payments/uzum/callback
                </code>
              </div>
            </CardContent>
          </Card>

          {/* Offline Payment Methods (Cash & Terminal) */}
          <Card className="border-border/40">
            <CardHeader>
              <CardTitle className="text-base">An'anaviy To'lov Turlari</CardTitle>
              <p className="text-xs text-text-muted">Mijozlar buyurtma berishda naqd pul yoki terminal tanlash imkoniyati</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elevated/30 border border-border/30">
                <div className="flex items-center gap-3">
                  <span className="text-xl">💵</span>
                  <div>
                    <p className="text-sm font-semibold text-text">Naqd pul orqali to'lov</p>
                    <p className="text-xs text-text-muted">Ofitsiant buyurtmani qabul qilib naqd hisob-kitob qiladi</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={payments.cash.is_active}
                  onChange={(e) =>
                    setPayments((prev) => ({
                      ...prev,
                      cash: { is_active: e.target.checked },
                    }))
                  }
                  className="w-5 h-5 rounded accent-emerald-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elevated/30 border border-border/30">
                <div className="flex items-center gap-3">
                  <span className="text-xl">💳</span>
                  <div>
                    <p className="text-sm font-semibold text-text">Karta / Terminal orqali to'lov</p>
                    <p className="text-xs text-text-muted">Ofitsiant stolga terminal olib keladi (Humo / Uzcard)</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={payments.card_terminal.is_active}
                  onChange={(e) =>
                    setPayments((prev) => ({
                      ...prev,
                      card_terminal: { is_active: e.target.checked },
                    }))
                  }
                  className="w-5 h-5 rounded accent-amber-500 cursor-pointer"
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-2.5 rounded-xl shadow-md"
            >
              {saving ? 'Saqlanmoqda...' : saved ? 'Saqlandi! ✓' : 'To\'lov Sozlamalarini Saqlash'}
            </Button>
            {saved && <span className="text-sm text-emerald-500 font-semibold animate-fade-in">✓ Muvaffaqiyatli saqlandi!</span>}
          </div>
        </form>
      )}
    </div>
  )
}
