import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { HexColorPicker } from 'react-colorful'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Eye,
  FileText,
  Grid3x3,
  Layout,
  Palette,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Smartphone,
  Type,
  UtensilsCrossed,
  Sparkles,
  LayoutGrid,
  Search,
  Sliders,
  BellRing,
} from 'lucide-react'

import { useAuth } from '@/lib/auth'
import { ImageUpload } from '@/components/ImageUpload'
import {
  DEFAULT_THEME,
  fetchTemplates,
  fetchTheme,
  resetTheme,
  saveTheme,
  type CardShadow,
  type RestaurantTheme,
  type ThemeTemplate,
} from '@/lib/theme'
import { useThemeHistory } from '@/lib/useThemeHistory'
import type { Restaurant } from '@/lib/api'
import { api } from '@/lib/api'

/* ─── Dynamic Customer URL Helper ─── */

function getCustomerBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    const protocol = window.location.protocol

    // 1. Wildcard Magic DNS (admin.16.171.198.130.sslip.io -> menu.16.171.198.130.sslip.io)
    if (host.includes('sslip.io') || host.includes('nip.io')) {
      const menuHost = host.startsWith('admin.') ? host.replace('admin.', 'menu.') : `menu.${host}`
      return `${protocol}//${menuHost}`
    }

    // 2. Real Domains (admin.zaad.uz -> menu.zaad.uz)
    if (host.endsWith('zaad.uz')) {
      return `https://menu.zaad.uz`
    }

    // 3. Raw Public IP (16.171.198.130 -> menu.16.171.198.130.sslip.io)
    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) && host !== '127.0.0.1') {
      return `${protocol}//menu.${host}.sslip.io`
    }
  }

  const customEnv = import.meta.env.VITE_CUSTOMER_BASE_URL as string | undefined
  if (customEnv && !customEnv.includes('localhost')) {
    return customEnv.replace(/\/$/, '')
  }

  return 'http://localhost:5174'
}

export type DesignChannel = 'table' | 'webapp'

export const TABLE_TABS = [
  { id: 'templates', label: 'Andozalar (Presets)', icon: Grid3x3 },
  { id: 'colors', label: 'Ranglar & Fon', icon: Palette },
  { id: 'layout', label: 'Stol Layouti', icon: Layout },
  { id: 'service', label: 'Ofitsiant & Charx', icon: UtensilsCrossed },
  { id: 'text', label: 'Matn & Rasmlar', icon: FileText },
] as const

export const WEBAPP_TABS = [
  { id: 'webapp_presets', label: 'WebApp Mavzulari', icon: Sparkles },
  { id: 'webapp_cards', label: 'Taomlar & Toifalar', icon: LayoutGrid },
  { id: 'webapp_header', label: 'Sarlavha & Qidiruv', icon: Search },
  { id: 'webapp_features', label: 'Maxsus Imkoniyatlar', icon: Sliders },
] as const

export type TableTabId = (typeof TABLE_TABS)[number]['id']
export type WebappTabId = (typeof WEBAPP_TABS)[number]['id']

const LAYOUT_LABELS: Record<string, { uz: string; ru: string }> = {
  classic: { uz: 'Klassik', ru: 'Классический' },
  compact: { uz: 'Kichik', ru: 'Компактный' },
  glass: { uz: 'Suyuq Shisha (Liquid Glass)', ru: 'Жидкое стекло' },
  liquid_glass: { uz: 'Suyuq Shisha (Liquid Glass)', ru: 'Жидкое стекло' },
  minimal: { uz: 'Minimal', ru: 'Минимальный' },
  branded: { uz: 'Brandli', ru: 'Брендовый' },
  full: { uz: "To'liq", ru: 'Полный' },
  minimal_h: { uz: 'Minimal', ru: 'Минимальный' },
  split: { uz: 'Ikkiga', ru: 'Разделенный' },
  overlay: { uz: 'Ustma-ust', ru: 'Наложение' },
  tab: { uz: 'Yorliq (Tab)', ru: 'Вкладки' },
  pill: { uz: 'Suyuq Pilla (Liquid Pill)', ru: 'Пилюли' },
  accordion: { uz: 'Akkordeon', ru: 'Аккордеон' },
  scroll: { uz: 'Aylantirish', ru: 'Прокрутка' },
  dropdown: { uz: "Ro'yxat", ru: 'Список' },
  expanded: { uz: 'Kengaytma', ru: 'Расширенный' },
  rounded: { uz: 'Dumaloq', ru: 'Скругленный' },
  horizontal: { uz: 'Gorizontal', ru: 'Горизонтальный' },
  bottom_bar: { uz: 'Suyuq Shisha Panel (Liquid Glass)', ru: 'Парящая панель' },
  fab: { uz: 'Suzuvchi tugma (FAB)', ru: 'Кнопка' },
  slide_panel: { uz: 'Yon panel', ru: 'Боковая панель' },
}

const FONT_LABELS: Record<string, string> = {
  Inter: 'Inter (sans)',
  'Playfair Display': 'Playfair (serif)',
  Cinzel: 'Cinzel (decor)',
  'DM Sans': 'DM Sans (sans)',
  'Cormorant Garamond': 'Cormorant (serif)',
  Montserrat: 'Montserrat (sans)',
  Lora: 'Lora (serif)',
  Poppins: 'Poppins (sans)',
}

const FONT_LINKS: Record<string, string> = {
  Inter: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  'Playfair Display':
    'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap',
  Cinzel:
    'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&display=swap',
  'DM Sans':
    'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap',
  'Cormorant Garamond':
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&display=swap',
  Montserrat:
    'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap',
  Lora: 'https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600;700&display=swap',
  Poppins:
    'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap',
}

function withDefaults(t: RestaurantTheme): RestaurantTheme {
  return { ...DEFAULT_THEME, ...t }
}

/* ─── Reusable Components ─── */

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string | null | undefined
  onChange: (color: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <label className="block text-xs font-medium text-gray-500 dark:text-text-muted mb-1.5">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 bg-white dark:bg-surface border border-gray-200 dark:border-border rounded-xl px-3 py-2 w-full hover:border-accent hover:shadow-sm transition-all duration-200"
      >
        <span
          className="w-7 h-7 rounded-lg border border-gray-200 dark:border-border flex-shrink-0 shadow-inner"
          style={{ background: value ?? '#ffffff' }}
        />
        <span className="text-sm font-mono text-gray-700 dark:text-text truncate">
          {value ?? '#ffffff'}
        </span>
      </button>
      {open && (
        <div className="absolute z-20 mt-2 p-3 bg-white dark:bg-surface-elevated border border-gray-200 dark:border-border rounded-2xl shadow-2xl">
          <HexColorPicker
            color={value ?? '#ffffff'}
            onChange={(c: string) => onChange(c)}
          />
        </div>
      )}
    </div>
  )
}

interface LayoutDetail {
  title: { uz: string; ru: string }
  desc: { uz: string; ru: string }
  tag?: string
  icon: string
}

