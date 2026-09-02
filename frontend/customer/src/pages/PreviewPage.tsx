import { useState, useEffect, useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Sparkles, Calendar, UtensilsCrossed, BookmarkCheck, Wind, Tv, Gamepad2, Mic, CreditCard, Gift, Users, Clock, Bell, Receipt } from 'lucide-react'

import RestaurantHero from '../components/RestaurantHero'
import MenuItemCard from '../components/MenuItemCard'
import Header from '../components/Header'
import TelegramMenuLayout from '../components/TelegramMenuLayout'
import { fetchGallery, fetchMenu, fetchRestaurantInfo } from '../lib/api'
import type { MenuItem, MenuCategory } from '../lib/types'
import { pickName, useLang } from '../lib/i18n'
import { useRestaurantTheme } from '../lib/theme'

// Rich Mock Data for Preview if restaurant has no items yet or during API load
const MOCK_CATEGORIES: MenuCategory[] = [
  {
    id: 'cat-1',
    name_uz: '👑 Tayyor Set Dasturxon',
    name_ru: '👑 Готовые Сеты к Столу',
    sort_order: 1,
    items: [
      {
        id: 'item-101',
        category_id: 'cat-1',
        name_uz: 'Ziyofat Seti (6-8 kishilik)',
        name_ru: 'Сет Банкет (6-8 чел)',
        price: '480000',
        description_uz: 'Osh, Qozon kabob, Achchiq-chuchuk, Tandir non, Ko‘k choy',
        description_ru: 'Плов, Казан кебаб, Ачичук, Лепешка, Чай',
        image_url: null,
        is_daily_special: true,
        prep_minutes: 20,
        rating_avg: '5.0',
        rating_count: 12,
      },
      {
        id: 'item-102',
        category_id: 'cat-1',
        name_uz: 'Oila Davrasida Seti (4 kishilik)',
        name_ru: 'Семейный Сет (4 чел)',
        price: '320000',
        description_uz: 'Qovurma lag‘mon, Shashlik assorti, Olivye salat, Yangi non, Choy',
        description_ru: 'Лагман, Шашлык ассорти, Оливье, Лепешка, Чай',
        image_url: null,
        is_daily_special: false,
        prep_minutes: 15,
        rating_avg: '4.9',
        rating_count: 8,
      },
    ],
  },
  {
    id: 'cat-2',
    name_uz: '🍲 Milliy Issiq Taomlar',
    name_ru: '🍲 Национальные Блюда',
    sort_order: 2,
    items: [
      {
        id: 'item-201',
        category_id: 'cat-2',
        name_uz: 'Toshkent To‘y Oshi',
        name_ru: 'Ташкентский Свадебный Плов',
        price: '45000',
        description_uz: 'Devzira guruch, barra go‘sht, noxat, kishmish va bedana tuxumi',
        description_ru: 'Рис девзира, отборное мясо, нут, изюм и перепелиное яйцо',
        image_url: null,
        is_daily_special: false,
        prep_minutes: 10,
        rating_avg: '4.8',
        rating_count: 25,
      },
      {
        id: 'item-202',
        category_id: 'cat-2',
        name_uz: 'Qozon Kabob (Qo‘zichoq)',
        name_ru: 'Казан Кебаб из баранины',
        price: '65000',
        description_uz: 'Qovurilgan qarsildoq kartoshka va yumshoq qo‘zichoq go‘shti',
        description_ru: 'Хрустящий картофель и нежнейшая баранина',
        image_url: null,
        is_daily_special: false,
        prep_minutes: 25,
        rating_avg: '4.9',
        rating_count: 19,
      },
    ],
  },
]

