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
  Store,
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
  const [rightPanelTab, setRightPanelTab] = useState<'portals' | 'gallery' | 'waiters'>('portals')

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

  // Restaurant details query & state
  const [r, setR] = useState<Restaurant | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const {
    data: restaurantData,
    isLoading: isRestaurantLoading,
    error: restaurantError,
    refetch: refetchRestaurant,
  } = useQuery<Restaurant>({
    queryKey: ['admin-restaurant'],
    queryFn: async () => {
      const res = await api.get<Restaurant>('/admin/restaurant')
      return res.data
    },
    retry: 2,
  })

  useEffect(() => {
    if (restaurantData) {
      setR(restaurantData)
    }
  }, [restaurantData])

  // Gallery states
  const [addingImage, setAddingImage] = useState(false)
  const [newImageUrl, setNewImageUrl] = useState<string | null>(null)
  const [newCaption, setNewCaption] = useState('')
  const [newType, setNewType] = useState('interior')

  // Waiters tab states
  const [waiterQrUrl, setWaiterQrUrl] = useState('')

  // Waiters queries/mutations
  const { data: waiters = [] } = useQuery<Waiter[]>({
    queryKey: ['waiters'],
    queryFn: async () => (await api.get<Waiter[]>('/admin/waiters')).data,
    enabled: activeTab === 'waiters' || activeTab === 'general',
  })

  const { data: waiterConfig } = useQuery<WaiterConfig>({
    queryKey: ['waiter-config'],
    queryFn: async () => (await api.get<WaiterConfig>('/admin/waiters/config')).data,
    enabled: activeTab === 'waiters' || activeTab === 'general',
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
        color: { dark: '#1C1917', light: '#FDFCF8' },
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
        owner_telegram_id: r.owner_telegram_id ? Number(r.owner_telegram_id) : null,
        card_number: r.card_number || null,
        card_holder: r.card_holder || null,
        waiter_bot_token: r.waiter_bot_token || '',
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
    enabled: activeTab === 'gallery' || activeTab === 'general',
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

  if (!r) {
    if (restaurantError) {
      return (
        <div className="p-8 max-w-xl mx-auto my-12 bg-white/90 dark:bg-[#24211E]/90 border border-stone-200 dark:border-stone-800 rounded-3xl text-center space-y-4 shadow-soft">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto text-xl font-bold">
            ⚠️
          </div>
          <div>
            <h3 className="font-extrabold text-base text-[#292524] dark:text-white">
              Sozlamalarni yuklab bo'lmadi
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Tarmoq yoki server bilan aloqa xatoligi yuz berdi. Qayta urinib ko'ring.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => refetchRestaurant()}
            className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:text-[#292524] font-bold rounded-xl"
          >
            Qayta yuklash 🔄
          </Button>
        </div>
      )
    }
    return (
      <div className="p-12 text-center space-y-3 font-outfit">
        <div className="w-8 h-8 rounded-full border-2 border-[#FFB7B2] border-t-transparent animate-spin mx-auto" />
        <div className="text-sm font-semibold text-stone-500 dark:text-stone-400">
          Sozlamalar yuklanmoqda...
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 w-full font-outfit">
      {/* Title Header Banner */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Settings className="w-3.5 h-3.5" />
            <span>Restoran Konfiguratsiyasi</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            {t('settings.title')}
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Restoran ma'lumotlari, terminallar va qo'shimcha havolalarni boshqarish
          </p>
        </div>
      </div>

      {/* Segmented Modern Tab Bar - Compact & Elegant (No wide stretched gaps) */}
      <div className="inline-flex flex-wrap items-center gap-1.5 bg-stone-100 dark:bg-stone-900 p-1.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-soft-sm">
        <button
          type="button"
          onClick={() => {
            setActiveTab('general')
          }}
          className={cn(
            'inline-flex items-center gap-2 py-2 px-4 text-xs sm:text-sm rounded-xl transition-all font-outfit shrink-0',
            activeTab === 'general'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white font-medium'
          )}
        >
          <Settings className="h-4 w-4" />
          <span>Umumiy</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('general')
            setRightPanelTab('portals')
          }}
          className={cn(
            'inline-flex items-center gap-2 py-2 px-4 text-xs sm:text-sm rounded-xl transition-all font-outfit shrink-0',
            activeTab === 'general' && rightPanelTab === 'portals'
              ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] font-bold shadow-soft-sm'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white font-medium'
          )}
        >
          <Monitor className="h-4 w-4" />
          <span>Terminallar</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('general')
            setRightPanelTab('gallery')
          }}
          className={cn(
            'inline-flex items-center gap-2 py-2 px-4 text-xs sm:text-sm rounded-xl transition-all font-outfit shrink-0',
            activeTab === 'general' && rightPanelTab === 'gallery'
              ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] font-bold shadow-soft-sm'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white font-medium'
          )}
        >
          <Images className="h-4 w-4" />
          <span>Galereya</span>
          {images.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-stone-200 dark:bg-stone-800 text-[#292524] dark:text-[#FFB7B2]">
              {images.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('general')
            setRightPanelTab('waiters')
          }}
          className={cn(
            'inline-flex items-center gap-2 py-2 px-4 text-xs sm:text-sm rounded-xl transition-all font-outfit shrink-0',
            activeTab === 'general' && rightPanelTab === 'waiters'
              ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] font-bold shadow-soft-sm'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white font-medium'
          )}
        >
          <Users className="h-4 w-4" />
          <span>Ofitsiantlar</span>
          {waiters.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-stone-200 dark:bg-stone-800 text-[#292524] dark:text-[#FFB7B2]">
              {waiters.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={cn(
            'inline-flex items-center gap-2 py-2 px-4 text-xs sm:text-sm rounded-xl transition-all font-outfit shrink-0',
            activeTab === 'payments'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white font-medium'
          )}
        >
          <CreditCard className="h-4 w-4" />
          <span>To'lovlar</span>
        </button>
      </div>

      {/* ========================================================
          TAB 1: GENERAL SETTINGS (Responsive Balanced Layout)
          ======================================================== */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Settings Form (Left: 7 cols on desktop) */}
          <div className="lg:col-span-7">
            <Card className="rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-bold text-[#292524] dark:text-[#FDFCF8]">{r.name}</CardTitle>
                {r.bot_username && <div className="text-sm text-[#78716C] dark:text-[#A8A29E]">@{r.bot_username}</div>}
              </CardHeader>
              <CardContent>
                <form onSubmit={saveGeneralSettings} className="space-y-5">
                  {errorMsg && (
                    <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 rounded-2xl text-xs font-medium text-rose-700 dark:text-rose-300">
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('settings.name')}</Label>
                      <Input value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} required className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2]" />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('settings.description')}</Label>
                      <Textarea value={r.description || ''} onChange={(e) => setR({ ...r, description: e.target.value })} rows={2} className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2]" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('settings.phone')}</Label>
                      <Input value={r.phone || ''} onChange={(e) => setR({ ...r, phone: e.target.value })} className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2]" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('settings.default_language')}</Label>
                      <Select value={r.default_language} onValueChange={(v) => setR({ ...r, default_language: v as 'uz' | 'ru' })}>
                        <SelectTrigger className="rounded-2xl border-stone-200 dark:border-stone-800"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-2xl border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917]">
                          <SelectItem value="uz">O'zbek</SelectItem>
                          <SelectItem value="ru">Русский</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('settings.address')}</Label>
                      <Input value={r.address || ''} onChange={(e) => setR({ ...r, address: e.target.value })} className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2]" />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('settings.logo_url')}</Label>
                      <Input value={r.logo_url || ''} onChange={(e) => setR({ ...r, logo_url: e.target.value })} placeholder="https://..." className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2]" />
                    </div>
                  </div>

                  {/* Working Hours & Reservation Config */}
                  <div className="border-t border-stone-100 dark:border-stone-800 pt-4 mt-4 space-y-4">
                    <h3 className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8]">Ish vaqti va Bron sozlamalari</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Ochilish vaqti (HH:MM)</Label>
                        <Input 
                          value={r.working_hours_open || '09:00'} 
                          onChange={(e) => setR({ ...r, working_hours_open: e.target.value })} 
                          placeholder="09:00" 
                          pattern="^\d{2}:\d{2}$"
                          required
                          className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Yopilish vaqti (HH:MM)</Label>
                        <Input 
                          value={r.working_hours_close || '22:00'} 
                          onChange={(e) => setR({ ...r, working_hours_close: e.target.value })} 
                          placeholder="22:00" 
                          pattern="^\d{2}:\d{2}$"
                          required
                          className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Bron oldindan (soat)</Label>
                        <Input 
                          type="number" 
                          min="0" 
                          max="72"
                          value={r.reservation_advance_min_hours ?? 2} 
                          onChange={(e) => setR({ ...r, reservation_advance_min_hours: Number(e.target.value) })} 
                          required
                          className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bot Tokens Configurations */}
                  <div className="border-t border-stone-100 dark:border-stone-800 pt-4 mt-4 space-y-4">
                    <h3 className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8]">Telegram Bot Sozlamalari</h3>
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Mijozlar (Bron qilish) boti tokeni</Label>
                        <Input 
                          type="password"
                          value={r.bot_token || ''} 
                          onChange={(e) => setR({ ...r, bot_token: e.target.value })} 
                          placeholder="Telegram BotToken (masalan, 123456:ABC...)"
                          className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2] font-mono text-xs"
                        />
                        {r.bot_username && (
                          <div className="text-xs text-[#292524] dark:text-[#FFB7B2] font-semibold">
                            Bot ulandi: <a href={`https://t.me/${r.bot_username}`} target="_blank" rel="noreferrer" className="underline">@{r.bot_username}</a>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                          Oshxona egasining Telegram ID raqami (Hisobotlar uchun)
                        </Label>
                        <Input 
                          type="number"
                          value={r.owner_telegram_id || ''} 
                          onChange={(e) => setR({ ...r, owner_telegram_id: e.target.value ? Number(e.target.value) : undefined })} 
                          placeholder="Masalan: 123456789 (Telegram @userinfobot orqali olish mumkin)"
                          className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2] text-xs"
                        />
                        <p className="text-[11px] text-stone-500">
                          Ushbu ID raqamga bot har kuni <b>kunlik hisobot</b>, yakshanbada <b>haftalik</b>, oy oxirida <b>oylik</b> va yil yakunida <b>yillik hisobotlarni</b> yuboradi.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Ofitsiantlar boti tokeni</Label>
                        <Input 
                          type="password"
                          value={r.waiter_bot_token || ''} 
                          onChange={(e) => setR({ ...r, waiter_bot_token: e.target.value })} 
                          placeholder="Waiter BotToken (masalan, 987654:XYZ...)"
                          className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2] font-mono text-xs"
                        />
                        {r.waiter_bot_username && (
                          <div className="text-xs text-[#292524] dark:text-[#FFB7B2] font-semibold">
                            Ofitsiantlar boti ulandi: <a href={`https://t.me/${r.waiter_bot_username}`} target="_blank" rel="noreferrer" className="underline">@{r.waiter_bot_username}</a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Deposit Card Details */}
                  <div className="border-t border-stone-100 dark:border-stone-800 pt-4 mt-4 space-y-4">
                    <h3 className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8]">Bron Depoziti Karta Ma'lumotlari</h3>
                    <p className="text-[11px] text-stone-500">
                      Mijoz WebApp orqali bron qilayotganda depozit to'lash uchun karta raqami (masalan 8600 •••• •••• 1234) va ism-familiyangizning bosh harflari (A. B.) xavfsiz ko'rsatiladi.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Karta raqami (Uzcard / Humo)</Label>
                        <Input 
                          value={r.card_number || ''} 
                          onChange={(e) => setR({ ...r, card_number: e.target.value })} 
                          placeholder="8600 0000 0000 0000"
                          className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2] text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Karta egasining ism-sharifi</Label>
                        <Input 
                          value={r.card_holder || ''} 
                          onChange={(e) => setR({ ...r, card_holder: e.target.value })} 
                          placeholder="Azizbek Aliyev"
                          className="rounded-2xl border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2] text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-4 border-t border-stone-100 dark:border-stone-800">
                    <Button type="submit" disabled={saving} className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft">
                      {saving ? '...' : t('settings.save')}
                    </Button>
                    {saved && <span className="text-sm text-stone-700 dark:text-stone-300 font-semibold">✓ {t('settings.saved')}</span>}
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Operations Panel (Right: 5 cols on desktop - Terminallar / Galereya / Ofitsiantlar) */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
            <Card className="rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm overflow-hidden">
              {/* Header with Segmented Switcher */}
              <div className="p-3 border-b border-stone-100 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
                <div className="p-1 bg-stone-100 dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 flex items-center gap-1 w-full">
                  <button
                    type="button"
                    onClick={() => setRightPanelTab('portals')}
                    className={cn(
                      "flex-1 py-1.5 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5",
                      rightPanelTab === 'portals'
                        ? "bg-white dark:bg-[#292524] text-[#292524] dark:text-[#FFB7B2] shadow-soft-sm border border-stone-200/60 dark:border-[#FFB7B2]/30"
                        : "text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white"
                    )}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Terminallar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelTab('gallery')}
                    className={cn(
                      "flex-1 py-1.5 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5",
                      rightPanelTab === 'gallery'
                        ? "bg-white dark:bg-[#292524] text-[#292524] dark:text-[#FFB7B2] shadow-soft-sm border border-stone-200/60 dark:border-[#FFB7B2]/30"
                        : "text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white"
                    )}
                  >
                    <Images className="w-3.5 h-3.5" />
                    <span>Galereya</span>
                    {images.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-stone-200 dark:bg-stone-800 text-[#292524] dark:text-[#FFB7B2]">
                        {images.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelTab('waiters')}
                    className={cn(
                      "flex-1 py-1.5 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5",
                      rightPanelTab === 'waiters'
                        ? "bg-white dark:bg-[#292524] text-[#292524] dark:text-[#FFB7B2] shadow-soft-sm border border-stone-200/60 dark:border-[#FFB7B2]/30"
                        : "text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white"
                    )}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Ofitsiantlar</span>
                    {waiters.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-stone-200 dark:bg-stone-800 text-[#292524] dark:text-[#FFB7B2]">
                        {waiters.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <CardContent className="p-4 space-y-4">
                {/* 1. TERMINALLAR (PORTALS) */}
                {rightPanelTab === 'portals' && (
                  <div className="space-y-3.5">
                    {/* KDS (Oshxona Ekrani) */}
                    <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#FFE4E1] text-[#292524] flex items-center justify-center font-bold">
                            <ChefHat className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">Oshxona Ekrani (KDS)</h4>
                            <p className="text-[10px] text-[#78716C] dark:text-[#A8A29E]">Oshpazlar uchun buyurtmalar navbati</p>
                          </div>
                        </div>
                        <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-semibold border", showKdsNav ? 'bg-[#E8EFE8] text-emerald-800 border-emerald-200' : 'bg-stone-100 text-stone-600 border-stone-200')}>
                          {showKdsNav ? "Menyuda Faol" : "Yashirilgan"}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[10px] font-semibold text-[#78716C] dark:text-[#A8A29E]">Alohida havola (Planshet / Monitor):</Label>
                        <div className="flex items-center gap-1.5">
                          <Input
                            readOnly
                            value={`${window.location.origin}/standalone/kitchen`}
                            className="font-mono text-[11px] h-8 bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 rounded-xl"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            type="button"
                            onClick={() => copyPortalLink(`${window.location.origin}/standalone/kitchen`, 'kds')}
                            className="h-8 px-2.5 rounded-xl border-stone-200 dark:border-stone-700 shrink-0"
                          >
                            {copiedKds ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </Button>
                          <Button
                            size="sm"
                            type="button"
                            onClick={() => window.open(`${window.location.origin}/standalone/kitchen`, '_blank')}
                            className="h-8 px-2.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-xl shadow-soft shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5 mr-1" /> Ochish
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-stone-200/60 dark:border-stone-800">
                        <span className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">Admin menyuda ko'rsatish:</span>
                        <button
                          type="button"
                          onClick={toggleKdsNav}
                          className={cn(
                            "w-9 h-5 rounded-full transition-colors relative p-0.5",
                            showKdsNav ? "bg-[#292524] dark:bg-[#FFB7B2]" : "bg-stone-300 dark:bg-stone-700"
                          )}
                        >
                          <div
                            className={cn(
                              "w-4 h-4 rounded-full bg-white dark:bg-[#1C1917] transition-transform shadow-md",
                              showKdsNav ? "translate-x-4" : "translate-x-0"
                            )}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Waiter Terminal */}
                    <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#EFEDF4] text-[#292524] flex items-center justify-center font-bold">
                            <Smartphone className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">Ofitsiant Mobil Terminali</h4>
                            <p className="text-[10px] text-[#78716C] dark:text-[#A8A29E]">Smartfonlar uchun jonli stollar va feed</p>
                          </div>
                        </div>
                        <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-semibold border", showWaiterNav ? 'bg-[#E8EFE8] text-emerald-800 border-emerald-200' : 'bg-stone-100 text-stone-600 border-stone-200')}>
                          {showWaiterNav ? "Menyuda Faol" : "Yashirilgan"}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[10px] font-semibold text-[#78716C] dark:text-[#A8A29E]">Alohida havola (Ofitsiant Telefoni):</Label>
                        <div className="flex items-center gap-1.5">
                          <Input
                            readOnly
                            value={`${window.location.origin}/standalone/waiter`}
                            className="font-mono text-[11px] h-8 bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 rounded-xl"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            type="button"
                            onClick={() => copyPortalLink(`${window.location.origin}/standalone/waiter`, 'waiter')}
                            className="h-8 px-2.5 rounded-xl border-stone-200 dark:border-stone-700 shrink-0"
                          >
                            {copiedWaiter ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </Button>
                          <Button
                            size="sm"
                            type="button"
                            onClick={() => window.open(`${window.location.origin}/standalone/waiter`, '_blank')}
                            className="h-8 px-2.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-xl shadow-soft shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5 mr-1" /> Ochish
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-stone-200/60 dark:border-stone-800">
                        <span className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">Admin menyuda ko'rsatish:</span>
                        <button
                          type="button"
                          onClick={toggleWaiterNav}
                          className={cn(
                            "w-9 h-5 rounded-full transition-colors relative p-0.5",
                            showWaiterNav ? "bg-[#292524] dark:bg-[#FFB7B2]" : "bg-stone-300 dark:bg-stone-700"
                          )}
                        >
                          <div
                            className={cn(
                              "w-4 h-4 rounded-full bg-white dark:bg-[#1C1917] transition-transform shadow-md",
                              showWaiterNav ? "translate-x-4" : "translate-x-0"
                            )}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Smart QR Menu Quick Copy */}
                    <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1.5">
                      <Label className="text-[10px] font-bold text-[#78716C] dark:text-[#A8A29E] uppercase tracking-wider">
                        Smart QR Menyu Havolasi
                      </Label>
                      <div className="flex items-center gap-1.5">
                        <Input
                          readOnly
                          value={`${window.location.origin.replace('admin.', 'menu.')}/r/${r.id}`}
                          className="text-[11px] font-mono h-8 bg-stone-50 dark:bg-stone-900 rounded-xl"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin.replace('admin.', 'menu.')}/r/${r.id}`)
                            alert('Havola nusxalandi!')
                          }}
                          className="h-8 px-2.5 rounded-xl border-stone-200 dark:border-stone-700 shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. GALEREYA (GALLERY) */}
                {rightPanelTab === 'gallery' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                        Yuklangan rasmlar: {images.length} ta
                      </span>
                      <Button
                        size="sm"
                        type="button"
                        onClick={() => setAddingImage(true)}
                        className="h-8 px-3 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-xl shadow-soft"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" /> Rasm qo‘shish
                      </Button>
                    </div>

                    {images.length === 0 ? (
                      <div className="p-6 text-center rounded-2xl bg-stone-50 dark:bg-stone-900 border border-dashed border-stone-200 dark:border-stone-800 space-y-2">
                        <ImagePlus className="w-8 h-8 mx-auto text-[#FFB7B2]" />
                        <p className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">Hozircha rasmlar yo‘q</p>
                        <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">Restoraningiz interyeri yoki taomlari rasmini yuklang</p>
                        <Button
                          size="sm"
                          type="button"
                          onClick={() => setAddingImage(true)}
                          className="mt-1 text-xs bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] rounded-xl"
                        >
                          Birinchi rasmni qo'shish
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                        {images.map((img) => (
                          <div key={img.id} className="group relative rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 aspect-square">
                            <img src={img.url} alt={img.caption || ''} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-1.5">
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/60 text-white self-start">
                                {TYPE_LABELS[img.image_type] ?? img.image_type}
                              </span>
                              <Button
                                size="icon"
                                variant="destructive"
                                type="button"
                                className="h-6 w-6 self-end rounded-lg"
                                onClick={() => {
                                  if (confirm("Rasmni o‘chirishni tasdiqlaysizmi?")) removeImage.mutate(img.id)
                                }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. OFITSIANTLAR (WAITERS) */}
                {rightPanelTab === 'waiters' && (
                  <div className="space-y-3.5">
                    {/* Bot link and Join Code */}
                    <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#292524] dark:text-[#FFB7B2]" />
                          Ofitsiant Telegram Boti
                        </span>
                        {waiterBotLink && (
                          <a href={waiterBotLink} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-[#292524] dark:text-[#FFB7B2] underline">
                            Botni ochish ↗
                          </a>
                        )}
                      </div>

                      {waiterConfig?.join_code && (
                        <div className="flex items-center justify-between bg-white dark:bg-stone-950 p-2.5 rounded-xl border border-stone-200 dark:border-stone-800">
                          <div>
                            <span className="text-[10px] text-[#78716C] dark:text-[#A8A29E] block">Oshxona ulanish kodi:</span>
                            <span className="font-mono text-base font-bold text-[#292524] dark:text-[#FFB7B2]">{waiterConfig.join_code}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(waiterConfig.join_code || '')
                                alert("Kod nusxalandi!")
                              }}
                              className="h-7 px-2 text-xs rounded-lg"
                            >
                              Nusxalash
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              type="button"
                              onClick={() => {
                                if (confirm("Ulanish kodini yangilamoqchimisiz? Eski kod bekor bo'ladi.")) regenerateJoinCode.mutate()
                              }}
                              disabled={regenerateJoinCode.isPending}
                              className="h-7 px-2 text-xs"
                            >
                              {regenerateJoinCode.isPending ? '...' : 'Yangilash'}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Connected Waiters list */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">
                        <span>Ulangan ofitsiantlar ({waiters.length})</span>
                      </div>
                      {waiters.length === 0 ? (
                        <div className="p-4 text-center rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800 text-[11px] text-[#78716C] dark:text-[#A8A29E]">
                          Hozircha ofitsiantlar ulanmagan.
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                          {waiters.map((w) => (
                            <div key={w.id} className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800 text-xs">
                              <div>
                                <span className="font-bold text-[#292524] dark:text-[#FDFCF8] block">{w.full_name}</span>
                                <span className="text-[10px] text-[#78716C] dark:text-[#A8A29E]">{w.phone || (w.username ? `@${w.username}` : 'Ulangan')}</span>
                              </div>
                              <Button
                                size="icon"
                                variant="ghost"
                                type="button"
                                className="h-6 w-6 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg"
                                onClick={() => {
                                  if (confirm("Ushbu ofitsiantni tizimdan uzishni tasdiqlaysizmi?")) removeWaiter.mutate(w.id)
                                }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB: TERMINALS & STANDALONE PORTALS (KDS / WAITER)
          ======================================================== */}
      {activeTab === 'portals' && (
        <div className="space-y-6 w-full">
          {/* Intro Card */}

          <Card className="rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-bold flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8]">
                <Monitor className="h-5 w-5 text-[#292524] dark:text-[#FFB7B2]" />
                Oshxona (KDS) va Ofitsiant Alohida Havolalari
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[#78716C] dark:text-[#A8A29E] space-y-1">
              <p>
                Ushbu havolalarni oshxona monitori (yoki plansheti) hamda ofitsiantlarning telefonlarida alohida ochib berishingiz mumkin.
              </p>
              <p className="text-xs text-[#292524] dark:text-[#FFB7B2] font-semibold mt-2">
                💡 Alohida havolada ochilganda admin menyulari (kassa, hisobotlar, sozlamalar) ko'rinmaydi va to'liq ekranli (Fullscreen) maxsus rejimda ishlaydi.
              </p>
            </CardContent>
          </Card>

          {/* 1. KDS (Oshxona Ekrani) */}
          <Card className="rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] text-[#292524] flex items-center justify-center font-bold shadow-soft-sm">
                    <ChefHat className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-[#292524] dark:text-[#FDFCF8]">Oshxona Ekrani (KDS)</CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Oshpazlar uchun pishirish navbati va tayyor taomlar nazorati</p>
                  </div>
                </div>

                <span className={`text-[11px] px-3 py-1 rounded-full font-semibold border ${showKdsNav ? 'bg-[#E8EFE8] text-[#292524] border-stone-200' : 'bg-stone-100 text-stone-600 border-stone-200'}`}>
                  {showKdsNav ? "Admin Menyu: Faol" : "Admin Menyu: Yashirilgan"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Alohida Oynada Ochish Havolasi (Planshet/Monitor):</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={`${window.location.origin}/standalone/kitchen`}
                    className="font-mono text-xs bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800 rounded-2xl"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyPortalLink(`${window.location.origin}/standalone/kitchen`, 'kds')}
                    className="shrink-0 rounded-2xl border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-[#292524] dark:text-[#FDFCF8]"
                  >
                    {copiedKds ? <Check className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" /> : <Copy className="w-4 h-4" />}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => window.open(`${window.location.origin}/standalone/kitchen`, '_blank')}
                    className="shrink-0 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Ochish
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <div>
                  <div className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Admin Panel Yon Menyusida Ko'rsatish</div>
                  <div className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">Agar o'chirsangiz, chapdagi menyudan yo'qoladi va faqat yuqoridagi alohida havola orqali ochiladi.</div>
                </div>
                <button
                  type="button"
                  onClick={toggleKdsNav}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative p-0.5",
                    showKdsNav ? "bg-[#292524] dark:bg-[#FFB7B2]" : "bg-stone-300 dark:bg-stone-700"
                  )}
                >
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full bg-white dark:bg-[#1C1917] transition-transform shadow-md",
                      showKdsNav ? "translate-x-6" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </CardContent>
          </Card>

          {/* 2. Waiter Terminal (Ofitsiant Terminali) */}
          <Card className="rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#EFEDF4] text-[#292524] flex items-center justify-center font-bold shadow-soft-sm">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-[#292524] dark:text-[#FDFCF8]">Ofitsiant Mobil Terminali</CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Smartfonlar uchun jonli stollar, chaqiruvlar va tayyor taomlar feedi</p>
                  </div>
                </div>

                <span className={`text-[11px] px-3 py-1 rounded-full font-semibold border ${showWaiterNav ? 'bg-[#E8EFE8] text-[#292524] border-stone-200' : 'bg-stone-100 text-stone-600 border-stone-200'}`}>
                  {showWaiterNav ? "Admin Menyu: Faol" : "Admin Menyu: Yashirilgan"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Alohida Oynada Ochish Havolasi (Ofitsiant Telefoni):</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={`${window.location.origin}/standalone/waiter`}
                    className="font-mono text-xs bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800 rounded-2xl"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyPortalLink(`${window.location.origin}/standalone/waiter`, 'waiter')}
                    className="shrink-0 rounded-2xl border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-[#292524] dark:text-[#FDFCF8]"
                  >
                    {copiedWaiter ? <Check className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" /> : <Copy className="w-4 h-4" />}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => window.open(`${window.location.origin}/standalone/waiter`, '_blank')}
                    className="shrink-0 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Ochish
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <div>
                  <div className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Admin Panel Yon Menyusida Ko'rsatish</div>
                  <div className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">Agar o'chirsangiz, chapdagi menyudan yo'qoladi va faqat yuqoridagi alohida havola orqali ochiladi.</div>
                </div>
                <button
                  type="button"
                  onClick={toggleWaiterNav}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative p-0.5",
                    showWaiterNav ? "bg-[#292524] dark:bg-[#FFB7B2]" : "bg-stone-300 dark:bg-stone-700"
                  )}
                >
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full bg-white dark:bg-[#1C1917] transition-transform shadow-md",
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
            <div className="text-sm text-[#78716C] dark:text-[#A8A29E]">
              Galereyadagi rasmlar: {images.length} ta (Mijozlar menyusi sahifasida ko'rinadi)
            </div>
            <Button onClick={() => setAddingImage(true)} size="sm" className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft">
              <Plus className="h-4 w-4 mr-1" />
              Rasm qo‘shish
            </Button>
          </div>

          {images.length === 0 ? (
            <Card className="rounded-[2rem] border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
              <CardContent className="py-12 text-center text-[#78716C] dark:text-[#A8A29E]">
                <ImagePlus className="h-12 w-12 mx-auto mb-3 opacity-30 text-[#FFB7B2]" />
                <p className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">Hozircha rasmlar yo‘q</p>
                <p className="text-xs mt-1 text-[#78716C] dark:text-[#A8A29E] max-w-sm mx-auto">Restoraningiz ichki va tashqi ko'rinishi, taomlar va jamoangiz rasmlarini yuklang.</p>
                <Button
                  className="mt-4 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft"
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
                <Card key={img.id} className="overflow-hidden rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm hover:shadow-soft-md transition-shadow relative group">
                  <div className="aspect-square bg-stone-100 dark:bg-stone-900 relative">
                    <img
                      src={img.url}
                      alt={img.caption ?? ''}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 text-[10px] px-2.5 py-0.5 rounded-full bg-stone-900/80 text-white font-medium">
                      {TYPE_LABELS[img.image_type] ?? img.image_type}
                    </span>
                  </div>
                  <CardContent className="p-3 space-y-2">
                    {img.caption && (
                      <p className="text-sm font-semibold line-clamp-1 text-[#292524] dark:text-white">{img.caption}</p>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl h-8 text-xs font-bold"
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
        </div>
      )}

      {/* ========================================================
          TAB 3: WAITERS
          ======================================================== */}
      {activeTab === 'waiters' && (
        <div className="space-y-6">
          <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
            <CardHeader>
              <CardTitle className="text-xl font-bold flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8]">
                <Users className="h-5 w-5 text-[#292524] dark:text-[#FFB7B2]" />
                Ofitsiantlarni ulash
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <p className="text-sm text-[#78716C] dark:text-[#A8A29E] leading-relaxed">
                    Yangi ofitsiantlarni botga ulanishlari uchun ularga bot havolasini yuboring va quyidagi <b>Oshxona ulanish kodi</b>ni kiriting.
                  </p>
                  
                  {waiterBotLink ? (
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Ofitsiantlar Telegram Boti</Label>
                      <div className="flex gap-2">
                        <Input value={waiterBotLink} readOnly className="font-mono text-xs select-all rounded-2xl border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900" />
                        <Button 
                          onClick={() => {
                            navigator.clipboard.writeText(waiterBotLink)
                            alert("Havola nusxalandi!")
                          }}
                          variant="secondary"
                          size="sm"
                          className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-[#292524] dark:text-[#FDFCF8]"
                        >
                          Nusxalash
                        </Button>
                      </div>
                      <a 
                        href={waiterBotLink} 
                        target="_blank" 
                        rel="noreferrer"
                        className="inline-block text-xs font-bold text-[#292524] dark:text-[#FFB7B2] hover:underline"
                      >
                        Botni Telegram'da ochish ↗
                      </a>
                    </div>
                  ) : (
                    <div className="text-sm text-[#78716C] dark:text-[#A8A29E]">Ofitsiant bot tokenini sozlang (WAITER_BOT_TOKEN va WAITER_BOT_USERNAME)</div>
                  )}

                  {waiterConfig?.join_code && (
                    <div className="space-y-2 pt-3 border-t border-stone-100 dark:border-stone-800">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Oshxona ulanish kodi</Label>
                      <div className="flex gap-2 items-center">
                        <span className="font-mono text-2xl font-bold tracking-wider bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] px-4 py-1.5 rounded-2xl border border-[#FFB7B2]/40 shadow-soft-sm">
                          {waiterConfig.join_code}
                        </span>
                        <Button
                          onClick={() => {
                            navigator.clipboard.writeText(waiterConfig.join_code || '')
                            alert("Kod nusxalandi!")
                          }}
                          variant="outline"
                          size="sm"
                          className="rounded-2xl border-stone-200 dark:border-stone-700"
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
                          className="text-[#78716C] hover:text-[#292524] dark:hover:text-[#FFB7B2] font-semibold"
                          disabled={regenerateJoinCode.isPending}
                        >
                          {regenerateJoinCode.isPending ? '...' : 'Yangilash'}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center p-4 border border-stone-200 dark:border-stone-800 rounded-3xl bg-stone-50 dark:bg-stone-900">
                  {waiterQrUrl ? (
                    <div className="text-center space-y-2">
                      <img src={waiterQrUrl} alt="QR Code" className="w-44 h-44 rounded-2xl border border-stone-200 dark:border-stone-700 bg-white p-2 shadow-soft-sm" />
                      <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Telefon kamerasi orqali skanerlang</p>
                    </div>
                  ) : (
                    <div className="w-44 h-44 rounded-2xl bg-stone-200 dark:bg-stone-800 animate-pulse flex items-center justify-center text-xs text-stone-400">
                      QR kod...
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8]">Ulangan ofitsiantlar ({waiters.length})</h2>
            
            {waiters.length === 0 ? (
              <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
                <CardContent className="py-12 text-center text-[#78716C] dark:text-[#A8A29E]">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-30 text-[#FFB7B2]" />
                  <p className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">Hozircha ofitsiantlar ulanmagan</p>
                  <p className="text-xs mt-1 text-[#78716C] dark:text-[#A8A29E]">Ofitsiantlar botni faollashtirgach ro'yxatda paydo bo'ladi.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {waiters.map((waiter) => (
                  <Card key={waiter.id} className="rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm hover:shadow-soft-md transition-shadow">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="font-bold text-sm text-[#292524] dark:text-white">{waiter.full_name}</p>
                        {waiter.phone && (
                          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">📞 {waiter.phone}</p>
                        )}
                        {waiter.username && (
                          <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">@{waiter.username}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`w-2 h-2 rounded-full ${waiter.is_active ? 'bg-[#FF857F]' : 'bg-stone-400'}`} />
                          <span className="text-[10px] font-semibold text-[#78716C] dark:text-[#A8A29E] uppercase">
                            {waiter.is_active ? 'Faol' : 'Nofaol'}
                          </span>
                          <span className="text-[10px] text-[#78716C] dark:text-[#A8A29E]">• {waiter.language.toUpperCase()}</span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl shrink-0"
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
        <form onSubmit={savePaymentSettings} className="space-y-6 font-outfit">
          {errorMsg && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 p-4 rounded-2xl text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* Payme Merchant Settings */}
          <Card className="rounded-[2rem] border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm overflow-hidden">
            <CardHeader className="bg-stone-50 dark:bg-stone-900/80 border-b border-stone-200/80 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#00CCCC] text-white flex items-center justify-center font-bold text-lg shadow-soft-sm">
                    P
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8] font-bold">
                      Payme
                      {payments.payme.is_active ? (
                        <Badge className="bg-[#E8EFE8] text-[#292524] border-stone-200 text-[10px] font-semibold">FAOL</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-stone-500">O'CHIRILGAN</Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 font-medium">
                      Payme ilovasi va kartalar orqali onlayn to'lov (JSON-RPC 2.0)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] cursor-pointer">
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
                    className="w-5 h-5 rounded-lg accent-[#FFB7B2] cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <div>
                  <p className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Test (Sandbox) rejimi</p>
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Test.paycom.uz orqali to'lovlarni tekshirish</p>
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
                  className="w-4 h-4 rounded-lg accent-[#FFB7B2] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Payme Merchant ID</Label>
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
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Payme Secret Key (Parol / Kalit)</Label>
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
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-xs space-y-1">
                <p className="font-semibold text-[#78716C] dark:text-[#A8A29E]">Payme Merchant kabinetingiz uchun Webhook URL (Endpoint):</p>
                <code className="text-[#292524] dark:text-[#FFB7B2] font-mono select-all break-all font-semibold">
                  https://api.zaad.uz/api/payments/payme
                </code>
              </div>
            </CardContent>
          </Card>

          {/* Click Merchant Settings */}
          <Card className="rounded-[2rem] border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm overflow-hidden">
            <CardHeader className="bg-stone-50 dark:bg-stone-900/80 border-b border-stone-200/80 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#008AE6] text-white flex items-center justify-center font-bold text-lg shadow-soft-sm">
                    C
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8] font-bold">
                      Click
                      {payments.click.is_active ? (
                        <Badge className="bg-[#E8EFE8] text-[#292524] border-stone-200 text-[10px] font-semibold">FAOL</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-stone-500">O'CHIRILGAN</Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 font-medium">
                      Click Evolution va Click UP orqali to'lov (Click Shop API)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] cursor-pointer">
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
                    className="w-5 h-5 rounded-lg accent-[#FFB7B2] cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <div>
                  <p className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Test (Sandbox) rejimi</p>
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Test tranzaksiyalarini o'tkazish</p>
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
                  className="w-4 h-4 rounded-lg accent-[#FFB7B2] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Click Service ID</Label>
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
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Click Merchant ID</Label>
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
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Click Secret Key</Label>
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
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-xs space-y-1.5">
                <p className="font-semibold text-[#78716C] dark:text-[#A8A29E]">Click Merchant kabinetingiz uchun Webhook URL manzillari:</p>
                <div>
                  <span className="text-stone-400">Prepare URL: </span>
                  <code className="text-[#292524] dark:text-[#FFB7B2] font-mono select-all break-all font-semibold">
                    https://api.zaad.uz/api/payments/click/prepare
                  </code>
                </div>
                <div>
                  <span className="text-stone-400">Complete URL: </span>
                  <code className="text-[#292524] dark:text-[#FFB7B2] font-mono select-all break-all font-semibold">
                    https://api.zaad.uz/api/payments/click/complete
                  </code>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Uzum Pay Merchant Settings */}
          <Card className="rounded-[2rem] border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm overflow-hidden">
            <CardHeader className="bg-stone-50 dark:bg-stone-900/80 border-b border-stone-200/80 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#7000FF] text-white flex items-center justify-center font-bold text-lg shadow-soft-sm">
                    U
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8] font-bold">
                      Uzum Pay
                      {payments.uzum.is_active ? (
                        <Badge className="bg-[#E8EFE8] text-[#292524] border-stone-200 text-[10px] font-semibold">FAOL</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-stone-500">O'CHIRILGAN</Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 font-medium">
                      Uzum Bank va Uzum Nasiya orqali to'lov integratsiyasi
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] cursor-pointer">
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
                    className="w-5 h-5 rounded-lg accent-[#FFB7B2] cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <div>
                  <p className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Test (Sandbox) rejimi</p>
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Test to'lovlarini tekshirish</p>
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
                  className="w-4 h-4 rounded-lg accent-[#FFB7B2] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Uzum Terminal ID / Service ID</Label>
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
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Uzum API Key / Secret</Label>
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
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-xs space-y-1">
                <p className="font-semibold text-[#78716C] dark:text-[#A8A29E]">Uzum Pay Webhook Callback URL:</p>
                <code className="text-[#292524] dark:text-[#FFB7B2] font-mono select-all break-all font-semibold">
                  https://api.zaad.uz/api/payments/uzum/callback
                </code>
              </div>
            </CardContent>
          </Card>

          {/* Offline Payment Methods (Cash & Terminal) */}
          <Card className="rounded-[2rem] border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold text-[#292524] dark:text-[#FDFCF8]">An'anaviy To'lov Turlari</CardTitle>
              <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Mijozlar buyurtma berishda naqd pul yoki terminal tanlash imkoniyati</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-3">
                  <span className="text-xl">💵</span>
                  <div>
                    <p className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Naqd pul orqali to'lov</p>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Ofitsiant buyurtmani qabul qilib naqd hisob-kitob qiladi</p>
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
                  className="w-5 h-5 rounded-lg accent-[#FFB7B2] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-3">
                  <span className="text-xl">💳</span>
                  <div>
                    <p className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Karta / Terminal orqali to'lov</p>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Ofitsiant stolga terminal olib keladi (Humo / Uzcard)</p>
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
                  className="w-5 h-5 rounded-lg accent-[#FFB7B2] cursor-pointer"
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold px-8 py-3 rounded-2xl shadow-soft"
            >
              {saving ? 'Saqlanmoqda...' : saved ? 'Saqlandi! ✓' : 'To\'lov Sozlamalarini Saqlash'}
            </Button>
            {saved && <span className="text-sm text-stone-700 dark:text-stone-300 font-semibold animate-fade-in">✓ Muvaffaqiyatli saqlandi!</span>}
          </div>
        </form>
      )}

      {/* Add Image Dialog - accessible from both Operations panel and Gallery tab */}
      <Dialog open={addingImage} onOpenChange={setAddingImage}>
        <DialogContent className="rounded-[2.5rem] bg-[#FDFCF8] dark:bg-[#1C1917] border-stone-200 dark:border-stone-800">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8]">Yangi rasm qo‘shish</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <ImageUpload
              value={newImageUrl}
              onChange={setNewImageUrl}
              label="Rasm"
              aspect="square"
            />
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Izoh (ixtiyoriy)</Label>
              <Input
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                placeholder="Masalan: Bosh zal"
                maxLength={200}
                className="rounded-2xl border-stone-200 dark:border-stone-800"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Turi</Label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="flex h-11 w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-2 text-sm focus:outline-none focus:border-[#FFB7B2]"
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
            <Button variant="outline" onClick={() => setAddingImage(false)} className="rounded-2xl border-stone-200 dark:border-stone-700">
              Bekor qilish
            </Button>
            <Button onClick={() => addImage.mutate()} disabled={!newImageUrl || addImage.isPending} className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft">
              {addImage.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
