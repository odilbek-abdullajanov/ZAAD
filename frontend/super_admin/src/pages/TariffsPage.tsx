import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Gem, Sparkles } from 'lucide-react'
import { api, type Tariff } from '../lib/api'
import TariffsTab from './landing/TariffsTab'

interface LandingContentAdmin {
  tariffs: Tariff[]
  default_tariffs: Tariff[]
}

export default function TariffsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['landing-content-admin'],
    queryFn: async () =>
      (await api.get<LandingContentAdmin>('/super/landing/content')).data,
  })

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 gap-3 text-[#78716C] font-medium text-sm font-outfit">
        <div className="w-8 h-8 border-3 border-stone-300 border-t-[#FF857F] rounded-full animate-spin" />
        <span>Tariflar yuklanmoqda...</span>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="p-12 text-center space-y-4 font-outfit bg-white/80 dark:bg-[#24211E]/80 rounded-[2rem] border border-stone-200 dark:border-stone-800 shadow-soft-sm max-w-lg mx-auto mt-10">
        <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-500 mx-auto flex items-center justify-center font-bold text-xl">
          !
        </div>
        <div>
          <h3 className="text-base font-bold text-[#292524] dark:text-[#FDFCF8]">
            Tariflarni yuklashda xatolik yuz berdi
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            {(error as any)?.response?.data?.detail || (error as any)?.message || 'Serverdan maʼlumot olib bo‘lmadi'}
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="px-5 py-2.5 rounded-xl bg-[#FF857F] hover:bg-[#ff716a] text-white text-xs font-bold transition shadow-soft-sm"
        >
          Qayta urinish
        </button>
      </div>
    )
  }

  const landingUrl =
    typeof window !== 'undefined' && window.location.hostname.includes('sslip.io')
      ? `${window.location.protocol}//${window.location.hostname.replace(/^super\./, '')}#pricing`
      : (typeof window !== 'undefined' && window.location.hostname.endsWith('zaad.uz')
          ? 'https://zaad.uz#pricing'
          : '/#pricing')

  return (
    <div className="space-y-6 font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Gem className="w-3.5 h-3.5 text-[#FF857F]" />
            <span>Tariflar & Narxlar</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Tarif Rejalari va Narxlar
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Mijozlarga ko'rinadigan barcha tariflar (Starter, Pro Restoran, Enterprise), ularning oylik narxlari va imkoniyatlari
          </p>
        </div>

        <a
          href={landingUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 border border-stone-200 dark:border-stone-700 rounded-2xl bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-xs font-bold text-[#292524] dark:text-[#FDFCF8] transition-all shadow-soft-sm shrink-0"
        >
          <span>Saytda Ko'rish</span>
          <ExternalLink className="w-4 h-4 text-[#FF857F]" />
        </a>
      </div>

      {/* Tariffs Tab Editor */}
      <TariffsTab
        initial={data.tariffs}
        defaults={data.default_tariffs}
      />
    </div>
  )
}
