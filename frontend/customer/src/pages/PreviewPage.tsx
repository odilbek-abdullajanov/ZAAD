import { useState, useEffect, useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  UtensilsCrossed,
  Bell,
  Receipt,
  Search,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react'

import RestaurantHero from '../components/RestaurantHero'
import MenuItemCard from '../components/MenuItemCard'
import Header from '../components/Header'
import TelegramMenuLayout from '../components/TelegramMenuLayout'
import { fetchGallery, fetchMenu, fetchRestaurantInfo } from '../lib/api'
import type { MenuItem, MenuCategory } from '../lib/types'
import { pickName, useLang } from '../lib/i18n'
import { useRestaurantTheme } from '../lib/theme'

// Realistic Mock Data for Table QR Dining Preview
const MOCK_CATEGORIES: MenuCategory[] = [
  {
    id: 'cat-1',
    name_uz: '🍲 Milliy Issiq Taomlar',
    name_ru: '🍲 Национальные Горячие Блюда',
    sort_order: 1,
    items: [
      {
        id: 'item-101',
        category_id: 'cat-1',
        name_uz: 'Toshkent To‘y Oshi',
        name_ru: 'Ташкентский Свадебный Плов',
        price: '45000',
        description_uz: 'Devzira guruch, barra go‘sht, noxat, kishmish va bedana tuxumi',
        description_ru: 'Рис девзира, отборное мясо, нут, изюм и перепелиное яйцо',
        image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=80',
        is_daily_special: true,
        prep_minutes: 10,
        rating_avg: '4.9',
        rating_count: 28,
      },
      {
        id: 'item-102',
        category_id: 'cat-1',
        name_uz: 'Qozon Kabob (Qo‘zichoq)',
        name_ru: 'Казан Кебаб из баранины',
        price: '65000',
        description_uz: 'Qovurilgan qarsildoq kartoshka va yumshoq qo‘zichoq go‘shti',
        description_ru: 'Хрустящий картофель и нежнейшая баранина',
        image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
        is_daily_special: false,
        prep_minutes: 25,
        rating_avg: '5.0',
        rating_count: 34,
      },
      {
        id: 'item-103',
        category_id: 'cat-1',
        name_uz: 'Manti (Go‘shtli, 4 dona)',
        name_ru: 'Манты с мясом (4 шт)',
        price: '38000',
        description_uz: 'Yupqa xamir, mayin mol go‘shti va qatiq sousi bilan',
        description_ru: 'Тонкое тесто, сочная говядина со сметаной',
        image_url: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&auto=format&fit=crop&q=80',
        is_daily_special: false,
        prep_minutes: 15,
        rating_avg: '4.8',
        rating_count: 22,
      },
    ],
  },
  {
    id: 'cat-2',
    name_uz: '🥗 Yangi Salatlar',
    name_ru: '🥗 Свежие Салаты',
    sort_order: 2,
    items: [
      {
        id: 'item-201',
        category_id: 'cat-2',
        name_uz: 'Achchiq-chuchuk',
        name_ru: 'Ачичук',
        price: '18000',
        description_uz: 'Yangi pomidor, shirin piyoz, qalampir va rayhon',
        description_ru: 'Свежие помидоры, сладкий лук и зелень',
        image_url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
        is_daily_special: false,
        prep_minutes: 5,
        rating_avg: '4.8',
        rating_count: 15,
      },
      {
        id: 'item-202',
        category_id: 'cat-2',
        name_uz: 'Mujskoy Kapriz',
        name_ru: 'Мужской Каприз',
        price: '38000',
        description_uz: 'Mol tili, dudlangan go‘sht, pishloq, mayonez',
        description_ru: 'Язык говяжий, копченое мясо, сыр, майонез',
        image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&auto=format&fit=crop&q=80',
        is_daily_special: false,
        prep_minutes: 10,
        rating_avg: '4.9',
        rating_count: 19,
      },
    ],
  },
  {
    id: 'cat-3',
    name_uz: '☕ Ichimliklar va Choy',
    name_ru: '☕ Напитки и Чай',
    sort_order: 3,
    items: [
      {
        id: 'item-301',
        category_id: 'cat-3',
        name_uz: 'Limonli Ko‘k Choy',
        name_ru: 'Зеленый Чай с лимоном',
        price: '12000',
        description_uz: 'Maxsus ko‘k choy, yangi limon va asal bilan',
        description_ru: 'Зеленый чай со свежим лимоном',
        image_url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=80',
        is_daily_special: false,
        prep_minutes: 5,
        rating_avg: '4.9',
        rating_count: 42,
      },
      {
        id: 'item-302',
        category_id: 'cat-3',
        name_uz: 'Yalpizli Moxito',
        name_ru: 'Освежающий Мохито',
        price: '24000',
        description_uz: 'Laym, yalpiz, gazlangan muzdek suv',
        description_ru: 'Лайм, мята, освежающий лимонад со льдом',
        image_url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500&auto=format&fit=crop&q=80',
        is_daily_special: false,
        prep_minutes: 5,
        rating_avg: '4.7',
        rating_count: 16,
      },
    ],
  },
]

export default function PreviewPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const { lang, setLang } = useLang()
  const rid = (params.rid || 'demo') as string

  const [previewMode, setPreviewMode] = useState<'table' | 'webapp'>(
    (searchParams.get('mode') as 'table' | 'webapp') || 'table'
  )
  const [mockCart, setMockCart] = useState<Record<string, number>>({})
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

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

  // ─────────────────────────────────────────────────────────
  // 1. TELEGRAM WEBAPP PREVIEW MODE
  // ─────────────────────────────────────────────────────────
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

  // ─────────────────────────────────────────────────────────
  // 2. REAL OSHXONA / STOL QR PREVIEW MODE (DINE-IN)
  // ─────────────────────────────────────────────────────────
  const selectedCatId = activeCategoryId || categories[0]?.id

  return (
    <div
      className="min-h-screen pb-28 page-enter transition-colors select-none relative"
      style={{ background: 'var(--page-bg, #fbfbfb)' }}
    >
      {/* Top Banner indicating Table Mode */}
      <div className="bg-emerald-600 text-white text-[11px] text-center py-1.5 font-bold flex items-center justify-center gap-1.5 px-3 shadow-sm">
        <UtensilsCrossed className="w-3.5 h-3.5" />
        <span>🍽️ Oshxona / Stol QR Menyusi ko'rinishi</span>
      </div>

      {/* Dine-in quick action bar (Ofitsiant chaqirish / Hisob so'rash) */}
      <div className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200/70 dark:border-emerald-900/40 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Stol #4 • Asosiy Zal</span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => alert("Ofitsiant chaqirildi! (Preview)")}
            className="px-2.5 py-1 rounded-xl bg-white dark:bg-stone-800 border border-emerald-300 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] flex items-center gap-1 shadow-sm active:scale-95 transition-all"
          >
            <Bell className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ofitsiant</span>
          </button>
          <button
            type="button"
            onClick={() => alert("Hisob so'raldi! (Preview)")}
            className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-sm active:scale-95 transition-all"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Hisob</span>
          </button>
        </div>
      </div>

      {/* Restaurant Header */}
      <Header
        title={info.name}
        subtitle="Stol #4 • Asosiy Zal"
        logoUrl={info.logo_url}
        lang={lang}
        onLangChange={setLang}
        layout={layout}
        cartCount={cartHelper.count}
      />

      {/* Restaurant Hero */}
      <RestaurantHero
        info={info}
        gallery={galleryQuery.data ?? []}
        lang={lang}
        placeLabel="Stol #4"
        theme={theme}
        layout={layout}
      />

      {/* Quick Search bar */}
      <div className="px-4 pt-3 pb-1 max-w-2xl mx-auto">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={lang === 'ru' ? 'Поиск блюд...' : 'Taomlarni qidirish...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-2xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-stone-800 dark:text-stone-100 placeholder-stone-400"
          />
        </div>
      </div>

      {/* Category Navigation Pills (Sticky) */}
      <div className="sticky top-0 z-20 px-3 py-2.5 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-y border-stone-200/80 dark:border-stone-800 flex gap-2 overflow-x-auto no-scrollbar shadow-xs">
        {categories.map((cat) => {
          const isActive = selectedCatId === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategoryId(cat.id)
                const el = document.getElementById(`cat-sec-${cat.id}`)
                if (el) el.scrollIntoView({ behavior: 'smooth' })
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 border ${
                isActive
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm scale-[1.02]'
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:border-emerald-300'
              }`}
            >
              {pickName(cat, lang)}
            </button>
          )
        })}
      </div>

      {/* Categories & Dishes List */}
      <main className="mx-auto max-w-2xl px-4 py-4 space-y-6">
        {categories
          .filter((cat) => !searchQuery || cat.items.some((it) => pickName(it, lang).toLowerCase().includes(searchQuery.toLowerCase())))
          .map((cat) => {
            const filteredItems = cat.items.filter(
              (it) => !searchQuery || pickName(it, lang).toLowerCase().includes(searchQuery.toLowerCase())
            )
            if (filteredItems.length === 0) return null

            return (
              <section key={cat.id} id={`cat-sec-${cat.id}`} className="space-y-3">
                <h2 className="text-base font-extrabold px-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  {pickName(cat, lang)}
                </h2>
                <div
                  className={`grid ${
                    layout.cardStyle === 'horizontal' ? 'grid-cols-1' : 'grid-cols-2'
                  } gap-3`}
                >
                  {filteredItems.map((item: MenuItem, i: number) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      lang={lang}
                      qty={cartHelper.qtyOf(item.id)}
                      onAdd={() => cartHelper.add(item)}
                      onInc={() => cartHelper.inc(item.id)}
                      onDec={() => cartHelper.dec(item.id)}
                      layout={layout}
                      index={i}
                    />
                  ))}
                </div>
              </section>
            )
          })}
      </main>

      {/* Floating Bottom Cart Checkout Bar */}
      {cartHelper.count > 0 && (
        <div className="fixed bottom-3 left-3 right-3 z-40 max-w-md mx-auto animate-in slide-in-from-bottom-4">
          <button
            type="button"
            onClick={() => alert(`Savat: ${cartHelper.count} ta taom, ${cartHelper.total.toLocaleString()} so'm (Preview)`)}
            className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xl flex items-center justify-between transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center text-xs font-black">
                {cartHelper.count}
              </span>
              <span className="text-xs font-semibold">
                {cartHelper.total.toLocaleString()} so'm
              </span>
            </div>
            <span className="text-xs flex items-center gap-1 font-extrabold">
              Buyurtma berish ➔
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
