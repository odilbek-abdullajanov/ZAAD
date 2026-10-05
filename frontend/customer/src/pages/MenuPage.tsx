import { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, CheckCircle2, ChevronDown, RefreshCw, X } from 'lucide-react'

import Header from '../components/Header'
import MenuItemCard from '../components/MenuItemCard'
import MenuItemSheet from '../components/MenuItemSheet'
import DailySpecials from '../components/DailySpecials'
import RestaurantHero from '../components/RestaurantHero'
import CartBar from '../components/CartBar'
import CustomerNavTabs from '../components/CustomerNavTabs'
import CategoryNav from '../components/CategoryNav'
import Spinner from '../components/Spinner'
import TelegramMenuLayout from '../components/TelegramMenuLayout'
import WaiterCallModal from '../components/WaiterCallModal'
import { isTelegramWebApp } from '../lib/telegram'
import {
  fetchGallery, fetchMenu, fetchRestaurantInfo, fetchRoomContext, fetchTableContext,
} from '../lib/api'
import { useCart } from '../lib/cart'
import { pickName, useLang } from '../lib/i18n'
import { usePushPermission } from '../lib/notifications'
import { useRestaurantTheme } from '../lib/theme'
import type { MenuItem, PlaceContext } from '../lib/types'

interface Props {
  placeType: 'table' | 'room' | 'general'
}