export default function PreviewPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const { lang, setLang, t } = useLang()
  const rid = (params.rid || 'demo') as string

  const [previewMode, setPreviewMode] = useState<'table' | 'webapp'>(
    (searchParams.get('mode') as 'table' | 'webapp') || 'table'
  )
  const [mockCart, setMockCart] = useState<Record<string, number>>({})

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data && typeof e.data === 'object') {
        if (e.data.mode) {
          setPreviewMode(e.data.mode)
        }
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  const [previewTab, setPreviewTab] = useState<'menu' | 'book' | 'my-bookings'>('menu')
  const { theme, layout } = useRestaurantTheme(rid)

  const infoQuery = useQuery({
    queryKey: ['info', rid],
    queryFn: () => fetchRestaurantInfo(rid),
    enabled: !!rid && rid !== 'demo',
    retry: 1,
  })

  const menuQuery = useQuery({
    queryKey: ['menu', rid],
    queryFn: () => fetchMenu(rid),
    enabled: !!rid && rid !== 'demo',
    retry: 1,
  })

  const galleryQuery = useQuery({
    queryKey: ['gallery', rid],
    queryFn: () => fetchGallery(rid),
    enabled: !!rid && rid !== 'demo',
    retry: 1,
  })

  const info = infoQuery.data || {
    id: rid,
    name: 'ZAAD Restaurant & Lounge',
    description: 'Shinam muhit va tansiq taomlar maskani',
    logo_url: null,
    address: 'Amir Temur ko‘chasi, 45',
    phone: '+998 71 200 00 00',
    working_hours_open: '10:00',
    working_hours_close: '23:00',
    default_language: 'uz',
  }

  const rawCategories = menuQuery.data?.categories
  const categories = rawCategories && rawCategories.length > 0 ? rawCategories : MOCK_CATEGORIES

  const allItems = useMemo(() => {
    const list: MenuItem[] = []
    for (const cat of categories) {
      for (const item of cat.items) {
        list.push(item)
      }
    }
    return list
  }, [categories])

  const mockCartCount = Object.values(mockCart).reduce((a, b) => a + b, 0)
  const mockCartTotal = allItems.reduce(
    (sum, item) => sum + (mockCart[item.id] || 0) * Number(item.price || 0),
    0
  )

  const cartHelper = {
    count: mockCartCount,
    total: mockCartTotal,
    qtyOf: (id: string) => mockCart[id] || 0,
    add: (item: MenuItem) =>
      setMockCart((p) => ({ ...p, [item.id]: (p[item.id] || 0) + 1 })),
    inc: (id: string) =>
      setMockCart((p) => ({ ...p, [id]: (p[id] || 0) + 1 })),
    dec: (id: string) =>
      setMockCart((p) => {
        const next = { ...p }
        if ((next[id] || 0) <= 1) delete next[id]
        else next[id] -= 1
        return next
      }),
  }

  // If in webapp preview mode, render dedicated Telegram WebApp Layout!
  if (previewMode === 'webapp') {
    return (
      <div className="min-h-screen">
        <div className="bg-sky-500 text-white text-[11px] text-center py-1 font-bold flex items-center justify-center gap-1.5 px-3">
          <span>📱 Telegram Bot WebApp ko'rinishi</span>
        </div>
        <TelegramMenuLayout
          info={info}
          categories={categories}
          cart={cartHelper}
          theme={theme}
          lang={lang}
          onLangChange={setLang}
          onGoCart={() => alert(lang === 'ru' ? 'Переход в корзину (Предпросмотр)' : "Savat sahifasi (Preview)")}
          onGoBook={() => alert(lang === 'ru' ? 'Бронирование стола (Предпросмотр)' : "Stol band qilish (Preview)")}
          onGoMyBookings={() => alert(lang === 'ru' ? 'Мои заказы (Предпросмотр)' : "Mening buyurtmalarim (Preview)")}
          rid={rid}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-24 page-enter transition-colors select-none" style={{ background: 'var(--page-bg, #fafafa)' }}>
      
      {/* Top Banner */}
      <div className="bg-emerald-600 text-white text-[11px] text-center py-1 font-bold flex items-center justify-center gap-1.5 px-3">
        <UtensilsCrossed className="w-3 h-3" />
        <span>🍽️ Oshxona / Stol QR Menyusi ko'rinishi (Stol #4)</span>
      </div>

      {/* Dine-in quick action bar (Ofitsiant / Hisob) */}
      <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200/60 dark:border-emerald-900/40 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Stol #4 • Asosiy Zal</span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => alert("Ofitsiant chaqirildi! (Preview)")}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-stone-800 border border-emerald-300 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] flex items-center gap-1 shadow-sm"
          >
            <Bell className="w-3 h-3" />
            <span>Ofitsiant</span>
          </button>
          <button
            type="button"
            onClick={() => alert("Hisob so'raldi! (Preview)")}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] flex items-center gap-1 shadow-sm"
          >
            <Receipt className="w-3 h-3" />
            <span>Hisob</span>
          </button>
        </div>
      </div>

      {/* Header */}
      <Header
        title={info.name}
        subtitle="Telegram WebApp & Onlayn Menyu"
        logoUrl={info.logo_url}
        lang={lang}
        onLangChange={setLang}
        layout={layout}
      />

      {/* Telegram WebApp 3 Tabs Navigation Bar */}
      <div className="sticky top-0 z-30 px-3 py-2 bg-stone-900/90 backdrop-blur-xl border-b border-stone-800">
        <div className="max-w-md mx-auto grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-stone-950/80 border border-stone-800/80 shadow-inner">
          <button
            type="button"
            onClick={() => setPreviewTab('book')}
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-all ${
              previewTab === 'book'
                ? 'bg-brand-500 text-white shadow-soft scale-[1.02]'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/5'
            }`}
            style={
              previewTab === 'book'
                ? { background: 'var(--brand-color, #FF857F)', color: 'var(--brand-contrast-text, #ffffff)' }
                : {}
            }
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? 'Бронь' : 'Bron qilish'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewTab('menu')}
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-all ${
              previewTab === 'menu'
                ? 'bg-brand-500 text-white shadow-soft scale-[1.02]'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/5'
            }`}
            style={
              previewTab === 'menu'
                ? { background: 'var(--brand-color, #FF857F)', color: 'var(--brand-contrast-text, #ffffff)' }
                : {}
            }
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? 'Меню' : 'Menyu'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewTab('my-bookings')}
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-all ${
              previewTab === 'my-bookings'
                ? 'bg-brand-500 text-white shadow-soft scale-[1.02]'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/5'
            }`}
            style={
              previewTab === 'my-bookings'
                ? { background: 'var(--brand-color, #FF857F)', color: 'var(--brand-contrast-text, #ffffff)' }
                : {}
            }
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? 'Мои брони' : 'Bronlarim'}</span>
          </button>
        </div>
      </div>

      {/* ─── TAB 1: MENU PREVIEW ─── */}
      {previewTab === 'menu' && (
        <div className="animate-in fade-in duration-200">
          <RestaurantHero
            info={info}
            gallery={galleryQuery.data ?? []}
            lang={lang}
            placeLabel="Onlayn Dasturxon"
            theme={theme}
            layout={layout}
          />

          <main className="mx-auto max-w-2xl px-4 py-4 space-y-6">
            {categories.map((cat) => (
              <section key={cat.id} className="space-y-3">
                <h2 className="text-base font-extrabold px-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  {pickName(cat, lang)}
                </h2>
                <div
                  className={`grid ${
                    layout.cardStyle === 'horizontal' ? 'grid-cols-1' : 'grid-cols-2'
                  } gap-3`}
                >
                  {cat.items.map((item: MenuItem, i: number) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      lang={lang}
                      qty={0}
                      onAdd={() => {}}
                      onInc={() => {}}
                      onDec={() => {}}
                      layout={layout}
                      index={i}
                    />
                  ))}
                </div>
              </section>
            ))}
          </main>
        </div>
      )}

      {/* ─── TAB 2: BOOKING PREVIEW ─── */}
      {previewTab === 'book' && (
        <div className="max-w-xl mx-auto px-4 py-5 space-y-5 animate-in fade-in duration-200">
          <div className="p-4 bg-stone-900 border border-stone-800 rounded-3xl space-y-3 text-stone-100">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-white">🏢 VIP Xonalar (Jonli namuna)</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-400">
                12 kishilik
              </span>
            </div>
            <p className="text-xs text-stone-400">
              Shinam yumshoq mebellar, sokinlik va maxsus xizmat.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-stone-800">
              <span className="text-[10px] px-2 py-1 rounded-lg bg-stone-800 text-stone-300 flex items-center gap-1">
                <Wind className="w-3 h-3 text-cyan-400" /> Konditsioner
              </span>
              <span className="text-[10px] px-2 py-1 rounded-lg bg-stone-800 text-stone-300 flex items-center gap-1">
                <Tv className="w-3 h-3 text-amber-400" /> Smart TV
              </span>
              <span className="text-[10px] px-2 py-1 rounded-lg bg-stone-800 text-stone-300 flex items-center gap-1">
                <Gamepad2 className="w-3 h-3 text-purple-400" /> PS5
              </span>
              <span className="text-[10px] px-2 py-1 rounded-lg bg-stone-800 text-stone-300 flex items-center gap-1">
                <Mic className="w-3 h-3 text-rose-400" /> Karaoke
              </span>
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-stone-900 to-stone-900/80 border border-stone-800 rounded-3xl space-y-2 text-stone-100">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-300">
              <CreditCard className="w-4 h-4 text-brand-400" />
              <span>Depozit Karta Ma'lumotlari</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stone-950 border border-stone-800 rounded-2xl">
              <div>
                <span className="text-[10px] text-stone-400 block">Karta raqami:</span>
                <span className="text-xs font-mono font-bold text-white">8600 •••• •••• 1234</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-stone-400 block">Karta egasi:</span>
                <span className="text-xs font-bold text-stone-300">A. B.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 3: MY BOOKINGS PREVIEW ─── */}
      {previewTab === 'my-bookings' && (
        <div className="max-w-xl mx-auto px-4 py-5 space-y-4 animate-in fade-in duration-200">
          <div className="p-4 bg-stone-900 border border-stone-800 rounded-3xl space-y-3 text-stone-100">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono text-stone-500 block">Bron #A81B09F2</span>
                <h3 className="font-extrabold text-sm text-white mt-0.5">🏢 VIP Xona: Samarqand</h3>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold">
                ✅ Tasdiqlandi
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 p-2.5 bg-stone-950 border border-stone-800 rounded-xl text-xs text-stone-300">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-400" />
                <span>Bugun</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-brand-400" />
                <span>19:00</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-brand-400" />
                <span>6 kishi</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-brand-400" />
                <span>Ziyofat Seti</span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