const LAYOUT_DETAILS: Record<string, Record<string, LayoutDetail>> = {
  header_style: {
    classic: {
      title: { uz: 'Klassik Sarlavha', ru: 'Классический' },
      desc: { uz: 'Logo chapda, restoran nomi markazda va qidiruv o‘ngda', ru: 'Логотип слева, название по центру, поиск справа' },
      tag: 'Standart',
      icon: '🏛️',
    },
    compact: {
      title: { uz: 'Ixcham (Kichik)', ru: 'Компактный' },
      desc: { uz: 'Kichik balandlikdagi qulay va sodda sarlavha qatori', ru: 'Тонкая аккуратная строка меню' },
      tag: 'Tejamkor',
      icon: '📏',
    },
    glass: {
      title: { uz: 'Suyuq Shisha (Liquid Glass)', ru: 'Жидкое стекло' },
      desc: { uz: 'Shaffof muzli oyna va orqa fon xiralashish effekti', ru: 'Полупрозрачный стеклянный эффект' },
      tag: 'Premium ✨',
      icon: '💎',
    },
    minimal: {
      title: { uz: 'Oddiy Minimal', ru: 'Минимальный' },
      desc: { uz: 'Ortiqcha bezak va ramkalarsiz toza sarlavha', ru: 'Без рамок и фонов' },
      tag: 'Toza',
      icon: '◻️',
    },
    branded: {
      title: { uz: 'Brandli Rangdor', ru: 'Брендовый' },
      desc: { uz: 'Restoraningiz asosiy brend rangidagi yorqin fon', ru: 'Фирменный фон ресторана' },
      tag: 'Yorqin',
      icon: '🎨',
    },
  },
  hero_style: {
    full: {
      title: { uz: 'Katta Banner (To‘liq)', ru: 'Полный баннер' },
      desc: { uz: 'Ekranning yuqorisini to‘liq qoplovchi ishtaha ochar rasm', ru: 'Большой баннер во всю ширину' },
      tag: 'Katta rasm',
      icon: '🖼️',
    },
    compact: {
      title: { uz: 'Ixcham Banner', ru: 'Компактный баннер' },
      desc: { uz: 'Yarim balandlikdagi qulay banner rasm', ru: 'Компактный баннер' },
      tag: 'Ixcham',
      icon: '📐',
    },
    minimal: {
      title: { uz: 'Bannersiz Tezkor', ru: 'Без баннера' },
      desc: { uz: 'Katta rasmsiz, to‘g‘ridan-to‘g‘ri taomlar ro‘yxatini ko‘rsatadi', ru: 'Сразу список блюд' },
      tag: 'Tezkor',
      icon: '⚡',
    },
    split: {
      title: { uz: 'Ikkiga Bo‘lingan (Split)', ru: 'Разделенный' },
      desc: { uz: 'Chap tomonda sarlavha, o‘ng tomonda taom rasmi', ru: 'Слева текст, справа фото' },
      tag: '50 / 50',
      icon: '🌓',
    },
    overlay: {
      title: { uz: 'Ustma-ust Qoraytirilgan', ru: 'Текст поверх фото' },
      desc: { uz: 'Rasm ustida qora gradient va ustiga yozilgan sarlavha', ru: 'С градиентом' },
      tag: 'Gradient',
      icon: '🌌',
    },
  },
  category_style: {
    pill: {
      title: { uz: 'Suyuq Pilla (Liquid Pill)', ru: 'Капсулы' },
      desc: { uz: 'Yon tomonga silliq suriluvchi yumaloq kapsula tugmalar', ru: 'Овальные капсулы с горизонтальной прокруткой' },
      tag: 'Ommabop 🔥',
      icon: '💊',
    },
    tab: {
      title: { uz: 'Klassik Yorliqlar (Tab)', ru: 'Вкладки' },
      desc: { uz: 'Ostiga chiziq tortiluvchi an‘anaviy toifalar paneli', ru: 'Вкладки с подчеркиванием' },
      tag: 'Klassik',
      icon: '📑',
    },
    accordion: {
      title: { uz: 'Ochilib-Yopiluvchi (Akkordeon)', ru: 'Аккордеон' },
      desc: { uz: 'Bosilganda pastga ochiluvchi qulay toifalar ro‘yxati', ru: 'Раскрывающийся список' },
      tag: 'Kompakt',
      icon: '🪗',
    },
    scroll: {
      title: { uz: 'Yopishqoq Lentali (Scroll)', ru: 'Прилипающая' },
      desc: { uz: 'Sahifa surilganda tepada qotib turuvchi toifalar', ru: 'Прилипает к верху' },
      tag: 'Qulay',
      icon: '📜',
    },
    dropdown: {
      title: { uz: 'Ochiluvchi Tanlov (Ro‘yxat)', ru: 'Выпадающий' },
      desc: { uz: 'Joy tejovchi bitta ochiluvchi toifalar menyusi', ru: 'Выпадающее меню' },
      tag: 'Ixcham',
      icon: '🔽',
    },
  },
  card_style: {
    glass: {
      title: { uz: 'Suyuq Shisha (Liquid Glass)', ru: 'Жидкое стекло' },
      desc: { uz: 'Shaffof shisha kartochka va neon nurli hoshiyalar', ru: 'Премиум стекло с неоном' },
      tag: 'VisionOS ✨',
      icon: '💎',
    },
    expanded: {
      title: { uz: 'Katta Rasm (Kengaytma)', ru: 'Крупная карточка' },
      desc: { uz: 'Yuqorida to‘liq sifatli rasm, pastda narx va tavsif', ru: 'Большое сочное фото сверху' },
      tag: 'Tavsiya 🔥',
      icon: '🍱',
    },
    horizontal: {
      title: { uz: 'Gorizontal Qator (Ixcham)', ru: 'Горизонтальная' },
      desc: { uz: 'Chapda rasm, o‘ngda matn — katta menyular uchun qulay', ru: 'Слева фото, справа описание' },
      tag: 'Katta Menyu 📋',
      icon: '📋',
    },
    rounded: {
      title: { uz: 'Doirasimon Rasm (Dumaloq)', ru: 'Круглое фото' },
      desc: { uz: 'Dumaloq rasm va yumaloq zamonaviy shakl', ru: 'Круглая аватарка' },
      tag: 'Qahvaxona ☕',
      icon: '🟣',
    },
    minimal: {
      title: { uz: 'Oddiy Minimal', ru: 'Минимальный' },
      desc: { uz: 'Faqat taom nomi va narxi, ortiqcha bezaksiz', ru: 'Только текст' },
      tag: 'Minimal',
      icon: '◻️',
    },
  },
  cart_style: {
    liquid_glass: {
      title: { uz: 'Suzuvchi Kapsula (Liquid Glass)', ru: 'Парящая капсула' },
      desc: { uz: 'Ekranning pastida suzib turuvchi shaffof kapsula panel', ru: 'Парящая стеклянная капсула корзины' },
      tag: 'Hit ⭐',
      icon: '💎',
    },
    bottom_bar: {
      title: { uz: 'Pastki Qattiq Panel (Bottom Bar)', ru: 'Нижняя панель' },
      desc: { uz: 'Ekran pastki qismini to‘liq egallovchi barqaror panel', ru: 'Широкая панель во весь низ' },
      tag: 'Klassik',
      icon: '▬',
    },
    fab: {
      title: { uz: 'Suzuvchi Doira Tugma (FAB)', ru: 'Круглая кнопка' },
      desc: { uz: 'O‘ng pastki burchakdagi dumaloq savat tugmasi', ru: 'Круглая кнопка в углу' },
      tag: 'Kichik',
      icon: '🔘',
    },
    slide_panel: {
      title: { uz: 'Yon Shisha Panel (Drawer)', ru: 'Боковая панель' },
      desc: { uz: 'O‘ng tomondan silliq sirg‘alib chiquvchi to‘liq savat', ru: 'Шторка сбоку' },
      tag: 'To‘liq',
      icon: '📲',
    },
  },
}

