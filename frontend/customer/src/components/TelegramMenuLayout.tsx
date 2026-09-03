import React, { useState, useMemo, useRef } from 'react'
import {
  Search,
  X,
  Plus,
  Minus,
  Info,
  Clock,
  MapPin,
  Phone,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  UtensilsCrossed,
  Calendar,
  BookmarkCheck,
} from 'lucide-react'
import type { Lang, MenuCategory, MenuItem, RestaurantInfo, RestaurantTheme } from '../lib/types'
import { pickName } from '../lib/i18n'
import { triggerHaptic } from '../lib/telegram'

interface Props {
  info: RestaurantInfo
  categories: MenuCategory[]
  cart: {
    count: number
    total: number
    qtyOf: (id: string) => number
    add: (item: MenuItem) => void
    inc: (id: string) => void
    dec: (id: string) => void
  }
  theme: RestaurantTheme
  lang: Lang
  onLangChange: (l: Lang) => void
  onItemClick?: (item: MenuItem) => void
  onGoCart: () => void
  onGoBook: () => void
  onGoMyBookings: () => void
  rid: string
}

function formatPrice(num: number | string): string {
  const n = typeof num === 'string' ? parseFloat(num) : num
  if (isNaN(n)) return '0'
  return Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ')
}

export default function TelegramMenuLayout({
  info,
  categories,
  cart,
  theme,
  lang,
  onLangChange,
  onItemClick,
  onGoCart,
  onGoBook,
  onGoMyBookings,
  rid,
}: Props) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCatId, setSelectedCatId] = useState<string>('all')
  const [showInfoModal, setShowInfoModal] = useState(false)
  const categoryBarRef = useRef<HTMLDivElement>(null)

  // Style modes
  const cardStyle = theme.webapp_card_style || 'grid' // 'grid' | 'expanded' | 'horizontal'
  const primaryColor = theme.webapp_primary_color || 'var(--brand-color, #0088cc)'
  const accentColor = theme.webapp_accent_color || 'var(--brand-accent, #10b981)'

  // Flattened all items for instant live search
  const allItems = useMemo(() => {
    const list: MenuItem[] = []
    for (const cat of categories) {
      for (const item of cat.items) {
        list.push(item)
      }
    }
    return list
  }, [categories])

  // Daily specials
  const dailySpecials = useMemo(() => {
    return allItems.filter((it) => it.is_daily_special)
  }, [allItems])

  // Filtered items based on search query or selected category
  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) {
      if (selectedCatId === 'all') {
        return categories
      }
      return categories.filter((c) => c.id === selectedCatId)
    }

    // Search active: filter items inside each category
    const result: MenuCategory[] = []
    for (const cat of categories) {
      const matchedItems = cat.items.filter((it) => {
        const nameUz = (it.name_uz || '').toLowerCase()
        const nameRu = (it.name_ru || '').toLowerCase()
        const descUz = (it.description_uz || '').toLowerCase()
        const descRu = (it.description_ru || '').toLowerCase()
        return (
          nameUz.includes(query) ||
          nameRu.includes(query) ||
          descUz.includes(query) ||
          descRu.includes(query)
        )
      })
      if (matchedItems.length > 0) {
        result.push({
          ...cat,
          items: matchedItems,
        })
      }
    }
    return result
  }, [categories, searchQuery, selectedCatId])

  const totalFilteredCount = useMemo(() => {
    return filteredCategories.reduce((acc, cat) => acc + cat.items.length, 0)
  }, [filteredCategories])

  const handleAdd = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation()
    triggerHaptic('light')
    cart.add(item)
  }

  const handleInc = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation()
    triggerHaptic('light')
    cart.inc(item.id)
  }

  const handleDec = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation()
    triggerHaptic('light')
    cart.dec(item.id)
  }

  // Check if open now based on working hours
  const isOpen = useMemo(() => {
    if (!info.working_hours_open || !info.working_hours_close) return true
    try {
      const now = new Date()
      const currentMin = now.getHours() * 60 + now.getMinutes()
      const [openH, openM] = info.working_hours_open.split(':').map(Number)
      const [closeH, closeM] = info.working_hours_close.split(':').map(Number)
      const openMin = openH * 60 + (openM || 0)
      const closeMin = closeH * 60 + (closeM || 0)
      if (closeMin > openMin) {
        return currentMin >= openMin && currentMin <= closeMin
      } else {
        // Over midnight
        return currentMin >= openMin || currentMin <= closeMin
      }
    } catch {
      return true
    }
  }, [info.working_hours_open, info.working_hours_close])

  return (
    <div className="min-h-screen pb-36 font-sans text-stone-900 dark:text-stone-100 bg-[#f8fafc] dark:bg-[#0f172a] select-none transition-colors">
      {/* ─── 1. TOP STICKY TELEGRAM HEADER ─── */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl border-b border-stone-200/80 dark:border-stone-800 shadow-sm transition-colors">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Avatar + Title + Status */}
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 p-0.5 shrink-0 shadow-sm flex items-center justify-center overflow-hidden">
                {info.logo_url ? (
                  <img
                    src={info.logo_url}
                    alt={info.name}
                    className="w-full h-full object-cover rounded-[14px]"
                  />
                ) : (
                  <UtensilsCrossed className="w-5 h-5 text-white" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-sm font-bold truncate leading-tight tracking-tight text-stone-900 dark:text-white">
                  {info.name}
                </h1>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="relative flex h-2 w-2">
                    {isOpen && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    )}
                    <span
                      className={`relative inline-flex rounded-full h-2 w-2 ${
                        isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                  </span>
                  <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 truncate">
                    {isOpen
                      ? lang === 'ru'
                        ? 'Открыто'
                        : 'Ochiq'
                      : lang === 'ru'
                      ? 'Закрыто'
                      : 'Yopiq'}
                    {info.working_hours_open && info.working_hours_close
                      ? ` • ${info.working_hours_open}-${info.working_hours_close}`
                      : ''}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Language Switcher & Restaurant Info Modal Trigger */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onLangChange(lang === 'uz' ? 'ru' : 'uz')}
                className="px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-stone-800 text-[11px] font-bold text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 active:scale-95 transition-all"
              >
                {lang === 'uz' ? '🇷🇺 RU' : '🇺🇿 UZ'}
              </button>
              <button
                type="button"
                onClick={() => setShowInfoModal(true)}
                className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:text-sky-500 active:scale-95 transition-all"
                title={lang === 'ru' ? 'О ресторане' : 'Restoran haqida'}
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ─── 2. INSTANT SEARCH BAR ─── */}
          {theme.webapp_show_search !== false && (
            <div className="mt-3 relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'ru'
                    ? 'Поиск блюд и напитков...'
                    : 'Taom yoki ichimlik qidirish...'
                }
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-stone-100/80 dark:bg-stone-800/80 border border-stone-200/80 dark:border-stone-700 text-xs text-stone-900 dark:text-white placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* ─── 3. HORIZONTAL STICKY CATEGORY PILLS ─── */}
          {!searchQuery && categories.length > 1 && (
            <div
              ref={categoryBarRef}
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5 pb-0.5 -mx-1 px-1 scroll-smooth"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedCatId('all')
                  triggerHaptic('light')
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                  selectedCatId === 'all'
                    ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/30'
                    : 'bg-stone-100 dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                }`}
                style={
                  selectedCatId === 'all' && primaryColor
                    ? { background: primaryColor }
                    : {}
                }
              >
                🔥 {lang === 'ru' ? 'Все блюда' : 'Barchasi'}
              </button>

              {categories.map((cat) => {
                const isSelected = selectedCatId === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCatId(cat.id)
                      triggerHaptic('light')
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                      isSelected
                        ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/30'
                        : 'bg-stone-100 dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                    }`}
                    style={
                      isSelected && primaryColor
                        ? { background: primaryColor }
                        : {}
                    }
                  >
                    <span>{pickName(cat, lang)}</span>
                    <span className="ml-1 opacity-70 text-[10px]">
                      ({cat.items.length})
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </header>

      {/* ─── 4. MAIN CONTENT AREA ─── */}
      <main className="max-w-md mx-auto px-4 pt-3.5 space-y-5">
        {/* Quick Stol & Dasturxon Bron Banner */}
        {!searchQuery && (
          <div
            onClick={() => {
              triggerHaptic('medium')
              onGoBook()
            }}
            className="p-4 rounded-3xl bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-sky-500/20 border border-amber-500/40 dark:border-amber-500/30 shadow-soft cursor-pointer active:scale-[0.99] transition-all relative overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white uppercase tracking-wider">
                    Aqlli Tizim
                  </span>
                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    ⚡ Stol & Dasturxon Bron Qilish
                  </span>
                </div>
                <h3 className="text-sm font-black text-stone-900 dark:text-white leading-snug">
                  Stol band qilib, taomlarni oldindan tanlang
                </h3>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-tight">
                  "Borganimda tayyor bo‘lsin" rejimi bilan kutmasdan ovqatlaning
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-soft animate-pulse">
                <Calendar className="w-5 h-5" />
              </div>
            </div>
          </div>
        )}
        {/* Search Query Header (if active) */}
        {searchQuery && (
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 px-1">
            <span>
              {lang === 'ru'
                ? `Найдено ${totalFilteredCount} блюд:`
                : `${totalFilteredCount} ta taom topildi:`}
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-sky-500 hover:underline font-medium"
            >
              {lang === 'ru' ? 'Сбросить' : 'Tozalash'}
            </button>
          </div>
        )}

        {/* Daily Specials Carousel (if enabled & not searching) */}
        {!searchQuery &&
          theme.webapp_show_specials !== false &&
          dailySpecials.length > 0 &&
          selectedCatId === 'all' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 px-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ru' ? '⭐ Рекомендации Шефа' : '⭐ Bugungi Tavsiyalar'}
                </span>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-2">
                {dailySpecials.map((item) => {
                  const qty = cart.qtyOf(item.id)
                  return (
                    <div
                      key={item.id}
                      onClick={() => onItemClick && onItemClick(item)}
                      className="w-48 shrink-0 p-2.5 rounded-2xl bg-white dark:bg-stone-800/90 border border-amber-200/80 dark:border-amber-900/40 shadow-soft-sm relative flex flex-col justify-between cursor-pointer"
                    >
                      <div className="w-full h-28 rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-700/60 mb-2 relative">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={pickName(item, lang)}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-3xl">
                            🍱
                          </div>
                        )}
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
                          HIT
                        </span>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-stone-900 dark:text-white truncate">
                          {pickName(item, lang)}
                        </h4>
                        <p className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                          {formatPrice(item.price)} {lang === 'ru' ? 'сум' : "so'm"}
                        </p>
                      </div>

                      {/* Stepper / Add */}
                      <div className="mt-2.5">
                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={(e) => handleAdd(e, item)}
                            className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1 active:scale-95 transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{lang === 'ru' ? 'В корзину' : "Savatga"}</span>
                          </button>
                        ) : (
                          <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl p-1">
                            <button
                              type="button"
                              onClick={(e) => handleDec(e, item)}
                              className="w-6 h-6 rounded-lg bg-white dark:bg-stone-800 text-amber-700 dark:text-amber-300 flex items-center justify-center shadow-sm active:scale-90"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleInc(e, item)}
                              className="w-6 h-6 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-sm active:scale-90"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

        {/* Empty Search Result */}
        {filteredCategories.length === 0 && (
          <div className="py-16 text-center space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mx-auto text-3xl">
              🔍
            </div>
            <p className="text-sm font-bold text-stone-700 dark:text-stone-300">
              {lang === 'ru' ? 'Ничего не найдено' : 'Taom topilmadi'}
            </p>
            <p className="text-xs text-stone-400 dark:text-stone-500 max-w-xs mx-auto">
              {lang === 'ru'
                ? 'Попробуйте изменить поисковый запрос или выберите другую категорию'
                : "Boshqa so'z bilan qidirib ko'ring yoki boshqa toifani tanlang"}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSelectedCatId('all')
              }}
              className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold active:scale-95 transition-all shadow-sm"
            >
              {lang === 'ru' ? 'Показать все меню' : "Barcha menyuni ko'rsatish"}
            </button>
          </div>
        )}

        {/* Categories & Dishes list */}
        {filteredCategories.map((category) => (
          <section key={category.id} className="space-y-3">
            <div className="flex items-center justify-between border-b border-stone-200/60 dark:border-stone-800 pb-2">
              <h2 className="text-sm font-extrabold text-stone-900 dark:text-white flex items-center gap-2">
                <span>{pickName(category, lang)}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400">
                  {category.items.length}
                </span>
              </h2>
            </div>

            {/* ─── Cards layout rendering ─── */}
            {cardStyle === 'grid' ? (
              /* 2-Column Responsive Grid (Default for Telegram) */
              <div className="grid grid-cols-2 gap-3">
                {category.items.map((item) => {
                  const qty = cart.qtyOf(item.id)
                  return (
                    <div
                      key={item.id}
                      onClick={() => onItemClick && onItemClick(item)}
                      className="group rounded-2xl bg-white dark:bg-stone-800/90 border border-stone-200/70 dark:border-stone-800 p-2.5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
                    >
                      <div>
                        {/* Image */}
                        <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-700/60 mb-2 relative">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={pickName(item, lang)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-3xl">
                              🍲
                            </div>
                          )}
                          {item.prep_minutes && (
                            <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-white text-[9px] font-semibold flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {item.prep_minutes} {lang === 'ru' ? 'мин' : 'daq'}
                            </span>
                          )}
                        </div>

                        {/* Title & Desc */}
                        <h3 className="text-xs font-bold text-stone-900 dark:text-white line-clamp-2 leading-tight">
                          {pickName(item, lang)}
                        </h3>
                        {(item.description_uz || item.description_ru) && (
                          <p className="text-[10px] text-stone-400 dark:text-stone-500 line-clamp-1 mt-0.5">
                            {lang === 'ru'
                              ? item.description_ru || item.description_uz
                              : item.description_uz || item.description_ru}
                          </p>
                        )}
                      </div>

                      {/* Bottom: Price & Stepper */}
                      <div className="mt-3 pt-2 border-t border-stone-100 dark:border-stone-750">
                        <p className="text-xs font-black text-sky-600 dark:text-sky-400 mb-2">
                          {formatPrice(item.price)} {lang === 'ru' ? 'сум' : "so'm"}
                        </p>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={(e) => handleAdd(e, item)}
                            className="w-full py-2 rounded-xl bg-stone-100 dark:bg-stone-700/80 hover:bg-sky-500 hover:text-white text-stone-800 dark:text-stone-200 text-xs font-bold transition-all flex items-center justify-center gap-1 active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{lang === 'ru' ? 'Добавить' : "Qo'shish"}</span>
                          </button>
                        ) : (
                          <div className="flex items-center justify-between bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-800 rounded-xl p-1">
                            <button
                              type="button"
                              onClick={(e) => handleDec(e, item)}
                              className="w-6 h-6 rounded-lg bg-white dark:bg-stone-800 text-sky-600 dark:text-sky-300 flex items-center justify-center shadow-sm active:scale-90"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold text-sky-900 dark:text-sky-200">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleInc(e, item)}
                              className="w-6 h-6 rounded-lg bg-sky-500 text-white flex items-center justify-center shadow-sm active:scale-90"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : cardStyle === 'horizontal' ? (
              /* Horizontal Row List */
              <div className="space-y-2">
                {category.items.map((item) => {
                  const qty = cart.qtyOf(item.id)
                  return (
                    <div
                      key={item.id}
                      onClick={() => onItemClick && onItemClick(item)}
                      className="rounded-2xl bg-white dark:bg-stone-800/90 border border-stone-200/70 dark:border-stone-800 p-2.5 shadow-sm flex items-center gap-3 cursor-pointer"
                    >
                      <div className="w-18 h-18 rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-700 shrink-0">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={pickName(item, lang)}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl">
                            🍲
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xs font-bold text-stone-900 dark:text-white truncate">
                          {pickName(item, lang)}
                        </h3>
                        <p className="text-[10px] text-stone-400 line-clamp-1 mt-0.5">
                          {lang === 'ru'
                            ? item.description_ru || item.description_uz
                            : item.description_uz || item.description_ru}
                        </p>
                        <p className="text-xs font-black text-sky-600 dark:text-sky-400 mt-1">
                          {formatPrice(item.price)} {lang === 'ru' ? 'сум' : "so'm"}
                        </p>
                      </div>
                      <div className="shrink-0">
                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={(e) => handleAdd(e, item)}
                            className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-sm active:scale-95"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 bg-sky-50 dark:bg-sky-950/40 p-1 rounded-xl border border-sky-300 dark:border-sky-800">
                            <button
                              type="button"
                              onClick={(e) => handleDec(e, item)}
                              className="w-6 h-6 rounded-lg bg-white dark:bg-stone-800 text-sky-600 flex items-center justify-center shadow-sm active:scale-90"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold px-1">{qty}</span>
                            <button
                              type="button"
                              onClick={(e) => handleInc(e, item)}
                              className="w-6 h-6 rounded-lg bg-sky-500 text-white flex items-center justify-center shadow-sm active:scale-90"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              /* Expanded Full Width Cards */
              <div className="space-y-3">
                {category.items.map((item) => {
                  const qty = cart.qtyOf(item.id)
                  return (
                    <div
                      key={item.id}
                      onClick={() => onItemClick && onItemClick(item)}
                      className="rounded-2xl bg-white dark:bg-stone-800/90 border border-stone-200/70 dark:border-stone-800 overflow-hidden shadow-sm cursor-pointer"
                    >
                      <div className="w-full h-40 bg-stone-100 dark:bg-stone-700 relative">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={pickName(item, lang)}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-4xl">
                            🍲
                          </div>
                        )}
                      </div>
                      <div className="p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                            {pickName(item, lang)}
                          </h3>
                          <span className="text-sm font-black text-sky-600 dark:text-sky-400 shrink-0">
                            {formatPrice(item.price)} {lang === 'ru' ? 'сум' : "so'm"}
                          </span>
                        </div>
                        {(item.description_uz || item.description_ru) && (
                          <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2">
                            {lang === 'ru'
                              ? item.description_ru || item.description_uz
                              : item.description_uz || item.description_ru}
                          </p>
                        )}
                        <div className="pt-2">
                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={(e) => handleAdd(e, item)}
                              className="w-full py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1 active:scale-95"
                            >
                              <Plus className="w-4 h-4" />
                              <span>{lang === 'ru' ? 'Добавить в корзину' : "Savatga qo'shish"}</span>
                            </button>
                          ) : (
                            <div className="flex items-center justify-between bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-800 rounded-xl p-1.5">
                              <button
                                type="button"
                                onClick={(e) => handleDec(e, item)}
                                className="w-8 h-8 rounded-lg bg-white dark:bg-stone-800 text-sky-600 flex items-center justify-center shadow-sm active:scale-90"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="text-sm font-extrabold text-sky-900 dark:text-sky-200">
                                {qty} ta taom
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleInc(e, item)}
                                className="w-8 h-8 rounded-lg bg-sky-500 text-white flex items-center justify-center shadow-sm active:scale-90"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        ))}
      </main>

      {/* ─── 5. FLOATING TELEGRAM CART SUMMARY BAR ─── */}
      {cart.count > 0 && (
        <div className="fixed bottom-18 sm:bottom-6 left-4 right-4 max-w-md mx-auto z-40 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div
            onClick={onGoCart}
            className="p-3 rounded-2xl bg-stone-900/95 dark:bg-stone-800/95 backdrop-blur-xl border border-white/15 text-white shadow-2xl flex items-center justify-between cursor-pointer hover:bg-stone-900 transition-all group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/30">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-300 leading-tight">
                  {cart.count} {lang === 'ru' ? 'блюда' : 'ta taom'}
                </p>
                <p className="text-sm font-black text-white">
                  {formatPrice(cart.total)} {lang === 'ru' ? 'сум' : "so'm"}
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold transition-all shadow-md shadow-sky-500/30">
              <span>{lang === 'ru' ? 'Оформить' : 'Buyurtma berish'}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </div>
      )}

      {/* ─── 6. BOTTOM TELEGRAM NAVIGATION TABS ─── */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl border-t border-stone-200/80 dark:border-stone-800 shadow-lg">
        <div className="max-w-md mx-auto grid grid-cols-3 py-1.5 px-3">
          {/* Tab 1: Menyu */}
          <button
            type="button"
            className="flex flex-col items-center justify-center py-1 text-sky-500 dark:text-sky-400 font-bold transition-colors"
          >
            <UtensilsCrossed className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">{lang === 'ru' ? 'Меню' : 'Menyu'}</span>
          </button>

          {/* Tab 2: Stol band qilish */}
          <button
            type="button"
            onClick={onGoBook}
            className="flex flex-col items-center justify-center py-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors"
          >
            <Calendar className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">
              {lang === 'ru' ? 'Бронь стола' : 'Bron qilish'}
            </span>
          </button>

          {/* Tab 3: Buyurtmalarim */}
          <button
            type="button"
            onClick={onGoMyBookings}
            className="flex flex-col items-center justify-center py-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors"
          >
            <BookmarkCheck className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">
              {lang === 'ru' ? 'Мои заказы' : 'Buyurtmalarim'}
            </span>
          </button>
        </div>
      </nav>

      {/* ─── 7. RESTAURANT INFO MODAL ─── */}
      {showInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white dark:bg-stone-900 rounded-3xl p-5 border border-stone-200 dark:border-stone-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 dark:border-stone-800">
              <h3 className="font-bold text-sm text-stone-900 dark:text-white">
                {lang === 'ru' ? 'Информация о заведении' : 'Restoran haqida'}
              </h3>
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="p-1 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {info.description && (
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  {info.description}
                </p>
              )}

              {info.address && (
                <div className="flex items-start gap-2.5 text-stone-600 dark:text-stone-300">
                  <MapPin className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                  <span>{info.address}</span>
                </div>
              )}

              {info.phone && (
                <div className="flex items-center gap-2.5 text-stone-600 dark:text-stone-300">
                  <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                  <a href={`tel:${info.phone}`} className="hover:underline font-bold">
                    {info.phone}
                  </a>
                </div>
              )}

              {info.working_hours_open && info.working_hours_close && (
                <div className="flex items-center gap-2.5 text-stone-600 dark:text-stone-300">
                  <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    {info.working_hours_open} — {info.working_hours_close}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowInfoModal(false)}
              className="w-full py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-xs font-bold text-stone-800 dark:text-stone-200 transition-all"
            >
              {lang === 'ru' ? 'Закрыть' : 'Yopish'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