export default function MenuPage({ placeType }: Props) {
  const params = useParams()
  const navigate = useNavigate()
  const { lang, setLang, t } = useLang()

  const rid = params.rid as string
  const placeId = (placeType === 'table' ? params.tableId : placeType === 'room' ? params.roomId : 'online') as string

  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const infoQuery = useQuery({
    queryKey: ['info', rid],
    queryFn: () => fetchRestaurantInfo(rid),
    enabled: !!rid,
  })
  const menuQuery = useQuery({
    queryKey: ['menu', rid],
    queryFn: () => fetchMenu(rid),
    enabled: !!rid,
  })
  const galleryQuery = useQuery({
    queryKey: ['gallery', rid],
    queryFn: () => fetchGallery(rid),
    enabled: !!rid,
  })
  const contextQuery = useQuery({
    queryKey: ['context', rid, placeType, placeId],
    queryFn: () =>
      placeType === 'table'
        ? fetchTableContext(rid, placeId)
        : placeType === 'room'
        ? fetchRoomContext(rid, placeId)
        : Promise.resolve<PlaceContext>({
            place_type: 'general',
            place_id: 'online',
            place_label: 'Online / Telegram Menyu',
            status: 'available',
            has_active_session: false,
            session_id: null,
            reservation_id: null,
            reserved_customer_name: null,
            reserved_customer_phone: null,
          }),
    enabled: !!rid && (placeType === 'general' ? !!infoQuery.data : !!placeId),
    refetchInterval: (q) => (q.state.data?.status === 'dirty' ? 3000 : false),
  })

  const cart = useCart(rid, placeId)
  const push = usePushPermission()
  const { theme, layout } = useRestaurantTheme(rid)
  const [sheetItem, setSheetItem] = useState<MenuItem | null>(null)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [waiterModalOpen, setWaiterModalOpen] = useState(false)

  const goCart = () => {
    if (placeType === 'table') navigate(`/r/${rid}/t/${placeId}/cart`)
    else if (placeType === 'room') navigate(`/r/${rid}/room/${placeId}/cart`)
    else navigate(`/r/${rid}/cart`)
  }

  const dailySpecials = useMemo(() => {
    if (!menuQuery.data) return []
    const all: MenuItem[] = []
    for (const cat of menuQuery.data.categories) {
      for (const item of cat.items) {
        if (item.is_daily_special) all.push(item)
      }
    }
    return all
  }, [menuQuery.data])

  // Accordion handling
  const [accordionOpen, setAccordionOpen] = useState<Set<string>>(new Set())
  const toggleAccordion = (id: string) => {
    setAccordionOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Set active category from tabs
  const categories = menuQuery.data?.categories ?? []
  const firstCatId = categories[0]?.id
  const displayCategoryId = activeCategory ?? firstCatId

  if (infoQuery.isError || contextQuery.isError || menuQuery.isError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="max-w-sm">
          <p className="text-5xl mb-4">😕</p>
          <h2 className="text-lg font-semibold mb-2">{t('not_found_title')}</h2>
          <p className="text-sm text-gray-500">{t('not_found_text')}</p>
        </div>
      </div>
    )
  }

  if (!infoQuery.data || !menuQuery.data || !contextQuery.data) {
    return <Spinner label={t('loading')} />
  }

  const info = infoQuery.data
  const ctx = contextQuery.data
  const menu = menuQuery.data
  const cartLabel = cart.count > 0 ? t('cart_title') : ''

  // Stol tozalanmoqda holati — mehmon stol tayyor bo'lishini kutadi
  if ((placeType === 'table' || placeType === 'room') && ctx.status === 'dirty') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-stone-50 dark:bg-stone-950 font-outfit">
        <div className="max-w-sm w-full bg-white dark:bg-stone-900 border border-amber-200 dark:border-amber-900/50 rounded-3xl p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center mx-auto text-amber-600 text-3xl shadow-sm">
            🧹
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
              {ctx.place_label} {lang === 'uz' ? 'tozalanmoqda' : 'убирается'}
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              {lang === 'uz'
                ? "Hurmatli mehmon, ushbu stol hozirda tozalanish va tayyorlanish jarayonida. Ofitsiantimiz tez orada stolni siz uchun shay qiladi!"
                : 'Уважаемый гость, этот стол сейчас убирается и подготавливается. Официант скоро подготовит его для вас!'}
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => contextQuery.refetch()}
              className="w-full py-3 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-98 text-white font-bold text-xs transition shadow-md flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>{lang === 'uz' ? 'Holatni tekshirish' : 'Проверить статус'}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  const searchParams = new URLSearchParams(window.location.search)
  const isTelegram =
    placeType === 'general' ||
    isTelegramWebApp() ||
    searchParams.get('mode') === 'webapp'

  if (isTelegram) {
    return (
      <>
        <TelegramMenuLayout
          info={info}
          categories={categories}
          cart={{
            count: cart.count,
            total: cart.total,
            qtyOf: cart.qtyOf,
            add: cart.add,
            inc: cart.inc,
            dec: cart.dec,
          }}
          theme={theme}
          lang={lang}
          onLangChange={setLang}
          onItemClick={setSheetItem}
          onGoCart={goCart}
          onGoBook={() => navigate(`/r/${rid}/book`)}
          onGoMyBookings={() => navigate(`/r/${rid}/my-bookings`)}
          rid={rid}
        />
        {sheetItem && (
          <MenuItemSheet
            item={sheetItem}
            lang={lang}
            qty={cart.qtyOf(sheetItem.id)}
            onClose={() => setSheetItem(null)}
            onAdd={() => cart.add(sheetItem)}
            onInc={() => cart.inc(sheetItem.id)}
            onDec={() => cart.dec(sheetItem.id)}
          />
        )}
      </>
    )
  }

  const effectiveLayout = layout

  return (
    <div
      className="relative min-h-screen pb-32 page-enter overflow-hidden transition-colors"
      style={{
        background: 'var(--page-bg, var(--surface-card, #ffffff))'
      }}
    >
      {/* Ambient Liquid Waves / Nature Layer when selected in Theme */}
      {(theme.background_type === 'ambient_liquid' || theme.background_type === 'ambient_nature') && (
        <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
          <img
            src={`/backgrounds/${theme.background_type === 'ambient_nature' ? 'nature_hills' : 'liquid_waves'}.jpg`}
            alt="Ambient Liquid Background"
            className="w-full h-full object-cover object-center transform scale-105 filter brightness-100 contrast-105 transition-all duration-700 ease-in-out"
          />
          <div className="absolute inset-0 bg-white/20 dark:bg-black/40 backdrop-blur-[2px]" />
        </div>
      )}

      <Header
        title={info.name}
        subtitle={ctx.place_label}
        logoUrl={info.logo_url}
        lang={lang}
        onLangChange={setLang}
        layout={effectiveLayout}
        cartCount={cart.count}
        onCartClick={cart.count > 0 ? goCart : undefined}
      />

      <RestaurantHero
        info={info}
        gallery={galleryQuery.data ?? []}
        lang={lang}
        placeLabel={ctx.place_label}
        theme={theme}
        layout={effectiveLayout}
      />

      {ctx.has_active_session && ctx.reserved_customer_name && (
        <div className="mx-auto max-w-2xl px-4 mt-3">
          <div className="rounded-xl p-3 flex items-center gap-3 animate-in fade-in-up" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
            <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
            <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{t('reservation_badge', { name: ctx.reserved_customer_name })}</p>
          </div>
        </div>
      )}

      {push.shouldShowBanner && (
        <div className="mx-auto max-w-2xl px-4 mt-3">
          <div className="rounded-xl p-3 flex items-start gap-3 animate-in fade-in-up" style={{ background: 'rgba(var(--brand-rgb, 233,72,64), 0.06)', border: '1px solid rgba(var(--brand-rgb, 233,72,64), 0.15)' }}>
            <Bell className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: 'var(--brand-color, #e94840)' }} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium" style={{ color: 'var(--brand-color, #e94840)' }}>{t('notif_banner_title')}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {push.state === 'denied' ? t('notif_denied') : t('notif_banner_text')}
              </p>
              {push.state !== 'denied' && (
                <div className="flex gap-2 mt-2">
                  <button type="button" onClick={() => push.request()}
                    className="px-3 py-1.5 rounded-full text-white text-xs font-medium transition"
                    style={{ background: 'var(--brand-color, #e94840)' }}>
                    {t('notif_allow')}
                  </button>
                  <button type="button" onClick={push.dismiss}
                    className="px-3 py-1.5 rounded-full text-xs font-medium transition"
                    style={{ color: 'var(--brand-color, #e94840)' }}>
                    {t('notif_skip')}
                  </button>
                </div>
              )}
            </div>
            <button type="button" onClick={push.dismiss} className="p-1 -m-1 rounded-full transition" style={{ color: 'var(--brand-color, #e94840)' }}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {dailySpecials.length > 0 && (
        <DailySpecials
          items={dailySpecials}
          lang={lang}
          qtyOf={cart.qtyOf}
          onAdd={cart.add}
          onInc={cart.inc}
          onDec={cart.dec}
          onOpenSheet={setSheetItem}
        />
      )}

      {/* Category navigation */}
      {categories.length > 1 && effectiveLayout.categoryStyle !== 'accordion' && (
        <div className="mt-4 mx-auto max-w-2xl px-4">
          <CategoryNav
            categories={categories}
            activeId={displayCategoryId}
            onSelect={setActiveCategory}
            lang={lang}
            layout={effectiveLayout}
          />
        </div>
      )}

      {/* Menu items */}
      <main className="mx-auto max-w-2xl px-4 py-4">
        {categories.length === 0 ? (
          <p className="text-center py-16 animate-in fade-in" style={{ color: 'var(--text-secondary)' }}>{t('menu_empty')}</p>
        ) : effectiveLayout.categoryStyle === 'accordion' ? (
          // Accordion style — all categories, everyone expandable
          <div className="space-y-2">
            {categories.map((cat) => {
              const isOpen = accordionOpen.has(cat.id) || categories.length === 1
              return (
                <div key={cat.id} className="liquid-glass-card rounded-2xl overflow-hidden shadow-sm">
                  <button
                    type="button"
                    onClick={() => toggleAccordion(cat.id)}
                    className="cat-header w-full flex items-center justify-between p-4 font-extrabold text-sm"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span>{pickName(cat, lang)}</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} style={{ color: 'var(--text-tertiary)' }} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4">
                      <div className={`grid ${effectiveLayout.cardStyle === 'horizontal' ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                        {cat.items.map((item, i) => (
                          <MenuItemCard
                            key={item.id}
                            item={item}
                            lang={lang}
                            qty={cart.qtyOf(item.id)}
                            onAdd={() => cart.add(item)}
                            onInc={() => cart.inc(item.id)}
                            onDec={() => cart.dec(item.id)}
                            onOpenSheet={() => setSheetItem(item)}
                            rating={item.rating_count > 0 ? { avg: Number(item.rating_avg), count: item.rating_count } : null}
                            layout={effectiveLayout}
                            index={i}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          // Tab/Pill/Scroll-based — show only active category
          <>
            {categories
              .filter((cat) => cat.id === displayCategoryId)
              .map((cat) => (
                <section key={cat.id} className="mb-6">
                  <h2 className="text-lg font-black tracking-tight mb-3 px-1 animate-in fade-in-up text-slate-900 drop-shadow-sm">{pickName(cat, lang)}</h2>
                  <div className={`grid ${effectiveLayout.cardStyle === 'horizontal' ? 'grid-cols-1' : 'grid-cols-2'} gap-3.5`}>
                    {cat.items.map((item, i) => (
                      <MenuItemCard
                        key={item.id}
                        item={item}
                        lang={lang}
                        qty={cart.qtyOf(item.id)}
                        onAdd={() => cart.add(item)}
                        onInc={() => cart.inc(item.id)}
                        onDec={() => cart.dec(item.id)}
                        onOpenSheet={() => setSheetItem(item)}
                        rating={item.rating_count > 0 ? { avg: Number(item.rating_avg), count: item.rating_count } : null}
                        layout={effectiveLayout}
                        index={i}
                      />
                    ))}
                  </div>
                </section>
              ))}
          </>
        )}
      </main>

      <MenuItemSheet
        item={sheetItem}
        lang={lang}
        qty={sheetItem ? cart.qtyOf(sheetItem.id) : 0}
        onClose={() => setSheetItem(null)}
        onAdd={() => sheetItem && cart.add(sheetItem)}
        onInc={() => sheetItem && cart.inc(sheetItem.id)}
        onDec={() => sheetItem && cart.dec(sheetItem.id)}
      />

      <CartBar
        count={cart.count}
        total={cart.total}
        label={cartLabel}
        onClick={goCart}
        layout={effectiveLayout}
      />

      {/* Floating Waiter Call Button for Table / Room */}
      {(placeType === 'table' || placeType === 'room') && (
        <button
          type="button"
          onClick={() => setWaiterModalOpen(true)}
          className="fixed bottom-24 right-4 z-40 px-4 py-2.5 rounded-full bg-white/95 dark:bg-[#1E1B18]/95 border border-[#FFB7B2]/70 shadow-2xl text-[#292524] dark:text-[#FFB7B2] font-bold text-xs flex items-center gap-2 backdrop-blur-xl active:scale-95 transition-all hover:shadow-soft-lg animate-in fade-in"
        >
          <Bell className="w-4 h-4 text-[#FF857F] animate-bounce" />
          <span>{lang === 'uz' ? 'Ofitsiant / Hisob' : 'Официант / Счет'}</span>
        </button>
      )}

      <WaiterCallModal
        open={waiterModalOpen}
        onClose={() => setWaiterModalOpen(false)}
        restaurantId={rid}
        placeType={placeType}
        placeId={placeId}
        placeLabel={contextQuery.data?.place_label}
        lang={lang}
      />
    </div>
  )
}