function VisualOptionSelector<T extends string>({
  options,
  value,
  onChange,
  fieldKey,
  lang = 'uz',
}: {
  options: readonly T[]
  value: T | null | undefined
  onChange: (v: T) => void
  fieldKey?: string
  lang?: 'uz' | 'ru'
}) {
  return (
    <div className="space-y-2">
      {options.map((opt) => {
        const details = (fieldKey ? LAYOUT_DETAILS[fieldKey]?.[opt] : null) || {
          title: { uz: opt, ru: opt },
          desc: { uz: '', ru: '' },
          icon: '✨',
        }
        const isSelected = value === opt
        const title = details.title[lang] || LAYOUT_LABELS[opt]?.[lang] || opt
        const desc = details.desc[lang] || ''
        const tag = details.tag || ''
        const icon = details.icon || '✨'

        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`w-full p-3.5 rounded-[1.5rem] border text-left transition-all duration-200 flex items-center justify-between gap-3 group relative ${
              isSelected
                ? 'border-[#FFB7B2] bg-[#FFE4E1]/40 dark:bg-[#292524] dark:border-[#FFB7B2]/60 shadow-soft-sm'
                : 'border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 hover:border-[#FFB7B2]/50 hover:bg-stone-50 dark:hover:bg-stone-900'
            }`}
          >
            {/* Left side: Icon + Title + Description */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0 border transition-all ${
                isSelected
                  ? 'bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] border-[#FFB7B2]/40 shadow-soft-sm'
                  : 'bg-stone-100 dark:bg-stone-900 text-[#78716C] dark:text-[#A8A29E] border-stone-200 dark:border-stone-800 group-hover:scale-105'
              }`}>
                {icon}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-bold ${
                    isSelected ? 'text-[#292524] dark:text-[#FFB7B2]' : 'text-[#292524] dark:text-[#FDFCF8]'
                  }`}>
                    {title}
                  </span>
                  {tag && (
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold border ${
                      isSelected
                        ? 'bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] border-[#FFB7B2]/30'
                        : 'bg-stone-100 dark:bg-stone-800 text-[#78716C] dark:text-[#A8A29E] border-stone-200 dark:border-stone-800'
                    }`}>
                      {tag}
                    </span>
                  )}
                </div>

                {desc && (
                  <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] truncate mt-0.5 font-medium">
                    {desc}
                  </p>
                )}
              </div>
            </div>

            {/* Right side: Checkmark or Radio circle */}
            <div className="shrink-0 pl-1">
              {isSelected ? (
                <div className="w-6 h-6 rounded-full bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] flex items-center justify-center shadow-soft-sm font-bold text-xs">
                  ✓
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full border-2 border-stone-300 dark:border-stone-700 group-hover:border-[#FFB7B2]/50 transition-colors" />
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}

function PillSelect<T extends string>({
  options,
  value,
  onChange,
  lang = 'uz',
}: {
  options: readonly T[]
  value: T | null | undefined
  onChange: (v: T) => void
  lang?: 'uz' | 'ru'
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all duration-200 ${
            value === opt
              ? 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
              : 'bg-white dark:bg-stone-900 text-[#78716C] dark:text-stone-400 border-stone-200 dark:border-stone-800 hover:border-[#FFB7B2]/50 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          {LAYOUT_LABELS[opt]?.[lang] ?? opt}
        </button>
      ))}
    </div>
  )
}

function SectionCard({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon?: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}) {
  return (
    <div className="bg-white dark:bg-surface rounded-2xl border border-gray-100 dark:border-border p-5 space-y-4 shadow-sm hover:shadow-md transition-shadow duration-300">
      <div className="flex items-center gap-2.5">
        {Icon && <Icon className="w-5 h-5 text-accent" />}
        <h3 className="font-semibold text-sm text-gray-800 dark:text-text">{title}</h3>
      </div>
      {children}
    </div>
  )
}

function TemplateCard({
  tmpl,
  isSelected,
  onSelect,
  lang,
}: {
  tmpl: ThemeTemplate
  isSelected: boolean
  onSelect: () => void
  lang: 'uz' | 'ru'
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative rounded-2xl border-2 p-4 text-left transition-all duration-300 hover:shadow-lg ${
        isSelected
          ? 'border-accent bg-accent/10 shadow-md ring-2 ring-accent/20'
          : 'border-gray-200 dark:border-border bg-white dark:bg-surface hover:border-accent hover:bg-gray-50/50 dark:hover:bg-surface-elevated'
      }`}
    >
      {/* Color preview strip */}
      <div
        className="h-16 rounded-xl mb-3 relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${tmpl.primary_color} 0%, ${tmpl.accent_color} 50%, ${tmpl.gradient_to || tmpl.accent_color} 100%)`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />
        {isSelected && (
          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center shadow-lg">
            <Check className="w-3.5 h-3.5" />
          </div>
        )}
      </div>

      {/* Color dots */}
      <div className="flex gap-1.5 mb-2">
        <span
          className="w-4 h-4 rounded-full border border-white/80 shadow-sm ring-1 ring-gray-200 dark:ring-gray-800"
          style={{ background: tmpl.preview_primary }}
        />
        <span
          className="w-4 h-4 rounded-full border border-white/80 shadow-sm ring-1 ring-gray-200 dark:ring-gray-800"
          style={{ background: tmpl.preview_accent }}
        />
        <span
          className="w-4 h-4 rounded-full border border-white/80 shadow-sm ring-1 ring-gray-200 dark:ring-gray-800"
          style={{ background: tmpl.gradient_to }}
        />
      </div>

      <p className="text-sm font-bold text-gray-800 dark:text-text truncate group-hover:text-accent transition-colors">
        {lang === 'uz' ? tmpl.name_uz : tmpl.name_ru}
      </p>
      <p className="text-[11px] text-gray-400 dark:text-text-muted line-clamp-2 mt-0.5 leading-relaxed">
        {lang === 'uz' ? tmpl.description_uz : tmpl.description_ru}
      </p>
    </button>
  )
}

/* ─── Tab Content Components ─── */

function TemplatesTab({
  templates,
  selectedId,
  onSelect,
  lang,
}: {
  templates: ThemeTemplate[]
  selectedId: number | null | undefined
  onSelect: (tmpl: ThemeTemplate) => void
  lang: 'uz' | 'ru'
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-gray-500 dark:text-text-secondary">
        <Grid3x3 className="w-4 h-4" />
        <p className="text-sm">
          Tayyor dizayn template'ni tanlang — ranglar va uslublar avtomatik
          qo'llanadi
        </p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {templates.map((tmpl) => (
          <TemplateCard
            key={tmpl.id}
            tmpl={tmpl}
            isSelected={selectedId === tmpl.id}
            onSelect={() => onSelect(tmpl)}
            lang={lang}
          />
        ))}
      </div>
    </div>
  )
}

function ColorsTab({
  theme,
  patch,
}: {
  theme: RestaurantTheme
  patch: (delta: Partial<RestaurantTheme>) => void
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SectionCard title="Asosiy ranglar" icon={Palette}>
        <div className="grid grid-cols-2 gap-3">
          <ColorField
            label="Brand rang"
            value={theme.primary_color}
            onChange={(c) => patch({ primary_color: c })}
          />
          <ColorField
            label="Aksent rang"
            value={theme.accent_color}
            onChange={(c) => patch({ accent_color: c })}
          />
        </div>
      </SectionCard>

      <SectionCard title="Gradient">
        <div className="grid grid-cols-2 gap-3">
          <ColorField
            label="Gradient boshi"
            value={theme.gradient_from}
            onChange={(c) => patch({ gradient_from: c })}
          />
          <ColorField
            label="Gradient oxiri"
            value={theme.gradient_to}
            onChange={(c) => patch({ gradient_to: c })}
          />
        </div>
        <div>
          <label className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-text-muted mb-1.5">
            <span>Burchak</span>
            <span className="text-accent font-semibold">
              {theme.gradient_angle ?? 135}°
            </span>
          </label>
          <input
            type="range"
            min={0}
            max={360}
            value={theme.gradient_angle ?? 135}
            onChange={(e) =>
              patch({ gradient_angle: Number(e.target.value) })
            }
            className="w-full accent-accent"
          />
        </div>
        {/* Gradient preview */}
        <div
          className="h-10 rounded-xl border border-gray-200 dark:border-border"
          style={{
            background: `linear-gradient(${theme.gradient_angle ?? 135}deg, ${theme.gradient_from ?? '#e94840'}, ${theme.gradient_to ?? '#f59e0b'})`,
          }}
        />
      </SectionCard>

      <SectionCard title="Fon ko'rinishi">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(['solid', 'gradient', 'mesh', 'ambient_liquid', 'liquid_mesh'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => patch({ background_type: t })}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border-2 transition-all duration-200 ${
                theme.background_type === t
                  ? 'bg-accent text-white border-accent shadow-md'
                  : 'bg-white dark:bg-surface border border-gray-200 dark:border-border text-gray-600 dark:text-text-secondary hover:border-accent hover:bg-accent/10'
              }`}
            >
              {t === 'solid'
                ? '🎨 Oddiy'
                : t === 'gradient'
                  ? '🌈 Gradient'
                  : t === 'mesh'
                    ? '✨ Mesh'
                    : t === 'ambient_liquid'
                      ? '🌊 Suyuq Shisha'
                      : '🔮 Suyuq Mesh'}
            </button>
          ))}
        </div>
        {(theme.background_type === 'solid' || theme.background_type === 'ambient_liquid' || theme.background_type === 'liquid_mesh') && (
          <ColorField
            label="Fon asosi rangi"
            value={theme.background_color}
            onChange={(c) => patch({ background_color: c })}
          />
        )}
      </SectionCard>
    </div>
  )
}

function LayoutTab({
  theme,
  patch,
  lang,
}: {
  theme: RestaurantTheme
  patch: (delta: Partial<RestaurantTheme>) => void
  lang: 'uz' | 'ru'
}) {
  const layoutOptions = useMemo(
    () => ({
      header_style: [
        'glass',
        'classic',
        'compact',
        'minimal',
        'branded',
      ] as const,
      hero_style: [
        'full',
        'compact',
        'minimal',
        'split',
        'overlay',
      ] as const,
      category_style: [
        'pill',
        'tab',
        'accordion',
        'scroll',
        'dropdown',
      ] as const,
      card_style: [
        'glass',
        'expanded',
        'rounded',
        'horizontal',
        'minimal',
      ] as const,
      cart_style: ['liquid_glass', 'bottom_bar', 'fab', 'slide_panel'] as const,
      border_radius: [
        'none',
        'sm',
        'md',
        'lg',
        'xl',
        '2xl',
        'full',
      ] as const,
      card_shadow: ['none', 'sm', 'md', 'lg', 'xl'] as const,
    }),
    []
  )

  const layoutFields = [
    {
      key: 'header_style' as const,
      label: lang === 'uz' ? 'Header uslubi' : 'Стиль шапки',
      icon: '🏠',
    },
    {
      key: 'hero_style' as const,
      label: lang === 'uz' ? 'Hero uslubi' : 'Стиль героя',
      icon: '🖼️',
    },
    {
      key: 'category_style' as const,
      label: lang === 'uz' ? 'Kategoriya uslubi' : 'Стиль категорий',
      icon: '📁',
    },
    {
      key: 'card_style' as const,
      label: lang === 'uz' ? 'Kartochka uslubi' : 'Стиль карточки',
      icon: '🃏',
    },
    {
      key: 'cart_style' as const,
      label: lang === 'uz' ? 'Savat uslubi' : 'Стиль корзины',
      icon: '🛒',
    },
  ]

  const PRESETS = [
    {
      id: 'fast_food',
      name: { uz: 'Fast Food & Burger', ru: 'Фастфуд и бургеры' },
      icon: '🍔',
      badge: 'Tezkor',
      desc: { uz: 'Gorizontal ixcham kartochkalar, suyuq pilla toifalar va qulay kapsula savat', ru: 'Горизонтальные карточки, удобные капсулы категорий' },
      config: {
        header_style: 'compact',
        hero_style: 'full',
        category_style: 'pill',
        card_style: 'horizontal',
        cart_style: 'liquid_glass',
        border_radius: '2xl',
        card_shadow: 'lg',
      },
    },
    {
      id: 'luxury_restaurant',
      name: { uz: 'Luks Restoran & Kafe', ru: 'Люкс Ресторан' },
      icon: '🥩',
      badge: 'Premium ✨',
      desc: { uz: 'Katta sifatli rasmli kartochkalar, muzli oyna sarlavha va klassik toifalar', ru: 'Крупные фото блюд, стекло и классические вкладки' },
      config: {
        header_style: 'glass',
        hero_style: 'split',
        category_style: 'tab',
        card_style: 'expanded',
        cart_style: 'liquid_glass',
        border_radius: 'xl',
        card_shadow: 'xl',
      },
    },
    {
      id: 'coffee_dessert',
      name: { uz: 'Qahvaxona & Desert', ru: 'Кофейня и десерты' },
      icon: '☕',
      badge: 'Shinam',
      desc: { uz: 'Dumaloq rasmli kartochkalar, qulay pilla toifalar va doira suzuvchi savat', ru: 'Круглые фото, капсулы категорий и плавающая кнопка' },
      config: {
        header_style: 'minimal',
        hero_style: 'overlay',
        category_style: 'pill',
        card_style: 'rounded',
        cart_style: 'fab',
        border_radius: 'full',
        card_shadow: 'md',
      },
    },
    {
      id: 'national_kitchen',
      name: { uz: 'Milliy Taomlar & Osh', ru: 'Национальная кухня' },
      icon: '🇺🇿',
      badge: 'An‘anaviy',
      desc: { uz: 'To‘liq katta banner, klassik sarlavha, kengaytirilgan kartochkalar va pastki panel', ru: 'Большой баннер, классическая шапка и нижняя панель' },
      config: {
        header_style: 'classic',
        hero_style: 'full',
        category_style: 'scroll',
        card_style: 'expanded',
        cart_style: 'bottom_bar',
        border_radius: 'lg',
        card_shadow: 'md',
      },
    },
  ]

  return (
    <div className="space-y-6 font-outfit">
      {/* 1-Click Popular Presets Header */}
      <div className="p-6 rounded-[2rem] bg-[#FFE4E1]/30 dark:bg-[#24211E]/90 border border-[#FFB7B2]/40 dark:border-stone-800 shadow-soft-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
              ⚡ 1-Bosishda Tayyor Dizayn Preseti (Tezkor Sozlash)
            </h3>
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 font-medium">
              Restoraningiz yo‘nalishiga mos eng qulay va sinovdan o‘tgan dizayn kombinatsiyasini tanlang:
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => patch(p.config as any)}
              className="p-4 rounded-[1.75rem] bg-white/95 dark:bg-stone-900/90 border border-stone-200/90 dark:border-stone-800 hover:border-[#FFB7B2] hover:shadow-soft-md hover:-translate-y-0.5 transition-all text-left flex flex-col justify-between group active:scale-95 shadow-soft-sm"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xl">{p.icon}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] border border-[#FFB7B2]/30">
                    {p.badge}
                  </span>
                </div>
                <div className="font-bold text-xs text-[#292524] dark:text-[#FDFCF8] group-hover:text-[#292524] dark:group-hover:text-[#FFB7B2] transition-colors">
                  {p.name[lang]}
                </div>
                <p className="text-[10px] text-[#78716C] dark:text-[#A8A29E] mt-1 leading-tight font-medium">
                  {p.desc[lang]}
                </p>
              </div>
              <div className="mt-2.5 pt-2 border-t border-stone-100 dark:border-stone-800 text-[10px] font-bold text-[#292524] dark:text-[#FFB7B2] flex items-center gap-1">
                <span>Qo‘llash</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Layout styles grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {layoutFields.map(({ key, label, icon }) => (
          <SectionCard key={key} title={`${icon} ${label}`}>
            <VisualOptionSelector
              options={layoutOptions[key] as any}
              value={theme[key]}
              onChange={(v) => patch({ [key]: v } as any)}
              fieldKey={key}
              lang={lang}
            />
          </SectionCard>
        ))}

        {/* Font Selection */}
        <SectionCard title="🔤 Shrift Uslubi" icon={Type}>
          <div className="space-y-2">
            <select
              value={theme.font_family ?? 'Inter'}
              onChange={(e) =>
                patch({ font_family: e.target.value as any })
              }
              className="w-full px-4 py-3 rounded-2xl border border-stone-200 dark:border-stone-800 focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 focus:outline-none transition-all text-sm bg-white dark:bg-stone-900 text-[#292524] dark:text-[#FDFCF8] font-bold"
            >
              {Object.entries(FONT_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] font-medium">
              Tanlangan shrift mijoz menyusidagi barcha sarlavhalar va narxlarga avtomatik qo‘llanadi.
            </p>
          </div>
        </SectionCard>
      </div>

      {/* Radius & Shadow */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <SectionCard title="📐 Burchak radiusi (Rounded Corners)">
          <div className="space-y-2">
            <PillSelect
              options={layoutOptions.border_radius as any}
              value={theme.border_radius}
              onChange={(v) => patch({ border_radius: v } as any)}
              lang={lang}
            />
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Kartochkalar, tugmalar va rasmlarning burchak yumaloqlik darajasi.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="🌑 Kartochka soyasi (Shadow Depth)">
          <div className="space-y-2">
            <PillSelect
              options={layoutOptions.card_shadow as any}
              value={theme.card_shadow}
              onChange={(v) => patch({ card_shadow: v } as any)}
              lang={lang}
            />
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Taom kartochkalarining orqa fon ustidagi 3D ko‘tarilish va soya chuqurligi.
            </p>
          </div>
        </SectionCard>
      </div>
    </div>
  )
}

function ServiceTab({
  theme,
  patch,
  lang,
}: {
  theme: RestaurantTheme
  patch: (delta: Partial<RestaurantTheme>) => void
  lang: 'uz' | 'ru'
}) {
  return (
    <div className="space-y-6">
      {/* Omad Charxi sozlamalari */}
      <div>
        <h3 className="text-base font-bold text-gray-800 dark:text-text mb-3 flex items-center gap-2">
          🎡 Omad Charxi (Lucky Spin Wheel)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title={lang === 'uz' ? "🎡 Omad Charxi holati" : "🎡 Статус Колеса удачи"}>
            <div className="flex gap-2 p-1.5 bg-surface-elevated/40 border rounded-xl">
              <button
                type="button"
                onClick={() => patch({ spin_wheel_enabled: true })}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  theme.spin_wheel_enabled !== false
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-gray-500 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {lang === 'uz' ? 'Yoqilgan' : 'Включено'}
              </button>
              <button
                type="button"
                onClick={() => patch({ spin_wheel_enabled: false })}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  theme.spin_wheel_enabled === false
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-gray-500 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {lang === 'uz' ? 'O\'chirilgan' : 'Выключено'}
              </button>
            </div>
          </SectionCard>

          <SectionCard title={lang === 'uz' ? "🎨 Charx dizayn uslubi" : "🎨 Стиль дизайна колеса"}>
            <div className="flex gap-2 p-1.5 bg-surface-elevated/40 border rounded-xl">
              {(['brand', 'light', 'luxury'] as const).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => patch({ spin_wheel_theme: style })}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    (theme.spin_wheel_theme || 'brand') === style
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-gray-500 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {style === 'brand' 
                    ? (lang === 'uz' ? 'Brandli' : 'Брендовый') 
                    : style === 'light' 
                    ? (lang === 'uz' ? 'Oq/Shaffof' : 'Светлый') 
                    : (lang === 'uz' ? 'Luks (Luxury)' : 'Люкс')}
                </button>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Ofitsiant olib kelsin sozlamalari */}
      <div className="border-t border-gray-100 dark:border-border/60 pt-4 mt-6">
        <h3 className="text-base font-bold text-gray-800 dark:text-text mb-3 flex items-center gap-2">
          🧑‍🍳 Ofitsiant xizmati (Waiter Service)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title={lang === 'uz' ? "🔔 'Ofitsiant olib kelsin' tugmasi" : "🔔 Кнопка 'Принести заказ'"}>
            <div className="flex gap-2 p-1.5 bg-surface-elevated/40 border rounded-xl">
              <button
                type="button"
                onClick={() => patch({ waiter_bring_out_enabled: true })}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  theme.waiter_bring_out_enabled !== false
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-gray-500 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {lang === 'uz' ? 'Yoqilgan' : 'Включено'}
              </button>
              <button
                type="button"
                onClick={() => patch({ waiter_bring_out_enabled: false })}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  theme.waiter_bring_out_enabled === false
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-gray-500 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {lang === 'uz' ? 'O\'chirilgan' : 'Выключено'}
              </button>
            </div>
          </SectionCard>

          <SectionCard title={lang === 'uz' ? "✏️ Tugma matni (Custom Button Text)" : "✏️ Текст на кнопке"}>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Uzbekcha</label>
                <input
                  type="text"
                  maxLength={50}
                  value={theme.waiter_bring_out_text_uz || ''}
                  onChange={(e) => patch({ waiter_bring_out_text_uz: e.target.value || null })}
                  placeholder="Ofitsiant olib kelsin"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-accent bg-white dark:bg-surface-elevated dark:border-border dark:text-text"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Ruscha</label>
                <input
                  type="text"
                  maxLength={50}
                  value={theme.waiter_bring_out_text_ru || ''}
                  onChange={(e) => patch({ waiter_bring_out_text_ru: e.target.value || null })}
                  placeholder="Официант принесет"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-accent bg-white dark:bg-surface-elevated dark:border-border dark:text-text"
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard title={lang === 'uz' ? "💵 Xizmat haqi (so'm)" : "💵 Стоимость доставки (сум)"}>
            <input
              type="number"
              min={0}
              max={1000000}
              value={theme.waiter_bring_out_fee ?? ''}
              onChange={(e) => {
                const val = e.target.value ? parseInt(e.target.value, 10) : null
                patch({ waiter_bring_out_fee: val })
              }}
              placeholder="0"
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-accent bg-white dark:bg-surface-elevated dark:border-border dark:text-text"
            />
            <p className="text-[10px] text-gray-400 mt-1">
              {lang === 'uz' 
                ? "Mijoz buyurtmasini olib kelishni so'raganda hisobga qo'shiladigan summa." 
                : "Сумма, которая добавится к счету при доставке заказа официантом."}
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}

function TextTab({
  theme,
  patch,
  lang,
}: {
  theme: RestaurantTheme
  patch: (delta: Partial<RestaurantTheme>) => void
  lang: 'uz' | 'ru'
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SectionCard
        title={
          lang === 'uz' ? '📝 Bosh sahifa matni' : '📝 Текст на главной'
        }
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-text-secondary mb-1.5">
              Sarlavha (UZ)
            </label>
            <input
              type="text"
              value={theme.hero_title_uz ?? ''}
              onChange={(e) =>
                patch({ hero_title_uz: e.target.value || null })
              }
              placeholder="Xush kelibsiz!"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-border focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-all text-sm bg-white dark:bg-surface text-gray-900 dark:text-text"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-text-secondary mb-1.5">
              Sarlavha (RU)
            </label>
            <input
              type="text"
              value={theme.hero_title_ru ?? ''}
              onChange={(e) =>
                patch({ hero_title_ru: e.target.value || null })
              }
              placeholder="Добро пожаловать!"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-border focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-all text-sm bg-white dark:bg-surface text-gray-900 dark:text-text"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-text-secondary mb-1.5">
              Subtitle (UZ)
            </label>
            <textarea
              rows={2}
              value={theme.hero_subtitle_uz ?? ''}
              onChange={(e) =>
                patch({ hero_subtitle_uz: e.target.value || null })
              }
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-border focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-all resize-none text-sm bg-white dark:bg-surface text-gray-900 dark:text-text"
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="🖼️ Hero rasm">
        <ImageUpload
          value={theme.hero_image_url ?? null}
          onChange={(url) => patch({ hero_image_url: url || null })}
          label="Hero rasm (banner)"
          aspect="video"
        />
      </SectionCard>

      <SectionCard
        title={lang === 'uz' ? '📖 Restoran haqida' : '📖 О ресторане'}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-text-secondary mb-1.5">
              Tavsif (UZ)
            </label>
            <textarea
              rows={3}
              value={theme.about_text_uz ?? ''}
              onChange={(e) =>
                patch({ about_text_uz: e.target.value || null })
              }
              placeholder="Bizning restoran haqida..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-border focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-all resize-none text-sm bg-white dark:bg-surface text-gray-900 dark:text-text"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-text-secondary mb-1.5">
              Tavsif (RU)
            </label>
            <textarea
              rows={3}
              value={theme.about_text_ru ?? ''}
              onChange={(e) =>
                patch({ about_text_ru: e.target.value || null })
              }
              placeholder="О ресторане..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-border focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-all resize-none text-sm bg-white dark:bg-surface text-gray-900 dark:text-text"
            />
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

function WebappPresetsTab({
  theme,
  patch,
  lang,
}: {
  theme: RestaurantTheme
  patch: (delta: Partial<RestaurantTheme>) => void
  lang: 'uz' | 'ru'
}) {
  const [showPrimaryPicker, setShowPrimaryPicker] = useState(false)
  const [showAccentPicker, setShowAccentPicker] = useState(false)

  const PRESETS = [
    {
      id: 'telegram_native',
      title: 'Telegram Native Clean',
      desc:
        lang === 'uz'
          ? 'Telegram interfeysiga to‘liq mos, yengil va tezkor toza ko‘rinish'
          : 'В стиле нативного Telegram, легкий и чистый',
      icon: '⚡',
      badge: 'Telegram Tavsiya 🔥',
      config: {
        webapp_theme_mode: 'telegram_native',
        webapp_header_style: 'compact',
        webapp_card_style: 'grid',
        webapp_category_style: 'pill',
        webapp_primary_color: '#0088cc',
        webapp_accent_color: '#10b981',
      },
    },
    {
      id: 'dark_luxury',
      title: 'Luxury Dark (Tungi Luks)',
      desc:
        lang === 'uz'
          ? 'Qora fon, oltin va neon aksentlar bilan premium tungi rejim'
          : 'Черный фон, золото и неон',
      icon: '🌑',
      badge: 'VIP ✨',
      config: {
        webapp_theme_mode: 'dark_luxury',
        webapp_header_style: 'compact',
        webapp_card_style: 'grid',
        webapp_category_style: 'pill',
        webapp_primary_color: '#f59e0b',
        webapp_accent_color: '#eab308',
      },
    },
    {
      id: 'light_clean',
      title: 'Clean Light (Yorug‘ & Toza)',
      desc:
        lang === 'uz'
          ? 'Yorqin oppoq fon, yumshoq soyalar va yangi taassurot'
          : 'Светлый чистый фон',
      icon: '☀️',
      badge: 'Yorqin 🌟',
      config: {
        webapp_theme_mode: 'light_clean',
        webapp_header_style: 'compact',
        webapp_card_style: 'grid',
        webapp_category_style: 'pill',
        webapp_primary_color: '#10b981',
        webapp_accent_color: '#06b6d4',
      },
    },
    {
      id: 'liquid_glass',
      title: 'Liquid Glass (VisionOS Muzli Shisha)',
      desc:
        lang === 'uz'
          ? 'Shaffof blur, muzli shisha kartochkalar va neon nurlar'
          : 'Стеклянный эффект и блюр',
      icon: '💎',
      badge: 'VisionOS 🔮',
      config: {
        webapp_theme_mode: 'liquid_glass',
        webapp_header_style: 'banner',
        webapp_card_style: 'grid',
        webapp_category_style: 'pill',
        webapp_primary_color: '#38bdf8',
        webapp_accent_color: '#818cf8',
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-3 text-sky-600 dark:text-sky-400">
          <Sparkles className="w-4 h-4" />
          <h3 className="text-sm font-bold">
            {lang === 'uz'
              ? '1-Bosishda Telegram WebApp Uslubini Tanlash'
              : 'Выбор стиля Telegram WebApp в 1 клик'}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PRESETS.map((p) => {
            const isSelected =
              (theme.webapp_theme_mode || 'telegram_native') === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => patch(p.config as any)}
                className={`p-4 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-between ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-950/40 shadow-md ring-2 ring-sky-500/20'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-surface hover:border-sky-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{p.icon}</span>
                    <span className="text-xs font-bold text-stone-900 dark:text-white">
                      {p.title}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                    {p.badge}
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                  {p.desc}
                </p>
                {isSelected && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400">
                    <Check className="w-3.5 h-3.5" />
                    <span>Faol uslub</span>
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="border-t border-stone-200/80 dark:border-stone-800 pt-5">
        <h3 className="text-sm font-bold text-stone-900 dark:text-white mb-3 flex items-center gap-2">
          🎨 Telegram WebApp Maxsus Ranglari
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SectionCard
            title={
              lang === 'uz'
                ? 'Asosiy Tugma & Header Rangi'
                : 'Основной цвет кнопок и шапки'
            }
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowPrimaryPicker(!showPrimaryPicker)}
                  className="w-10 h-10 rounded-xl border-2 border-white shadow-md ring-1 ring-stone-200 shrink-0 cursor-pointer"
                  style={{
                    background: theme.webapp_primary_color || '#0088cc',
                  }}
                />
                <input
                  type="text"
                  value={theme.webapp_primary_color || '#0088cc'}
                  onChange={(e) =>
                    patch({ webapp_primary_color: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono text-stone-900 dark:text-white"
                />
              </div>
              {showPrimaryPicker && (
                <div className="pt-2">
                  <HexColorPicker
                    color={theme.webapp_primary_color || '#0088cc'}
                    onChange={(c) => patch({ webapp_primary_color: c })}
                  />
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard
            title={
              lang === 'uz' ? 'Aksent & Narxlar Rangi' : 'Цвет акцентов и цен'
            }
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowAccentPicker(!showAccentPicker)}
                  className="w-10 h-10 rounded-xl border-2 border-white shadow-md ring-1 ring-stone-200 shrink-0 cursor-pointer"
                  style={{ background: theme.webapp_accent_color || '#10b981' }}
                />
                <input
                  type="text"
                  value={theme.webapp_accent_color || '#10b981'}
                  onChange={(e) =>
                    patch({ webapp_accent_color: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono text-stone-900 dark:text-white"
                />
              </div>
              {showAccentPicker && (
                <div className="pt-2">
                  <HexColorPicker
                    color={theme.webapp_accent_color || '#10b981'}
                    onChange={(c) => patch({ webapp_accent_color: c })}
                  />
                </div>
              )}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}

function WebappCardsTab({
  theme,
  patch,
  lang,
}: {
  theme: RestaurantTheme
  patch: (delta: Partial<RestaurantTheme>) => void
  lang: 'uz' | 'ru'
}) {
  return (
    <div className="space-y-6">
      <SectionCard
        title={
          lang === 'uz'
            ? '🍱 Telegram Taom Kartochkalari Formati'
            : '🍱 Формат карточек блюд'
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: 'grid',
              title: '2 Ustunli Grid (Tavsiya 🔥)',
              desc: 'Yonma-yon 2 ta kartochka, taomlar tez topiladi va ekranni to‘ldiradi',
              icon: '📐',
            },
            {
              id: 'expanded',
              title: 'Katta Kengaytirilgan Kartochka',
              desc: 'Katta rasm yuqorida, to‘liq tavsif va narx pastda',
              icon: '🍱',
            },
            {
              id: 'horizontal',
              title: 'Gorizontal Qator (Ixcham)',
              desc: 'Chapda rasm, o‘ngda nom va tezkor + tugmasi',
              icon: '📋',
            },
          ].map((opt) => {
            const isSelected = (theme.webapp_card_style || 'grid') === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => patch({ webapp_card_style: opt.id as any })}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-950/40 shadow-sm'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800/80 hover:border-sky-300'
                }`}
              >
                <span className="text-xl block mb-1">{opt.icon}</span>
                <span className="text-xs font-bold text-stone-900 dark:text-white block">
                  {opt.title}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-1 leading-relaxed">
                  {opt.desc}
                </span>
              </button>
            )
          })}
        </div>
      </SectionCard>

      <SectionCard
        title={
          lang === 'uz' ? '💊 Toifalar (Kategoriya) Ko‘rinishi' : '💊 Стиль категорий'
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: 'pill',
              title: 'Suyuq Pilla (Liquid Pill)',
              desc: 'Gorizontal silliq suriluvchi yumaloq kapsula tugmalar',
              icon: '💊',
            },
            {
              id: 'scroll',
              title: 'Yopishqoq Lenta (Scroll)',
              desc: 'Sahifa surilganda tepada qotib turuvchi toifalar',
              icon: '📜',
            },
            {
              id: 'chip',
              title: 'Ixcham Chip Kapsulalar',
              desc: 'Joy tejovchi kichik kapsulalar',
              icon: '🗂️',
            },
          ].map((opt) => {
            const isSelected =
              (theme.webapp_category_style || 'pill') === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => patch({ webapp_category_style: opt.id as any })}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-950/40 shadow-sm'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800/80 hover:border-sky-300'
                }`}
              >
                <span className="text-xl block mb-1">{opt.icon}</span>
                <span className="text-xs font-bold text-stone-900 dark:text-white block">
                  {opt.title}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-1 leading-relaxed">
                  {opt.desc}
                </span>
              </button>
            )
          })}
        </div>
      </SectionCard>
    </div>
  )
}

function WebappHeaderTab({
  theme,
  patch,
  lang,
}: {
  theme: RestaurantTheme
  patch: (delta: Partial<RestaurantTheme>) => void
  lang: 'uz' | 'ru'
}) {
  return (
    <div className="space-y-6">
      <SectionCard
        title={
          lang === 'uz'
            ? '🏠 Telegram Bosh Sarlavhasi (Header) Uslubi'
            : '🏠 Стиль шапки Telegram'
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: 'compact',
              title: 'Ixcham Mini-Header (Telegram uchun qulay)',
              desc: 'Kichik logo, restoran nomi, status va qidiruv — ekranni tejaydi',
              icon: '📱',
            },
            {
              id: 'banner',
              title: 'Vizual Katta Banner',
              desc: 'Katta fon rasmi va restoran sarlavhasi bilan',
              icon: '🖼️',
            },
            {
              id: 'minimal',
              title: 'Ultra-Minimal',
              desc: 'Faqat restoran nomi va til tanlash tugmasi',
              icon: '◻️',
            },
          ].map((opt) => {
            const isSelected = (theme.webapp_header_style || 'compact') === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => patch({ webapp_header_style: opt.id as any })}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-950/40 shadow-sm'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800/80 hover:border-sky-300'
                }`}
              >
                <span className="text-xl block mb-1">{opt.icon}</span>
                <span className="text-xs font-bold text-stone-900 dark:text-white block">
                  {opt.title}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-1 leading-relaxed">
                  {opt.desc}
                </span>
              </button>
            )
          })}
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SectionCard
          title={
            lang === 'uz'
              ? '🔍 Jonli Qidiruv Maydoni (Instant Search)'
              : '🔍 Строка поиска'
          }
        >
          <div className="flex gap-2 p-1.5 bg-surface-elevated/40 border rounded-xl">
            <button
              type="button"
              onClick={() => patch({ webapp_show_search: true })}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                theme.webapp_show_search !== false
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-stone-500 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {lang === 'uz' ? 'Yoqilgan (Tavsiya)' : 'Включено'}
            </button>
            <button
              type="button"
              onClick={() => patch({ webapp_show_search: false })}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                theme.webapp_show_search === false
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-stone-500 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {lang === 'uz' ? 'O‘chirilgan' : 'Выключено'}
            </button>
          </div>
          <p className="text-[10px] text-stone-400 mt-2">
            Mijozlar qidiruv yozganida taomlar darhol filtrlanadi.
          </p>
        </SectionCard>

        <SectionCard
          title={
            lang === 'uz'
              ? '⭐ Bugungi Tavsiyalar (Specials) Karuseli'
              : '⭐ Блюда дня'
          }
        >
          <div className="flex gap-2 p-1.5 bg-surface-elevated/40 border rounded-xl">
            <button
              type="button"
              onClick={() => patch({ webapp_show_specials: true })}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                theme.webapp_show_specials !== false
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-stone-500 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {lang === 'uz' ? 'Ko‘rsatilsin' : 'Показывать'}
            </button>
            <button
              type="button"
              onClick={() => patch({ webapp_show_specials: false })}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                theme.webapp_show_specials === false
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-stone-500 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {lang === 'uz' ? 'Yashirilsin' : 'Скрыть'}
            </button>
          </div>
          <p className="text-[10px] text-stone-400 mt-2">
            Chef tavsiyasi va hit taomlar yuqori qismda gorizontal suriluvchi
            karuseldan joy oladi.
          </p>
        </SectionCard>
      </div>
    </div>
  )
}

function WebappFeaturesTab({
  theme,
  patch,
  lang,
}: {
  theme: RestaurantTheme
  patch: (delta: Partial<RestaurantTheme>) => void
  lang: 'uz' | 'ru'
}) {
  return (
    <div className="space-y-6">
      <SectionCard
        title={
          lang === 'uz'
            ? '⚡ Telegram Haptic Feedback (Telefon Vibratsiyasi)'
            : '⚡ Вибрация (Haptic feedback)'
        }
      >
        <div className="flex gap-2 p-1.5 bg-surface-elevated/40 border rounded-xl max-w-sm">
          <button
            type="button"
            onClick={() => patch({ webapp_haptic_enabled: true })}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              theme.webapp_haptic_enabled !== false
                ? 'bg-sky-500 text-white shadow-sm'
                : 'text-stone-500 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            {lang === 'uz' ? 'Yoqilgan (Tavsiya 🔥)' : 'Включено'}
          </button>
          <button
            type="button"
            onClick={() => patch({ webapp_haptic_enabled: false })}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              theme.webapp_haptic_enabled === false
                ? 'bg-sky-500 text-white shadow-sm'
                : 'text-stone-500 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            {lang === 'uz' ? 'O‘chirilgan' : 'Выключено'}
          </button>
        </div>
        <p className="text-[10px] text-stone-400 mt-2">
          Mijoz savatga taom qo‘shganda yoki kategoriyani bosganda telefonda
          yoqimli yengil vibratsiya bo‘ladi.
        </p>
      </SectionCard>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SectionCard
          title={
            lang === 'uz'
              ? '👑 Set Dasturxon To‘plamlari'
              : '👑 Отображение Сетов'
          }
        >
          <div className="space-y-2">
            {[
              { id: 'cards', title: 'Katta Kartochkalar', icon: '🎁' },
              { id: 'grid', title: 'Ixcham 2 Ustun', icon: '📐' },
              { id: 'compact', title: 'Minimal Qatorlar', icon: '📋' },
            ].map((opt) => {
              const isSelected = (theme.webapp_sets_style || 'cards') === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patch({ webapp_sets_style: opt.id as any })}
                  className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 font-bold'
                      : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span>{opt.icon}</span>
                    <span className="text-stone-900 dark:text-white">
                      {opt.title}
                    </span>
                  </div>
                  {isSelected && <span className="text-sky-600 font-bold">✓</span>}
                </button>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard
          title={
            lang === 'uz'
              ? '🌸 Wishlist (Maxsus Istaklar)'
              : '🌸 Вид Вишлиста'
          }
        >
          <div className="space-y-2">
            {[
              { id: 'chips', title: 'Emotsional Badge‘lar', icon: '✨' },
              { id: 'checkbox', title: 'Klassik Checkbox', icon: '☑️' },
            ].map((opt) => {
              const isSelected =
                (theme.webapp_wishlist_style || 'chips') === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    patch({ webapp_wishlist_style: opt.id as any })
                  }
                  className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 font-bold'
                      : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span>{opt.icon}</span>
                    <span className="text-stone-900 dark:text-white">
                      {opt.title}
                    </span>
                  </div>
                  {isSelected && <span className="text-sky-600 font-bold">✓</span>}
                </button>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard
          title={
            lang === 'uz'
              ? '💳 Depozit Karta Ko‘rinishi'
              : '💳 Вид Карты Предоплаты'
          }
        >
          <div className="space-y-2">
            {[
              { id: 'card_chip', title: 'Bank Karta Chip', icon: '💳' },
              { id: 'text', title: 'Sodda Matn', icon: '📄' },
            ].map((opt) => {
              const isSelected =
                (theme.webapp_card_display || 'card_chip') === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    patch({ webapp_card_display: opt.id as any })
                  }
                  className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 font-bold'
                      : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span>{opt.icon}</span>
                    <span className="text-stone-900 dark:text-white">
                      {opt.title}
                    </span>
                  </div>
                  {isSelected && <span className="text-sky-600 font-bold">✓</span>}
                </button>
              )
            })}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}

/* ─── Main Page Component ─── */

export function ThemePage() {
  const { me } = useAuth()
  const qc = useQueryClient()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)
  const [lang, setLang] = useState<'uz' | 'ru'>('uz')
  const [designChannel, setDesignChannel] = useState<DesignChannel>('table')
  const [tableTab, setTableTab] = useState<TableTabId>('templates')
  const [webappTab, setWebappTab] = useState<WebappTabId>('webapp_presets')
  const [showPreview, setShowPreview] = useState(false)

  const { data: selfResto } = useQuery({
    queryKey: ['admin-restaurant-self-theme'],
    queryFn: async () => (await api.get<Restaurant>('/admin/restaurant')).data,
    enabled: !me?.restaurant_id,
  })

  const { data: serverTheme } = useQuery({
    queryKey: ['theme'],
    queryFn: fetchTheme,
  })

  const { data: templates } = useQuery({
    queryKey: ['templates'],
    queryFn: fetchTemplates,
    staleTime: 10 * 60 * 1000,
  })

  const initial = withDefaults(serverTheme ?? {})
  const history = useThemeHistory(initial)

  useEffect(() => {
    if (serverTheme) {
      history.reset(withDefaults(serverTheme))
    }
  }, [serverTheme])

  // Iframe'ga real-time theme yuborish
  useEffect(() => {
    const w = iframeRef.current?.contentWindow
    if (!w) return
    w.postMessage(
      { type: 'theme-preview', payload: history.theme, mode: designChannel },
      '*'
    )
  }, [history.theme, designChannel])

  // Iframe'ga font link yuborish
  useEffect(() => {
    const font = history.theme.font_family
    if (!font || !FONT_LINKS[font]) return
    const w = iframeRef.current?.contentWindow
    if (!w) return
    w.postMessage(
      {
        type: 'theme-font',
        payload: { family: font, link: FONT_LINKS[font] },
      },
      '*'
    )
  }, [history.theme.font_family])

  // O'zgarishlar bor-yo'qligini tekshirish
  const hasUnsavedChanges = useMemo(() => {
    if (!serverTheme) return false
    const current = JSON.stringify(history.theme)
    const saved = JSON.stringify(withDefaults(serverTheme))
    return current !== saved
  }, [history.theme, serverTheme])

  const save = useMutation({
    mutationFn: () => saveTheme(history.theme),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['theme'] })
      setSavedMsg('✅ Muvaffaqiyatli saqlandi!')
      setTimeout(() => setSavedMsg(null), 2500)
    },
    onError: () => {
      setSavedMsg('❌ Xato yuz berdi')
      setTimeout(() => setSavedMsg(null), 2500)
    },
  })

  const reset = useMutation({
    mutationFn: resetTheme,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['theme'] })
      history.reset(DEFAULT_THEME)
      setSavedMsg("✅ Default'ga qaytarildi")
      setTimeout(() => setSavedMsg(null), 2000)
    },
  })

  const applyTemplate = (tmpl: ThemeTemplate) => {
    history.set({
      template_id: tmpl.id,
      primary_color: tmpl.primary_color,
      accent_color: tmpl.accent_color,
      gradient_from: tmpl.gradient_from,
      gradient_to: tmpl.gradient_to,
      gradient_angle: tmpl.gradient_angle,
      background_type: tmpl.background_type,
      background_color: tmpl.background_color,
      header_style: tmpl.header_style,
      hero_style: tmpl.hero_style,
      category_style: tmpl.category_style,
      card_style: tmpl.card_style,
      cart_style: tmpl.cart_style,
      font_family: tmpl.font_family,
      border_radius: tmpl.border_radius,
      card_shadow: tmpl.card_shadow,
    })
  }

  const scrollPreview = (pos: 'top' | 'cards' | 'bottom') => {
    try {
      const iframe = iframeRef.current
      if (!iframe) return
      const win = iframe.contentWindow
      if (win) {
        if (pos === 'top') {
          win.scrollTo({ top: 0, behavior: 'smooth' })
        } else if (pos === 'cards') {
          win.scrollTo({ top: 260, behavior: 'smooth' })
        } else if (pos === 'bottom') {
          win.scrollTo({ top: 9999, behavior: 'smooth' })
        }
      }
    } catch {
      // Safe fallback
    }
  }

  const smartPatch = (delta: Partial<RestaurantTheme>) => {
    history.patch(delta)

    // Auto scroll preview to the modified section so user instantly sees what changed!
    setTimeout(() => {
      if (delta.header_style || delta.hero_style || delta.category_style) {
        scrollPreview('top')
      } else if (delta.card_style || delta.border_radius || delta.card_shadow) {
        scrollPreview('cards')
      } else if (delta.cart_style) {
        scrollPreview('bottom')
      }
    }, 50)
  }

  const rid = me?.restaurant_id || selfResto?.id || 'demo'
  const iframeUrl = `${getCustomerBaseUrl()}/r/${rid}/preview?mode=${designChannel}`
  const newTabUrl = `${iframeUrl}&theme=${encodeURIComponent(JSON.stringify(history.theme))}`

  return (
    <div className="pb-24 font-outfit space-y-6">
      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Palette className="w-3.5 h-3.5" />
            <span>Mijoz Menyu Dizayni</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Restoran ko'rinishi
          </h1>
          <p className="text-xs sm:text-sm text-[#78716C] dark:text-[#A8A29E] max-w-xl">
            Oshxona stol QR menyusi va Telegram bot WebApp menyusi dizaynini alohida-alohida sozlang.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Lang toggle */}
          <div className="bg-stone-100 dark:bg-stone-800 rounded-2xl border border-stone-200 dark:border-stone-700 p-1 flex gap-1">
            <button
              type="button"
              onClick={() => setLang('uz')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                lang === 'uz'
                  ? 'bg-white dark:bg-stone-900 text-[#292524] dark:text-[#FFB7B2] shadow-soft-sm'
                  : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524]'
              }`}
            >
              UZ
            </button>
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                lang === 'ru'
                  ? 'bg-white dark:bg-stone-900 text-[#292524] dark:text-[#FFB7B2] shadow-soft-sm'
                  : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524]'
              }`}
            >
              RU
            </button>
          </div>

          {/* Undo */}
          <button
            type="button"
            onClick={() => history.undo()}
            disabled={!history.canUndo}
            title="Bekor qilish (Undo)"
            className="p-2.5 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:bg-[#FFE4E1] hover:text-[#292524] text-[#78716C] dark:text-[#A8A29E] disabled:opacity-30 disabled:pointer-events-none transition-all"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Redo */}
          <button
            type="button"
            onClick={() => history.redo()}
            disabled={!history.canRedo}
            title="Qaytarish (Redo)"
            className="p-2.5 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:bg-[#FFE4E1] hover:text-[#292524] text-[#78716C] dark:text-[#A8A29E] disabled:opacity-30 disabled:pointer-events-none transition-all"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {/* Reset */}
          <button
            type="button"
            onClick={() => {
              if (confirm("Default sozlamalarga qaytarilsinmi?"))
                reset.mutate()
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/20 hover:border-rose-200 dark:hover:border-rose-800 text-rose-600 dark:text-rose-400 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset
          </button>

          {/* Preview toggle (mobile) */}
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFE4E1] dark:bg-stone-800 border border-[#FFB7B2]/40 text-xs font-bold text-[#292524] dark:text-[#FFB7B2] transition-all"
          >
            <Eye className="w-3.5 h-3.5" />
            {showPreview ? 'Sozlamalar' : 'Preview'}
          </button>
        </div>
      </div>

      {/* ─── Main Content (CSS Grid for 100% bulletproof sticky preview) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] xl:grid-cols-[1fr_420px] gap-6 items-start">
        {/* Left panel — Channel Switcher, SubTabs & Content */}
        <div
          className={`min-w-0 w-full ${showPreview ? 'hidden lg:block' : ''}`}
        >
          {/* Sticky Top Bar for Channel Switcher & SubTabs */}
          <div className="sticky top-0 z-30 bg-[#FDFCF8]/95 dark:bg-[#1C1917]/95 backdrop-blur-md pt-1 pb-3 mb-4 space-y-3">
            {/* Top Primary Module Switcher: Oshxona QR vs Telegram Bot WebApp */}
            <div className="p-1.5 rounded-3xl bg-stone-100 dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDesignChannel('table')
                    scrollPreview('top')
                  }}
                  className={`py-3 px-3 sm:px-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2.5 transition-all ${
                    designChannel === 'table'
                      ? 'bg-white dark:bg-[#24211E] text-stone-900 dark:text-white shadow-soft-md border border-stone-200/90 dark:border-stone-700 ring-2 ring-emerald-500/20'
                      : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${designChannel === 'table' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-stone-200/60 text-stone-500'}`}>
                    <UtensilsCrossed className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="leading-tight font-extrabold text-xs sm:text-sm">🍽️ Oshxona & Stol QR</div>
                    <div className="text-[10px] font-normal text-stone-400 hidden sm:block">Stol QR menyusi dizayni</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDesignChannel('webapp')
                    scrollPreview('top')
                  }}
                  className={`py-3 px-3 sm:px-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2.5 transition-all ${
                    designChannel === 'webapp'
                      ? 'bg-white dark:bg-[#24211E] text-sky-950 dark:text-sky-200 shadow-soft-md border border-sky-200 dark:border-sky-800 ring-2 ring-sky-500/30'
                      : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${designChannel === 'webapp' ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400' : 'bg-stone-200/60 text-stone-500'}`}>
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="leading-tight font-extrabold text-xs sm:text-sm">📱 Telegram WebApp</div>
                    <div className="text-[10px] font-normal text-stone-400 hidden sm:block">Telegram bot menyusi dizayni</div>
                  </div>
                </button>
              </div>
            </div>

            {/* SubTab bar */}
            {designChannel === 'table' ? (
              <div className="bg-stone-100 dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 p-1.5 flex gap-1.5 shadow-soft-sm overflow-x-auto no-scrollbar">
                {TABLE_TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setTableTab(id)
                      if (id === 'layout' || id === 'templates') scrollPreview('top')
                    }}
                    className={`flex-1 min-w-max inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all duration-200 font-outfit ${
                      tableTab === id
                        ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
                        : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white font-medium'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="bg-sky-50/60 dark:bg-sky-950/40 rounded-2xl border border-sky-200/80 dark:border-sky-900/50 p-1.5 flex gap-1.5 shadow-soft-sm overflow-x-auto no-scrollbar">
                {WEBAPP_TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setWebappTab(id)
                      scrollPreview('top')
                    }}
                    className={`flex-1 min-w-max inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all duration-200 font-outfit ${
                      webappTab === id
                        ? 'bg-sky-100 text-sky-900 border border-sky-300 shadow-soft-sm font-bold dark:bg-sky-900/60 dark:text-sky-200 dark:border-sky-700'
                        : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Tab content */}
          <div className="min-h-[400px]">
            {designChannel === 'table' && (
              <>
                {tableTab === 'templates' && templates && (
                  <TemplatesTab
                    templates={templates}
                    selectedId={history.theme.template_id}
                    onSelect={(tmpl) => {
                      applyTemplate(tmpl)
                      scrollPreview('top')
                    }}
                    lang={lang}
                  />
                )}
                {tableTab === 'templates' && !templates && (
                  <div className="flex items-center justify-center h-40 text-stone-400 dark:text-stone-500">
                    <RefreshCw className="w-5 h-5 animate-spin mr-2" />
                    Templatelar yuklanmoqda...
                  </div>
                )}
                {tableTab === 'colors' && (
                  <ColorsTab theme={history.theme} patch={smartPatch} />
                )}
                {tableTab === 'layout' && (
                  <LayoutTab
                    theme={history.theme}
                    patch={smartPatch}
                    lang={lang}
                  />
                )}
                {tableTab === 'service' && (
                  <ServiceTab
                    theme={history.theme}
                    patch={smartPatch}
                    lang={lang}
                  />
                )}
                {tableTab === 'text' && (
                  <TextTab
                    theme={history.theme}
                    patch={smartPatch}
                    lang={lang}
                  />
                )}
              </>
            )}

            {designChannel === 'webapp' && (
              <>
                {webappTab === 'webapp_presets' && (
                  <WebappPresetsTab
                    theme={history.theme}
                    patch={smartPatch}
                    lang={lang}
                  />
                )}
                {webappTab === 'webapp_cards' && (
                  <WebappCardsTab
                    theme={history.theme}
                    patch={smartPatch}
                    lang={lang}
                  />
                )}
                {webappTab === 'webapp_header' && (
                  <WebappHeaderTab
                    theme={history.theme}
                    patch={smartPatch}
                    lang={lang}
                  />
                )}
                {webappTab === 'webapp_features' && (
                  <WebappFeaturesTab
                    theme={history.theme}
                    patch={smartPatch}
                    lang={lang}
                  />
                )}
              </>
            )}
          </div>
        </div>

        {/* Right panel — Viewport-Fitted Live Phone Preview (Sticky follows scroll) */}
        <aside
          className={`w-full lg:sticky lg:top-24 z-20 self-start ${
            showPreview ? 'block' : 'hidden lg:block'
          }`}
          style={{ position: 'sticky', top: '5.5rem' }}
        >
          <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[2.5rem] border border-stone-200/90 dark:border-stone-800 overflow-hidden shadow-soft-xl flex flex-col h-[calc(100vh-105px)] max-h-[760px] min-h-[500px]">
            {/* Phone Top Header */}
            <div className="px-4 py-3 border-b border-stone-200/80 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <span
                    className={`w-3 h-3 rounded-full ${
                      designChannel === 'webapp'
                        ? 'bg-sky-400 ring-2 ring-sky-400/30'
                        : 'bg-emerald-400 ring-2 ring-emerald-400/30'
                    }`}
                  />
                  <span className="w-3 h-3 rounded-full bg-amber-300" />
                  <span className="w-3 h-3 rounded-full bg-rose-300" />
                </div>
                <span className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8] ml-1 font-outfit">
                  {designChannel === 'webapp'
                    ? '📱 Telegram Bot WebApp'
                    : '🍽️ Oshxona (Stol #4)'}
                </span>
              </div>
              {rid && (
                <a
                  href={newTabUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#292524] dark:text-[#FFB7B2] font-bold hover:underline transition-colors inline-flex items-center gap-1 font-outfit"
                >
                  <span>Yangi oyna</span>
                  <span>↗</span>
                </a>
              )}
            </div>

            {/* Quick Section Focus Bar inside Preview */}
            <div className="px-3 py-1.5 bg-stone-100 dark:bg-stone-900/90 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between gap-1 text-[11px] font-bold shrink-0">
              <span className="text-[#78716C] dark:text-[#A8A29E] text-[10px]">Fokus:</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => scrollPreview('top')}
                  className="px-2 py-0.5 rounded-lg bg-white dark:bg-stone-800 hover:bg-[#FFE4E1] hover:text-[#292524] text-[#78716C] dark:text-stone-300 border border-stone-200 dark:border-stone-700 transition-all text-[10px]"
                >
                  🔝 Tepaga
                </button>
                <button
                  type="button"
                  onClick={() => scrollPreview('cards')}
                  className="px-2 py-0.5 rounded-lg bg-white dark:bg-stone-800 hover:bg-[#FFE4E1] hover:text-[#292524] text-[#78716C] dark:text-stone-300 border border-stone-200 dark:border-stone-700 transition-all text-[10px]"
                >
                  🍱 Taomlar
                </button>
                <button
                  type="button"
                  onClick={() => scrollPreview('bottom')}
                  className="px-2 py-0.5 rounded-lg bg-white dark:bg-stone-800 hover:bg-[#FFE4E1] hover:text-[#292524] text-[#78716C] dark:text-stone-300 border border-stone-200 dark:border-stone-700 transition-all text-[10px]"
                >
                  🛒 Savat
                </button>
              </div>
            </div>

            {/* Responsive Iframe that fits 100% inside screen height */}
            {rid ? (
              <iframe
                ref={iframeRef}
                src={iframeUrl}
                title="preview"
                className="w-full flex-1 bg-slate-50 dark:bg-black border-none"
              />
            ) : (
              <div className="p-12 text-center text-slate-400 dark:text-zinc-500">
                <Eye className="w-8 h-8 mx-auto mb-2 opacity-50" />
                Restoran ID yo'q
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ─── Fixed Bottom Save Bar ─── */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 transition-all duration-300 ${
          hasUnsavedChanges
            ? 'translate-y-0'
            : savedMsg
              ? 'translate-y-0'
              : 'translate-y-full'
        }`}
      >
        <div className="bg-white/95 dark:bg-surface/95 backdrop-blur-lg border-t border-gray-200 dark:border-border shadow-2xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {hasUnsavedChanges && !savedMsg && (
                <>
                  <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-sm text-gray-600 dark:text-text-secondary font-medium">
                    <AlertTriangle className="w-4 h-4 text-amber-500 inline mr-1" />
                    Saqlanmagan o'zgarishlar bor
                  </span>
                </>
              )}
              {savedMsg && (
                <span className="text-sm font-semibold text-green-600">
                  {savedMsg}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (serverTheme) history.reset(withDefaults(serverTheme))
                }}
                className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-border text-sm font-medium text-gray-600 dark:text-text-secondary hover:bg-gray-50 dark:hover:bg-surface-elevated transition-all bg-white dark:bg-surface"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={() => save.mutate()}
                disabled={save.isPending}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent hover:bg-accent/90 text-white text-sm font-semibold shadow-lg shadow-accent/20 hover:shadow-xl disabled:opacity-60 transition-all duration-200"
              >
                <Save className="w-4 h-4" />
                {save.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Always-visible save button (when no unsaved changes bar) */}
      {!hasUnsavedChanges && !savedMsg && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            type="button"
            onClick={() => save.mutate()}
            disabled={save.isPending}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-accent hover:bg-accent/90 text-white text-sm font-semibold shadow-xl shadow-accent/20 hover:shadow-2xl disabled:opacity-60 transition-all duration-200 hover:scale-105"
          >
            <Save className="w-5 h-5" />
            Saqlash
          </button>
        </div>
      )}
    </div>
  )
}
