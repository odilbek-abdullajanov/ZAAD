import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, integrationsApi, type Restaurant, type DeliverySettings } from '@/lib/api'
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
  Truck,
  Zap,
  Share2,
  Layers,
  Landmark,
  Activity,
} from 'lucide-react'

import {
  UzumTezkorLogo,
  YandexEatsLogo,
  PaymeLogo,
  ClickLogo,
  UzumBankLogo,
  HumoLogo,
  UzcardLogo,
  CashPaymentLogo,
  CardTerminalLogo,
  IikoLogo,
  RKeeperLogo,
} from '@/components/BrandLogos'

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
  const [activeTab, setActiveTab] = useState<'general' | 'portals' | 'gallery' | 'payments' | 'integrations'>('general')

  // Payments State
  const [payments, setPayments] = useState({
    payme: { is_active: false, is_test: true, merchant_id: '', secret_key: '' },
    click: { is_active: false, is_test: true, service_id: '', merchant_id: '', secret_key: '' },
    uzum: { is_active: false, is_test: true, terminal_id: '', api_key: '' },
    cash: { is_active: true },
    card_terminal: { is_active: true },
    fiscal: {
      enabled: true,
      tin: '',
      company_name: '',
      company_address: '',
      fiscal_serial: 'SAM10029384',
      vat_percent: 0,
      default_mxik: '10802001001000000',
      provider: 'simulation',
    },
  })

  // Geolocation & Security State
  const [geoEnabled, setGeoEnabled] = useState(false)
  const [geoLat, setGeoLat] = useState('')
  const [geoLng, setGeoLng] = useState('')
  const [geoRadius, setGeoRadius] = useState('300')
  const [gettingLocation, setGettingLocation] = useState(false)

  // Portals nav toggles state
  const [showPosNav, setShowPosNav] = useState(() => localStorage.getItem('zaad_show_pos_in_nav') !== 'false')
  const [showKdsNav, setShowKdsNav] = useState(() => localStorage.getItem('zaad_show_kds_in_nav') !== 'false')

  // Integrations & Delivery State
  const [operatingMode, setOperatingMode] = useState<'full_ecosystem' | 'standalone_qr'>('full_ecosystem')
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings>({
    uzum_tezkor: { enabled: false, store_id: '', webhook_secret: '' },
    yandex_eats: { enabled: false, client_id: '' },
    own_delivery: { enabled: true, min_order_amount: 50000, delivery_fee: 15000 },
    external_pos: { enabled: false, type: 'iiko' as 'iiko' | 'rkeeper' | 'other', webhook_url: '', api_key: '' },
  })
  const [testPosResult, setTestPosResult] = useState<string | null>(null)
  const [testPosLoading, setTestPosLoading] = useState(false)
  const [copiedWebhook, setCopiedWebhook] = useState<string | null>(null)

  useEffect(() => {
    integrationsApi.getSettings().then((data) => {
      if (data.operating_mode) setOperatingMode(data.operating_mode as any)
      if (data.delivery_settings) {
        setDeliverySettings((prev: DeliverySettings) => ({
          ...prev,
          uzum_tezkor: { ...prev.uzum_tezkor, ...data.delivery_settings?.uzum_tezkor },
          yandex_eats: { ...prev.yandex_eats, ...data.delivery_settings?.yandex_eats },
          own_delivery: { ...prev.own_delivery, ...data.delivery_settings?.own_delivery },
          external_pos: { ...prev.external_pos, ...data.delivery_settings?.external_pos },
        }))
      }
    }).catch((err) => console.warn('Failed to load integrations settings:', err))
  }, [])
  const [showWaiterNav, setShowWaiterNav] = useState(() => localStorage.getItem('zaad_show_waiter_in_nav') !== 'false')
  const [copiedPos, setCopiedPos] = useState(false)
  const [copiedKds, setCopiedKds] = useState(false)
  const [copiedWaiter, setCopiedWaiter] = useState(false)

  const togglePosNav = () => {
    const next = !showPosNav
    setShowPosNav(next)
    localStorage.setItem('zaad_show_pos_in_nav', String(next))
    window.dispatchEvent(new Event('zaad-portal-settings-changed'))
  }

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

  const copyPortalLink = (url: string, type: 'pos' | 'kds' | 'waiter') => {
    navigator.clipboard.writeText(url)
    if (type === 'pos') {
      setCopiedPos(true)
      setTimeout(() => setCopiedPos(false), 2000)
    } else if (type === 'kds') {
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
        fiscal: {
          enabled: r.payment_settings.fiscal?.enabled !== false,
          tin: r.payment_settings.fiscal?.tin || '',
          company_name: r.payment_settings.fiscal?.company_name || r.name || '',
          company_address: r.payment_settings.fiscal?.company_address || r.address || '',
          fiscal_serial: r.payment_settings.fiscal?.fiscal_serial || 'SAM10029384',
          vat_percent: Number(r.payment_settings.fiscal?.vat_percent ?? 0),
          default_mxik: r.payment_settings.fiscal?.default_mxik || '10802001001000000',
          provider: r.payment_settings.fiscal?.provider || 'simulation',
        },
      })
    }
    if (r?.theme_json) {
      setGeoEnabled(!!r.theme_json.geo_restriction_enabled)
      setGeoLat(r.theme_json.geo_latitude !== undefined && r.theme_json.geo_latitude !== null ? String(r.theme_json.geo_latitude) : '')
      setGeoLng(r.theme_json.geo_longitude !== undefined && r.theme_json.geo_longitude !== null ? String(r.theme_json.geo_longitude) : '')
      setGeoRadius(r.theme_json.geo_radius_meters ? String(r.theme_json.geo_radius_meters) : '300')
    }
  }, [r])

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Brauzeringiz geolokatsiyani qo'llab-quvvatlamaydi")
      return
    }
    setGettingLocation(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLat(pos.coords.latitude.toFixed(6))
        setGeoLng(pos.coords.longitude.toFixed(6))
        setGeoEnabled(true)
        setGettingLocation(false)
      },
      (err) => {
        setGettingLocation(false)
        alert(`Joylashuvni aniqlab bo'lmadi: ${err.message}`)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  // ================= General Settings Query/Mutations =================
  async function saveGeneralSettings(e: FormEvent) {
    e.preventDefault()
    if (!r) return
    setSaving(true)
    setErrorMsg(null)
    try {
      const updatedTheme = {
        ...(r.theme_json || {}),
        geo_restriction_enabled: geoEnabled,
        geo_latitude: geoLat ? parseFloat(geoLat) : null,
        geo_longitude: geoLng ? parseFloat(geoLng) : null,
        geo_radius_meters: parseInt(geoRadius, 10) || 300,
      }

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
        theme_json: updatedTheme,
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
          onClick={() => setActiveTab('general')}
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
          onClick={() => setActiveTab('gallery')}
          className={cn(
            'inline-flex items-center gap-2 py-2 px-4 text-xs sm:text-sm rounded-xl transition-all font-outfit shrink-0',
            activeTab === 'gallery'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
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

        <button
          type="button"
          onClick={() => setActiveTab('integrations')}
          className={cn(
            'inline-flex items-center gap-2 py-2 px-4 text-xs sm:text-sm rounded-xl transition-all font-outfit shrink-0',
            activeTab === 'integrations'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white font-medium'
          )}
        >
          <Truck className="h-4 w-4" />
          <span>Yetkazib Berish & iiko</span>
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
                    <div className="space-y-2 sm:col-span-2">
                      <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                        Restoran logotipi
                      </Label>
                      <div className="w-36">
                        <ImageUpload
                          value={r.logo_url || null}
                          onChange={(url) => setR({ ...r, logo_url: url || null })}
                          aspect="square"
                        />
                      </div>
                      <p className="text-[11px] text-stone-500">
                        Kvadrat formatdagi logotip (PNG, JPG, WebP) yuklang. Ushbu logotip cheklarda, mijoz menyusida va kassa oynasida ko'rinadi.
                      </p>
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

                    </div>
                  </div>

                  {/* Geolocation & QR Order Security Configurations */}
                  <div className="border-t border-stone-100 dark:border-stone-800 pt-4 mt-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8] flex items-center gap-1.5">
                          <span>📍 Geolocation & QR Xavfsizlik</span>
                        </h3>
                        <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                          Mijozlar uyidan turib stolga soxta buyurtma berishining oldini olish
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={geoEnabled}
                          onChange={(e) => setGeoEnabled(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                      </label>
                    </div>

                    {geoEnabled && (
                      <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                            Restoran Geopozitsiyasi (Kenglik / Uzunlik)
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={detectCurrentLocation}
                            disabled={gettingLocation}
                            className="h-7 text-xs rounded-xl bg-white dark:bg-stone-800 font-bold gap-1 shadow-xs border-amber-300"
                          >
                            <span>📍</span>
                            <span>{gettingLocation ? 'Aniqlanmoqda...' : 'Hozirgi joyimni olish'}</span>
                          </Button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">Latitude (Kenglik)</Label>
                            <Input
                              value={geoLat}
                              onChange={(e) => setGeoLat(e.target.value)}
                              placeholder="41.311081"
                              className="h-8 text-xs font-mono rounded-xl bg-white dark:bg-stone-800"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">Longitude (Uzunlik)</Label>
                            <Input
                              value={geoLng}
                              onChange={(e) => setGeoLng(e.target.value)}
                              placeholder="69.240562"
                              className="h-8 text-xs font-mono rounded-xl bg-white dark:bg-stone-800"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">Ruxsat etilgan qamrov masofasi (Radius)</Label>
                          <Select value={geoRadius} onValueChange={setGeoRadius}>
                            <SelectTrigger className="h-8 text-xs rounded-xl bg-white dark:bg-stone-800">
                              <SelectValue placeholder="Radiusni tanlang" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="100">100 metr (Kichik restoran/bino ichida)</SelectItem>
                              <SelectItem value="200">200 metr (Standart zal + yozgi ayvon)</SelectItem>
                              <SelectItem value="300">300 metr (Katta bino va avtoturargoh)</SelectItem>
                              <SelectItem value="500">500 metr (Katta majmua/bog')</SelectItem>
                            </SelectContent>
                          </Select>
                          <p className="text-[10px] text-stone-500">
                            Mijoz ushbu radiusdan tashqarida (masalan, uyida) bo'lsa, stolga buyurtma bera olmaydi.
                          </p>
                        </div>
                      </div>
                    )}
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

          {/* Dedicated Terminals & Portals Section (Right: 5 cols on desktop) */}
          <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
            <Card className="rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm overflow-hidden">
              <CardHeader className="pb-4 border-b border-stone-100 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] flex items-center justify-center font-bold shadow-soft-sm">
                      <Monitor className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base sm:text-lg font-bold text-[#292524] dark:text-[#FDFCF8]">
                        Terminallar va Portallar
                      </CardTitle>
                      <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                        Oshxona monitori va ofitsiantlar uchun mustaqil ishchi oynalar
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Faol
                  </span>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-5">
                {/* 0. POS Kassa Terminali */}
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] flex items-center justify-center font-bold shadow-soft-sm">
                        <Store className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Kassa (POS) Terminali</h4>
                        <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Tezkor savdo, stollar hisobi, smena va 80mm/58mm cheklar</p>
                      </div>
                    </div>
                    <span className={cn(
                      "text-[10px] px-2.5 py-1 rounded-full font-semibold border shrink-0",
                      showPosNav ? 'bg-[#E8EFE8] text-emerald-800 border-emerald-200' : 'bg-stone-100 text-stone-600 border-stone-200'
                    )}>
                      {showPosNav ? "Menyuda Faol" : "Yashirilgan"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                      Alohida to'liq ekranli havola (POS Monitor / Planshet / Noutbuk):
                    </Label>
                    <div className="flex items-center gap-2">
                      <Input
                        readOnly
                        value={`${window.location.origin}/standalone/pos`}
                        className="font-mono text-xs h-10 bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 rounded-xl"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        type="button"
                        onClick={() => copyPortalLink(`${window.location.origin}/standalone/pos`, 'pos')}
                        className="h-10 px-3 rounded-xl border-stone-200 dark:border-stone-700 shrink-0"
                      >
                        {copiedPos ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </Button>
                      <Button
                        size="sm"
                        type="button"
                        onClick={() => window.open(`${window.location.origin}/standalone/pos`, '_blank')}
                        className="h-10 px-3.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-xl shadow-soft shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Ochish
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-stone-200/60 dark:border-stone-800">
                    <div>
                      <div className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">Admin panel yon menyusida ko'rsatish</div>
                      <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">Kassa bo'limini chap menyuda yoqish yoki faqat alohida sayt qilish</div>
                    </div>
                    <button
                      type="button"
                      onClick={togglePosNav}
                      className={cn(
                        "w-12 h-6 rounded-full transition-colors relative p-0.5 shrink-0",
                        showPosNav ? "bg-[#292524] dark:bg-[#FFB7B2]" : "bg-stone-300 dark:bg-stone-700"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white dark:bg-[#1C1917] transition-transform shadow-md",
                          showPosNav ? "translate-x-6" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>
                </div>

                {/* 1. KDS (Oshxona Ekrani) */}
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] text-[#292524] flex items-center justify-center font-bold shadow-soft-sm">
                        <ChefHat className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Oshxona Ekrani (KDS)</h4>
                        <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Oshpazlar uchun buyurtmalar navbati va pishirish holati</p>
                      </div>
                    </div>
                    <span className={cn(
                      "text-[10px] px-2.5 py-1 rounded-full font-semibold border shrink-0",
                      showKdsNav ? 'bg-[#E8EFE8] text-emerald-800 border-emerald-200' : 'bg-stone-100 text-stone-600 border-stone-200'
                    )}>
                      {showKdsNav ? "Menyuda Faol" : "Yashirilgan"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                      Alohida to'liq ekranli havola (Planshet / Monitor):
                    </Label>
                    <div className="flex items-center gap-2">
                      <Input
                        readOnly
                        value={`${window.location.origin}/standalone/kitchen`}
                        className="font-mono text-xs h-10 bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 rounded-xl"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        type="button"
                        onClick={() => copyPortalLink(`${window.location.origin}/standalone/kitchen`, 'kds')}
                        className="h-10 px-3 rounded-xl border-stone-200 dark:border-stone-700 shrink-0"
                      >
                        {copiedKds ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </Button>
                      <Button
                        size="sm"
                        type="button"
                        onClick={() => window.open(`${window.location.origin}/standalone/kitchen`, '_blank')}
                        className="h-10 px-3.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-xl shadow-soft shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Ochish
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-stone-200/60 dark:border-stone-800">
                    <div>
                      <div className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">Admin panel yon menyusida ko'rsatish</div>
                      <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">O'chirilsa, chap menyuda yashiriladi va faqat alohida oynada ochiladi</div>
                    </div>
                    <button
                      type="button"
                      onClick={toggleKdsNav}
                      className={cn(
                        "w-12 h-6 rounded-full transition-colors relative p-0.5 shrink-0",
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
                </div>

                {/* 2. Waiter Terminal */}
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#EFEDF4] text-[#292524] flex items-center justify-center font-bold shadow-soft-sm">
                        <Smartphone className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Ofitsiant Mobil Terminali</h4>
                        <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Smartfonlar uchun jonli stollar, chaqiruvlar va feed</p>
                      </div>
                    </div>
                    <span className={cn(
                      "text-[10px] px-2.5 py-1 rounded-full font-semibold border shrink-0",
                      showWaiterNav ? 'bg-[#E8EFE8] text-emerald-800 border-emerald-200' : 'bg-stone-100 text-stone-600 border-stone-200'
                    )}>
                      {showWaiterNav ? "Menyuda Faol" : "Yashirilgan"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                      Alohida havola (Ofitsiant telefoni):
                    </Label>
                    <div className="flex items-center gap-2">
                      <Input
                        readOnly
                        value={`${window.location.origin}/standalone/waiter`}
                        className="font-mono text-xs h-10 bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 rounded-xl"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        type="button"
                        onClick={() => copyPortalLink(`${window.location.origin}/standalone/waiter`, 'waiter')}
                        className="h-10 px-3 rounded-xl border-stone-200 dark:border-stone-700 shrink-0"
                      >
                        {copiedWaiter ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </Button>
                      <Button
                        size="sm"
                        type="button"
                        onClick={() => window.open(`${window.location.origin}/standalone/waiter`, '_blank')}
                        className="h-10 px-3.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-xl shadow-soft shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Ochish
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-stone-200/60 dark:border-stone-800">
                    <div>
                      <div className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">Admin panel yon menyusida ko'rsatish</div>
                      <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">Ofitsiantlar telefonida to'liq ekranli alohida ochiladi</div>
                    </div>
                    <button
                      type="button"
                      onClick={toggleWaiterNav}
                      className={cn(
                        "w-12 h-6 rounded-full transition-colors relative p-0.5 shrink-0",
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
                </div>

                {/* 3. Smart QR Menyu */}
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Smart QR Menyu Havolasi</h4>
                      <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">Mijozlar stolidagi QR-kod skanerlanganda ochiladigan veb-menyu</p>
                    </div>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] border border-[#FFB7B2]/30">
                      Mijozlar
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={`${window.location.origin.replace('admin.', 'menu.')}/r/${r.id}`}
                      className="font-mono text-xs h-10 bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 rounded-xl"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin.replace('admin.', 'menu.')}/r/${r.id}`)
                        alert('Havola nusxalandi!')
                      }}
                      className="h-10 px-3 rounded-xl border-stone-200 dark:border-stone-700 shrink-0"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => window.open(`${window.location.origin.replace('admin.', 'menu.')}/r/${r.id}`, '_blank')}
                      className="h-10 px-3.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-xl shadow-soft shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Ochish
                    </Button>
                  </div>
                </div>

                {/* Info Note */}
                <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2.5">
                  <span className="text-base leading-none">💡</span>
                  <span><b>Eslatma:</b> Oshxona (KDS) va Ofitsiant havolalari alohida to'liq ekranda ishlaydi. Ushbu havolalarda kassaning moliyaviy hisobotlari yoki restoran boshqaruv sozlamalari ko'rinmaydi.</span>
                </div>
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

          {/* 0. Kassa (POS) Terminali */}
          <Card className="rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] flex items-center justify-center font-bold shadow-soft-sm">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-[#292524] dark:text-[#FDFCF8]">Kassa (POS) Terminali</CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Tezkor savdo, stollar hisobi, smena va 80mm/58mm cheklar</p>
                  </div>
                </div>

                <span className={`text-[11px] px-3 py-1 rounded-full font-semibold border ${showPosNav ? 'bg-[#E8EFE8] text-[#292524] border-stone-200' : 'bg-stone-100 text-stone-600 border-stone-200'}`}>
                  {showPosNav ? "Admin Menyu: Faol" : "Admin Menyu: Yashirilgan"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Alohida Oynada Ochish Havolasi (POS Monitor/Planshet):</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={`${window.location.origin}/standalone/pos`}
                    className="font-mono text-xs bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800 rounded-2xl"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyPortalLink(`${window.location.origin}/standalone/pos`, 'pos')}
                    className="shrink-0 rounded-2xl border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-[#292524] dark:text-[#FDFCF8]"
                  >
                    {copiedPos ? <Check className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" /> : <Copy className="w-4 h-4" />}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => window.open(`${window.location.origin}/standalone/pos`, '_blank')}
                    className="shrink-0 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Ochish
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <div>
                  <div className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Admin Panel Yon Menyusida Ko'rsatish</div>
                  <div className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">Kassa terminalini chap menyuda ko'rsatish yoki faqat alohida mustaqil havola qilish.</div>
                </div>
                <button
                  type="button"
                  onClick={togglePosNav}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative p-0.5 shrink-0",
                    showPosNav ? "bg-[#292524] dark:bg-[#FFB7B2]" : "bg-stone-300 dark:bg-stone-700"
                  )}
                >
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full bg-white dark:bg-[#1C1917] transition-transform shadow-md",
                      showPosNav ? "translate-x-6" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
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
                  <PaymeLogo className="w-11 h-11" />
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
                  <ClickLogo className="w-11 h-11" />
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
                  <UzumBankLogo className="w-11 h-11" />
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
                  <CashPaymentLogo className="w-11 h-11" />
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
                  <CardTerminalLogo className="w-11 h-11" />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">Karta / Terminal orqali to'lov</p>
                      <div className="flex items-center gap-1.5 ml-1">
                        <HumoLogo className="w-5 h-5 rounded-md" />
                        <UzcardLogo className="w-5 h-5 rounded-md" />
                      </div>
                    </div>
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

          {/* Fiskalizatsiya va Soliq (DSQ / OFD) Integratsiyasi */}
          <Card className="rounded-[2rem] border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm overflow-hidden border-l-4 border-l-emerald-600">
            <CardHeader className="bg-stone-50 dark:bg-stone-900/80 border-b border-stone-200/80 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-soft-sm shrink-0">
                    <Landmark className="w-6 h-6" />
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8] font-bold">
                      Fiskalizatsiya va Soliq (DSQ / OFD) Moduli
                      {payments.fiscal.enabled ? (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] font-bold">
                          FAOL ✓
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-stone-500">
                          O'CHIRILGAN
                        </Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 font-medium">
                      O'zbekiston Davlat Soliq Qo'mitasi talablari bo'yicha onlayn fiskal cheklar, MXIK (ИКПУ) va 1% keshbek QR-kodi
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] cursor-pointer">
                    {payments.fiscal.enabled ? 'Yoqilgan' : "O'chirilgan"}
                  </label>
                  <input
                    type="checkbox"
                    checked={payments.fiscal.enabled}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        fiscal: { ...prev.fiscal, enabled: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 rounded-lg accent-emerald-600 cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    STIR / INN (9 xonali soliq to'lovchi raqami)
                  </Label>
                  <Input
                    type="text"
                    maxLength={9}
                    placeholder="Masalan: 308492019"
                    value={payments.fiscal.tin}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        fiscal: { ...prev.fiscal, tin: e.target.value.replace(/\D/g, '') },
                      }))
                    }
                    className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono"
                  />
                  <p className="text-[10px] text-stone-500">
                    Soliq ro'yxatidan o'tgan yuridik shaxs yoki YATT STIR raqami.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Korxona yuridik nomi (Chekda ko'rinadi)
                  </Label>
                  <Input
                    type="text"
                    placeholder="Masalan: OOO 'ZAAD MEHMONDO'STLIK'"
                    value={payments.fiscal.company_name}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        fiscal: { ...prev.fiscal, company_name: e.target.value },
                      }))
                    }
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Yuridik korxona manzili
                  </Label>
                  <Input
                    type="text"
                    placeholder="Masalan: Toshkent sh., Chilonzor tumani, 9-mavze, 21-uy"
                    value={payments.fiscal.company_address}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        fiscal: { ...prev.fiscal, company_address: e.target.value },
                      }))
                    }
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    QQS stavkasi (Qo'shilgan qiymat solig'i)
                  </Label>
                  <select
                    value={payments.fiscal.vat_percent}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        fiscal: { ...prev.fiscal, vat_percent: Number(e.target.value) },
                      }))
                    }
                    className="flex h-11 w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-2 text-xs focus:outline-none focus:border-[#FFB7B2]"
                  >
                    <option value={0}>0% — QQS to'lamaydi (Aylanmadan soliq to'lovchi / Standart)</option>
                    <option value={12}>12% — QQS to'lovchisi (Qo'shilgan qiymat solig'i)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Fiskal Modul (FM) / Virtual Kassa Seriya Raqami
                  </Label>
                  <Input
                    type="text"
                    placeholder="SAM10029384"
                    value={payments.fiscal.fiscal_serial}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        fiscal: { ...prev.fiscal, fiscal_serial: e.target.value },
                      }))
                    }
                    className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Standart MXIK (ИКПУ) Kodi
                  </Label>
                  <select
                    value={payments.fiscal.default_mxik}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        fiscal: { ...prev.fiscal, default_mxik: e.target.value },
                      }))
                    }
                    className="flex h-11 w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-2 text-xs focus:outline-none focus:border-[#FFB7B2]"
                  >
                    <option value="10802001001000000">10802001001000000 — Umumiy ovqatlanish xizmatlari (Standart)</option>
                    <option value="10802001002000000">10802001002000000 — Issiq va milliy taomlar</option>
                    <option value="10802001003000000">10802001003000000 — Salatlar va yaxna taomlar</option>
                    <option value="10802002001000000">10802002001000000 — Alkogolsiz ichimliklar va sharbatlar</option>
                    <option value="10802002002000000">10802002002000000 — Choy, qahva va issiq ichimliklar</option>
                    <option value="10802001004000000">10802001004000000 — Non va qandolat mahsulotlari</option>
                    <option value="10802003001000000">10802003001000000 — Taom yetkazib berish xizmati</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Virtual Kassa / OFD Dasturiy Drayveri
                  </Label>
                  <select
                    value={payments.fiscal.provider}
                    onChange={(e) =>
                      setPayments((prev) => ({
                        ...prev,
                        fiscal: { ...prev.fiscal, provider: e.target.value },
                      }))
                    }
                    className="flex h-11 w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-2 text-xs focus:outline-none focus:border-[#FFB7B2]"
                  >
                    <option value="simulation">Simulyatsiya & Sinov (Soliq OFD formati & QR tekshiruvi)</option>
                    <option value="multikassa">MultiKassa.uz API integratori</option>
                    <option value="prosklad">Prosklad / MySoliq drayveri</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <span>🇺🇿 Davlat Soliq Qo'mitasi Kafolati:</span>
                </p>
                <p className="text-[11px] leading-relaxed">
                  Har bir chop etiladigan kassa chekida 12 xonali unikal <b>Fiskal belgi (ФП)</b>,
                  yuridik STIR, MXIK kodlari va rasmiy <b>ofd.soliq.uz</b> QR-kodi joylashtiriladi.
                  Mijozlar Soliq mobil ilovasida chekni skanerlab <b>1% davlat keshbekini</b> olishlari mumkin.
                </p>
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

      {/* ========================================================
          TAB 5: INTEGRATIONS & DELIVERY (Operating Mode, Uzum Tezkor, iiko)
          ======================================================== */}
      {activeTab === 'integrations' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            setSaving(true)
            try {
              await integrationsApi.updateSettings({
                operating_mode: operatingMode,
                delivery_settings: deliverySettings,
              })
              setSaved(true)
              setTimeout(() => setSaved(false), 3000)
            } catch (err: any) {
              alert(`Xatolik: ${err?.response?.data?.detail || err.message}`)
            } finally {
              setSaving(false)
            }
          }}
          className="space-y-6"
        >
          {/* Card 1: Operating Mode */}
          <Card className="rounded-[2.5rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
            <CardHeader className="pb-4 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2]" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8]">
                    Tizimning Ishlash Rejimi (Operating Mode)
                  </CardTitle>
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                    Restoraningiz to'liq ZAAD ekotizimida ishlaydimi yoki iiko/R-Keeper uchun plagin sifatida foydalanasizmi?
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  onClick={() => setOperatingMode('full_ecosystem')}
                  className={cn(
                    'p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between',
                    operatingMode === 'full_ecosystem'
                      ? 'border-[#FFB7B2] bg-[#FFE4E1]/20 dark:bg-[#FFB7B2]/10 shadow-soft-sm'
                      : 'border-stone-200 dark:border-stone-800 bg-stone-50/50 hover:border-stone-300'
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#FFB7B2]" />
                      <span>To'liq Ekotizim (Tavsiya etiladi)</span>
                    </span>
                    <input
                      type="radio"
                      name="op_mode"
                      checked={operatingMode === 'full_ecosystem'}
                      onChange={() => setOperatingMode('full_ecosystem')}
                      className="accent-[#292524]"
                    />
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    Kassa (POS), Oshxona (KDS), Zaldagi stollar, QR-menyu va Ofitsiant Telegram Boti barchasi yaxlit ZAAD bazasida ishlaydi.
                  </p>
                </div>

                <div
                  onClick={() => setOperatingMode('standalone_qr')}
                  className={cn(
                    'p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between',
                    operatingMode === 'standalone_qr'
                      ? 'border-[#FFB7B2] bg-[#FFE4E1]/20 dark:bg-[#FFB7B2]/10 shadow-soft-sm'
                      : 'border-stone-200 dark:border-stone-800 bg-stone-50/50 hover:border-stone-300'
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-500" />
                      <span>Smart QR & Waiter Plagin (iiko / R-Keeper)</span>
                    </span>
                    <input
                      type="radio"
                      name="op_mode"
                      checked={operatingMode === 'standalone_qr'}
                      onChange={() => setOperatingMode('standalone_qr')}
                      className="accent-[#292524]"
                    />
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    Sizning amaldagi kassa tizimingiz o'zgarishsiz qoladi. ZAAD faqat stoldagi Smart QR menyu va ofitsiant chaqiruv Telegram botini ta'minlaydi (SmartMenu nishasi).
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Uzum Tezkor */}
          <Card className="rounded-[2.5rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
            <CardHeader className="pb-4 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <UzumTezkorLogo className="w-11 h-11" />
                  <div>
                    <CardTitle className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                      <span>Uzum Tezkor Integratsiyasi</span>
                      {deliverySettings.uzum_tezkor?.enabled ? (
                        <Badge className="bg-purple-100 text-purple-900 border-purple-300 text-[10px] font-bold">
                          FAOL ✓
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-stone-500">
                          O'CHIRILGAN
                        </Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                      Uzum Tezkor ilovasidan tushgan yetkazib berish buyurtmalarini avtomatik umumiy KDS oshxona ekraniga tushirish
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] cursor-pointer">
                    {deliverySettings.uzum_tezkor?.enabled ? 'Yoqilgan' : "O'chirilgan"}
                  </label>
                  <input
                    type="checkbox"
                    checked={deliverySettings.uzum_tezkor?.enabled || false}
                    onChange={(e) =>
                      setDeliverySettings((prev: DeliverySettings) => ({
                        ...prev,
                        uzum_tezkor: { ...prev.uzum_tezkor, enabled: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 rounded-lg accent-purple-600 cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Uzum Tezkor Webhook URL (Uzum hamkor kabinetiga kiriting)
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={`https://api.zaad.uz/api/integrations/delivery/webhook/${r?.id || ''}/uzum_tezkor`}
                      className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono text-xs bg-stone-50 dark:bg-stone-900"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard.writeText(`https://api.zaad.uz/api/integrations/delivery/webhook/${r?.id || ''}/uzum_tezkor`)
                        setCopiedWebhook('uzum')
                        setTimeout(() => setCopiedWebhook(null), 2000)
                      }}
                      className="rounded-2xl shrink-0 text-xs font-bold"
                    >
                      {copiedWebhook === 'uzum' ? 'Nusxalandi! ✓' : 'Nusxa olish'}
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Do'kon / Restoran ID (Uzum Store ID)
                  </Label>
                  <Input
                    placeholder="Masalan: uzum_store_9841"
                    value={deliverySettings.uzum_tezkor?.store_id || ''}
                    onChange={(e) =>
                      setDeliverySettings((prev: DeliverySettings) => ({
                        ...prev,
                        uzum_tezkor: { ...prev.uzum_tezkor, store_id: e.target.value },
                      }))
                    }
                    className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Yandex Eats */}
          <Card className="rounded-[2.5rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
            <CardHeader className="pb-4 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <YandexEatsLogo className="w-11 h-11" />
                  <div>
                    <CardTitle className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                      <span>Yandex Eats Integratsiyasi</span>
                      {deliverySettings.yandex_eats?.enabled ? (
                        <Badge className="bg-yellow-100 text-yellow-900 border-yellow-300 text-[10px] font-bold">
                          FAOL ✓
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-stone-500">
                          O'CHIRILGAN
                        </Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                      Yandex Eats kuryerlik buyurtmalarini to'g'ridan-to'g'ri umumiy oshxona KDS ekraniga uzatish
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] cursor-pointer">
                    {deliverySettings.yandex_eats?.enabled ? 'Yoqilgan' : "O'chirilgan"}
                  </label>
                  <input
                    type="checkbox"
                    checked={deliverySettings.yandex_eats?.enabled || false}
                    onChange={(e) =>
                      setDeliverySettings((prev: DeliverySettings) => ({
                        ...prev,
                        yandex_eats: { ...prev.yandex_eats, enabled: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 rounded-lg accent-yellow-500 cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                  Yandex Eats Webhook URL
                </Label>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={`https://api.zaad.uz/api/integrations/delivery/webhook/${r?.id || ''}/yandex_eats`}
                    className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono text-xs bg-stone-50 dark:bg-stone-900"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(`https://api.zaad.uz/api/integrations/delivery/webhook/${r?.id || ''}/yandex_eats`)
                      setCopiedWebhook('yandex')
                      setTimeout(() => setCopiedWebhook(null), 2000)
                    }}
                    className="rounded-2xl shrink-0 text-xs font-bold"
                  >
                    {copiedWebhook === 'yandex' ? 'Nusxalandi! ✓' : 'Nusxa olish'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 4: External POS Webhook (iiko / R-Keeper / 1C) */}
          <Card className="rounded-[2.5rem] bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
            <CardHeader className="pb-4 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <IikoLogo className="w-10 h-10" />
                    <RKeeperLogo className="w-10 h-10" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                      <span>Tashqi Kassa Webhooki (iiko / R-Keeper / 1C Bridge)</span>
                      {deliverySettings.external_pos?.enabled ? (
                        <Badge className="bg-emerald-100 text-emerald-900 border-emerald-300 text-[10px] font-bold">
                          FAOL ✓
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-stone-500">
                          O'CHIRILGAN
                        </Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                      Stoldan QR orqali olingan buyurtmalarni amaldagi iiko yoki R-Keeper serveringizga to'g'ridan-to'g'ri push qilish
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] cursor-pointer">
                    {deliverySettings.external_pos?.enabled ? 'Yoqilgan' : "O'chirilgan"}
                  </label>
                  <input
                    type="checkbox"
                    checked={deliverySettings.external_pos?.enabled || false}
                    onChange={(e) =>
                      setDeliverySettings((prev: DeliverySettings) => ({
                        ...prev,
                        external_pos: { ...prev.external_pos, enabled: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 rounded-lg accent-emerald-600 cursor-pointer"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Tashqi Kassa Webhook URL (Qabul qiluvchi server)
                  </Label>
                  <Input
                    placeholder="https://pos-bridge.restoran.uz/api/zaad-webhook"
                    value={deliverySettings.external_pos?.webhook_url || ''}
                    onChange={(e) =>
                      setDeliverySettings((prev: DeliverySettings) => ({
                        ...prev,
                        external_pos: { ...prev.external_pos, webhook_url: e.target.value },
                      }))
                    }
                    className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    API Kaliti (X-ZAAD-POS-Key)
                  </Label>
                  <Input
                    type="password"
                    placeholder="Maxfiy token..."
                    value={deliverySettings.external_pos?.api_key || ''}
                    onChange={(e) =>
                      setDeliverySettings((prev: DeliverySettings) => ({
                        ...prev,
                        external_pos: { ...prev.external_pos, api_key: e.target.value },
                      }))
                    }
                    className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5 flex flex-col justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={testPosLoading}
                    onClick={async () => {
                      if (!deliverySettings.external_pos?.webhook_url) {
                        alert("Iltimos, avval webhook URL manzilini kiriting")
                        return
                      }
                      setTestPosLoading(true)
                      setTestPosResult(null)
                      try {
                        const res = await integrationsApi.testExternalPos({
                          webhook_url: deliverySettings.external_pos.webhook_url,
                          api_key: deliverySettings.external_pos.api_key,
                        })
                        setTestPosResult(res.message)
                      } catch (err: any) {
                        setTestPosResult(`Xatolik: ${err?.message}`)
                      } finally {
                        setTestPosLoading(false)
                      }
                    }}
                    className="rounded-2xl border-stone-200 dark:border-stone-700 text-xs font-bold h-11"
                  >
                    <span className="flex items-center justify-center gap-2">
                      <Activity className={cn("w-4 h-4", testPosLoading && "animate-spin text-amber-500")} />
                      {testPosLoading ? 'Ulanish tekshirilmoqda...' : 'Test Signali Yuborish'}
                    </span>
                  </Button>
                </div>
              </div>

              {testPosResult && (
                <div className="p-3.5 rounded-2xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-xs text-stone-700 dark:text-stone-300 font-medium">
                  {testPosResult}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold px-8 py-3 rounded-2xl shadow-soft cursor-pointer"
            >
              {saving ? 'Saqlanmoqda...' : saved ? 'Saqlandi! ✓' : 'Integratsiya Sozlamalarini Saqlash'}
            </Button>
            {saved && (
              <span className="text-sm text-stone-700 dark:text-stone-300 font-semibold animate-fade-in">
                ✓ Muvaffaqiyatli saqlandi!
              </span>
            )}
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
