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
      <div className="flex items-center justify-center p-16 text-slate-500 dark:text-zinc-400 font-mono text-sm">
        Yuklanmoqda...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 shadow-lg dark:shadow-none backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <FileText className="w-3.5 h-3.5" />
            <span>LANDING CMS & KONTENT</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            Landing Sahifasi Boshqaruvi
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-light">
            Bosh sahifadagi barcha matnlar, ijtimoiy havolalar va tarif rejalari
          </p>
        </div>

        <a
          href={typeof window !== 'undefined' && window.location.hostname.includes('sslip.io') ? `${window.location.protocol}//${window.location.hostname.replace(/^super\./, '')}` : (typeof window !== 'undefined' && window.location.hostname.endsWith('zaad.uz') ? 'https://zaad.uz' : '/')}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 dark:border-white/10 rounded-2xl hover:bg-slate-100 dark:hover:bg-zinc-900 text-xs font-bold text-slate-700 dark:text-zinc-200 transition-all uppercase tracking-wider shadow-sm shrink-0"
        >
          <span>Saytni Ko'rish</span>
          <ExternalLink className="w-4 h-4 text-[#10b981]" />
        </a>
      </div>

      {/* Tabs Bar */}
      <div className="flex gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-zinc-900/80 border border-slate-200/60 dark:border-white/5 max-w-md">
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
                  ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-sm border border-slate-200/60 dark:border-white/10'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 text-[#10b981]" />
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
