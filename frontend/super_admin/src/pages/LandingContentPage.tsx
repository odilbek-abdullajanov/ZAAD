import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, FileText, Gem, Link2, Sparkles } from 'lucide-react'
import { api, type SocialLink, type Tariff } from '../lib/api'
import TextsTab from './landing/TextsTab'
import SocialLinksTab from './landing/SocialLinksTab'
import TariffsTab from './landing/TariffsTab'

interface TextEntry {
  uz: string
  ru: string
}

interface LandingContentAdmin {
  defaults: Record<string, TextEntry>
  overrides: Record<string, TextEntry>
  sections: Record<string, string[]>
  social_links: SocialLink[]
  tariffs: Tariff[]
  default_social_links: SocialLink[]
  default_tariffs: Tariff[]
}

type TabId = 'texts' | 'social' | 'tariffs'

const TABS: { id: TabId; label: string; icon: typeof FileText }[] = [
  { id: 'texts', label: 'Matnlar', icon: FileText },
  { id: 'social', label: 'Aloqa havolalari', icon: Link2 },
  { id: 'tariffs', label: 'Tariflar', icon: Gem },
]

export default function LandingContentPage() {
  const [tab, setTab] = useState<TabId>('texts')
  const { data, isLoading } = useQuery({
    queryKey: ['landing-content-admin'],
    queryFn: async () =>
      (await api.get<LandingContentAdmin>('/super/landing/content')).data,
  })

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center p-16 text-[#78716C] font-medium text-sm font-outfit">
        Yuklanmoqda...
      </div>
    )
  }

  return (
    <div className="space-y-6 font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <FileText className="w-3.5 h-3.5" />
            <span>Landing CMS & Kontent</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Landing Sahifasi Boshqaruvi
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Bosh sahifadagi barcha matnlar, ijtimoiy havolalar va tarif rejalari
          </p>
        </div>

        <a
          href={typeof window !== 'undefined' && window.location.hostname.includes('sslip.io') ? `${window.location.protocol}//${window.location.hostname.replace(/^super\./, '')}` : (typeof window !== 'undefined' && window.location.hostname.endsWith('zaad.uz') ? 'https://zaad.uz' : '/')}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 border border-stone-200 dark:border-stone-700 rounded-2xl bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-xs font-bold text-[#292524] dark:text-[#FDFCF8] transition-all shadow-soft-sm shrink-0"
        >
          <span>Saytni Ko'rish</span>
          <ExternalLink className="w-4 h-4 text-[#FF857F]" />
        </a>
      </div>

      {/* Tabs Bar */}
      <div className="flex gap-2 p-1.5 rounded-2xl bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 max-w-md">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2.5 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
                active
                  ? 'bg-white dark:bg-stone-800 text-[#292524] dark:text-white shadow-soft-sm border border-stone-200 dark:border-stone-700'
                  : 'text-[#78716C] dark:text-stone-400 hover:text-[#292524] dark:hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#292524] dark:text-[#FFB7B2]' : 'text-stone-400'}`} />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      <div>
        {tab === 'texts' && (
          <TextsTab
            defaults={data.defaults}
            overrides={data.overrides}
            sections={data.sections}
          />
        )}
        {tab === 'social' && (
          <SocialLinksTab
            initial={data.social_links}
            defaults={data.default_social_links}
          />
        )}
        {tab === 'tariffs' && (
          <TariffsTab
            initial={data.tariffs}
            defaults={data.default_tariffs}
          />
        )}
      </div>
    </div>
  )
}
