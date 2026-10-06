import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Sparkles,
  UtensilsCrossed,
  Printer,
  Bot,
  CheckCircle2,
  ChevronRight,
  X,
  Store,
  Layers,
  ChefHat,
  ArrowRight,
  Loader2,
  QrCode,
} from 'lucide-react'
import QRCode from 'qrcode'
import { Link } from 'react-router-dom'
import { onboardingApi, type OnboardingStatus, type QRSheetItem } from '@/lib/api'

interface Props {
  onSuccessRefresh?: () => void
}

export function OnboardingWizard({ onSuccessRefresh }: Props) {
  const queryClient = useQueryClient()
  const [isDismissed, setIsDismissed] = useState(() => {
    return localStorage.getItem('zaad_onboarding_dismissed') === 'true'
  })
  const [printModalOpen, setPrintModalOpen] = useState(false)
  const [qrImages, setQrImages] = useState<Record<string, string>>({})
  const [generatingQrs, setGeneratingQrs] = useState(false)

  const { data: status, isLoading } = useQuery<OnboardingStatus>({
    queryKey: ['onboarding-status'],
    queryFn: onboardingApi.getStatus,
    refetchInterval: 15000,
  })

  const { data: qrSheets } = useQuery<QRSheetItem[]>({
    queryKey: ['onboarding-qr-sheets'],
    queryFn: onboardingApi.getQRSheets,
    enabled: printModalOpen,
  })

  // QR kodlarni dataURL ga aylantirish
  useEffect(() => {
    if (!printModalOpen || !qrSheets || qrSheets.length === 0) return

    setGeneratingQrs(true)
    const promises = qrSheets.map(async (sheet) => {
      try {
        const url = await QRCode.toDataURL(sheet.qr_url, {
          width: 250,
          margin: 1,
          color: {
            dark: '#292524',
            light: '#FFFFFF',
          },
        })
        return { id: sheet.id, url }
      } catch (err) {
        console.error('QR code generation error:', err)
        return { id: sheet.id, url: '' }
      }
    })

    Promise.all(promises).then((results) => {
      const map: Record<string, string> = {}
      results.forEach((r) => {
        if (r.url) map[r.id] = r.url
      })
      setQrImages(map)
      setGeneratingQrs(false)
    })
  }, [printModalOpen, qrSheets])

  const seedMutation = useMutation({
    mutationFn: (templateType: string) =>
      onboardingApi.seedTemplate({
        template_type: templateType,
        seed_tables: true,
        seed_rooms: true,
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['onboarding-status'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['menu_items'] })
      queryClient.invalidateQueries({ queryKey: ['tables'] })
      queryClient.invalidateQueries({ queryKey: ['onboarding-qr-sheets'] })
      onSuccessRefresh?.()
      alert(data.message)
    },
    onError: (err: any) => {
      alert(`Xatolik yuz berdi: ${err?.response?.data?.detail || err.message}`)
    },
  })

  if (isLoading || !status) return null

  // Agar 100% tayyor bo'lsa va foydalanuvchi yopgan bo'lsa, ko'rsatmaslik
  if (status.percent_complete === 100 && isDismissed) return null

  const handleDismiss = () => {
    setIsDismissed(true)
    localStorage.setItem('zaad_onboarding_dismissed', 'true')
  }

  return (
    <div className="rounded-3xl p-6 sm:p-7 bg-white dark:bg-[#24211E] border-2 border-[#FFB7B2]/70 dark:border-[#FFB7B2]/30 shadow-soft-lg relative overflow-hidden font-outfit mb-6">
      {/* Background Soft Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-[#FFE4E1]/50 dark:bg-[#FFB7B2]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 relative z-10">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 border border-[#FFB7B2]/60 text-[#292524] dark:text-[#FFB7B2] text-xs font-bold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-[#FF857F]" />
            <span>1 Soatda Restoranni Ishga Tushirish (White-Glove Onboarding)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#292524] dark:text-[#FDFCF8]">
            Restoranni Faollashtirish Ustasi
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 font-normal">
            Barcha bosqichlarni bajaring va restoraningiz QR-menyu, ofitsiant boti va kassa chekiga 100% tayyor bo‘ladi.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <span className="text-xs text-stone-500 dark:text-stone-400 font-semibold block">
              Tayyorlik darajasi
            </span>
            <span className="text-xl font-extrabold text-[#292524] dark:text-[#FFB7B2]">
              {status.percent_complete}%
            </span>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 text-stone-500 flex items-center justify-center transition-all cursor-pointer"
            title="Eslatmani yashirish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden mb-6 relative z-10 border border-stone-200/50">
        <div
          className="h-full bg-gradient-to-r from-[#FFB7B2] to-[#FF857F] transition-all duration-500 rounded-full"
          style={{ width: `${Math.max(status.percent_complete, 5)}%` }}
        />
      </div>

      {/* 4 Steps Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6 relative z-10">
        {/* Step 1: Menyu */}
        <div
          className={`p-4 rounded-2xl border transition-all ${
            status.has_menu
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200'
              : 'bg-stone-50 dark:bg-stone-800/50 border-stone-200 dark:border-stone-700 text-[#292524] dark:text-stone-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              1-Qadam
            </span>
            {status.has_menu ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-[#FF857F] animate-pulse" />
            )}
          </div>
          <h4 className="text-sm font-bold mb-1">Menyu va Taomlar</h4>
          <p className="text-xs opacity-80 leading-relaxed">
            {status.has_menu
              ? `${status.menu_items_count} ta taom kiritilgan ✓`
              : 'Menyuga taomlar qo‘shing yoki 1-bosishda yuklang'}
          </p>
        </div>

        {/* Step 2: Stollar */}
        <div
          className={`p-4 rounded-2xl border transition-all ${
            status.has_tables
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200'
              : 'bg-stone-50 dark:bg-stone-800/50 border-stone-200 dark:border-stone-700 text-[#292524] dark:text-stone-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              2-Qadam
            </span>
            {status.has_tables ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-[#FF857F] animate-pulse" />
            )}
          </div>
          <h4 className="text-sm font-bold mb-1">Stollar va VIP xonalar</h4>
          <p className="text-xs opacity-80 leading-relaxed">
            {status.has_tables
              ? `${status.tables_count} ta stol, ${status.rooms_count} ta VIP xona ✓`
              : 'Stollar ro‘yxatini tuzing'}
          </p>
        </div>

        {/* Step 3: QR Chop etish */}
        <div
          className={`p-4 rounded-2xl border transition-all ${
            status.has_tables
              ? 'bg-stone-50 dark:bg-stone-800/50 border-stone-200 dark:border-stone-700 text-[#292524] dark:text-stone-200'
              : 'opacity-60 bg-stone-50 border-stone-200 text-stone-400'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              3-Qadam
            </span>
            <Printer className="w-4 h-4 text-stone-500" />
          </div>
          <h4 className="text-sm font-bold mb-1">QR Stikerlar</h4>
          <p className="text-xs opacity-80 leading-relaxed">
            Stollar uchun QR-kodlarni bir marta bosishda chop eting
          </p>
        </div>

        {/* Step 4: Bot & Kassa */}
        <div
          className={`p-4 rounded-2xl border transition-all ${
            status.has_bot || status.has_fiscal
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200'
              : 'bg-stone-50 dark:bg-stone-800/50 border-stone-200 dark:border-stone-700 text-[#292524] dark:text-stone-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              4-Qadam
            </span>
            {status.has_bot ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <Bot className="w-4 h-4 text-stone-500" />
            )}
          </div>
          <h4 className="text-sm font-bold mb-1">Telegram Bot & DSQ</h4>
          <p className="text-xs opacity-80 leading-relaxed">
            {status.has_bot
              ? `@${status.bot_username || 'bot'} ulangan ✓`
              : 'Ofitsiant boti va Soliq kassa cheki'}
          </p>
        </div>
      </div>

      {/* Action Buttons: 1-Click Template Seeders & Print */}
      <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#1E1B18] border border-stone-200 dark:border-stone-800 flex flex-col md:flex-row items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFE4E1] text-[#292524] flex items-center justify-center shrink-0">
            <ChefHat className="w-5 h-5 text-[#292524]" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-[#292524] dark:text-[#FDFCF8]">
              Vaqtni tejang: 1-bosishda tayyor restoran shablonini yuklang
            </h4>
            <p className="text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 font-normal">
              14 ta milliy taom, rasmiy DSQ MXIK kodlari, narxlar, 10 ta stol va 3 ta VIP xona avtomatik kiritiladi.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto shrink-0 justify-end">
          <button
            type="button"
            disabled={seedMutation.isPending}
            onClick={() => seedMutation.mutate('choyxona_milliy')}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:text-[#292524] text-xs font-bold transition-all shadow-soft active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {seedMutation.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <UtensilsCrossed className="w-3.5 h-3.5" />
            )}
            <span>🍲 Milliy Choyxona Shablonini Yuklash</span>
          </button>

          <button
            type="button"
            disabled={seedMutation.isPending}
            onClick={() => seedMutation.mutate('fastfood_cafe')}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-[#292524] dark:text-stone-200 border border-stone-200 dark:border-stone-700 text-xs font-bold transition-all shadow-soft-sm active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>🍔 Fast-Food / Kafe</span>
          </button>

          <button
            type="button"
            onClick={() => setPrintModalOpen(true)}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[#FFE4E1] hover:bg-[#ffd2ce] text-[#292524] text-xs font-bold transition-all shadow-soft-sm active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#292524]" />
            <span>🖨️ QR Stikerlarni Chop Etish</span>
          </button>
        </div>
      </div>

      {/* Print QR Sheets Modal */}
      {printModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#24211E] rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-soft-xl border border-stone-200 dark:border-stone-800 overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-[#FF857F]" />
                  <span>Stollar va Xonalar Uchun QR-Menyu Stikerlari</span>
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Ushbu varaqni to‘g‘ridan-to‘g‘ri printerdan chiqaring yoki PDF formatida saqlang.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#292524] text-white text-xs font-bold flex items-center gap-2 hover:bg-stone-800 cursor-pointer shadow-soft"
                >
                  <Printer className="w-4 h-4" />
                  <span>Chop Etish (Print)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 text-stone-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Cards Grid */}
            <div className="p-6 overflow-y-auto flex-1 bg-stone-100/50 dark:bg-[#1A1815]">
              {generatingQrs ? (
                <div className="flex items-center justify-center py-16 gap-3 text-stone-500 font-medium text-sm">
                  <Loader2 className="w-5 h-5 animate-spin text-[#FFB7B2]" />
                  <span>QR kodlar tayyorlanmoqda...</span>
                </div>
              ) : !qrSheets || qrSheets.length === 0 ? (
                <div className="text-center py-12 text-stone-500 text-sm">
                  Hozircha hech qanday stol yoki xona mavjud emas. Avval shablonni yuklang yoki stollar qo‘shing.
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 print:grid-cols-3 print:gap-4">
                  {qrSheets.map((item) => {
                    const qrSrc = qrImages[item.id]
                    return (
                      <div
                        key={item.id}
                        className="p-5 rounded-2xl bg-white border-2 border-dashed border-stone-300 shadow-soft-sm flex flex-col items-center text-center text-[#292524]"
                      >
                        <div className="w-full flex items-center justify-between text-[11px] font-bold text-stone-400 mb-2 border-b border-stone-100 pb-1.5">
                          <span>ZAAD.UZ</span>
                          <span>{item.type === 'room' ? 'VIP XONA' : 'STOL'}</span>
                        </div>

                        <div className="my-2 p-2 rounded-xl bg-white border border-stone-200 shadow-soft-sm">
                          {qrSrc ? (
                            <img
                              src={qrSrc}
                              alt={item.label}
                              className="w-36 h-36 object-contain"
                            />
                          ) : (
                            <div className="w-36 h-36 bg-stone-100 flex items-center justify-center text-xs text-stone-400">
                              QR yuklanmoqda...
                            </div>
                          )}
                        </div>

                        <h4 className="text-base font-extrabold text-[#292524] tracking-tight mt-1">
                          {item.label}
                        </h4>
                        <span className="text-[11px] font-semibold text-stone-500 mb-2">
                          {item.sub_label}
                        </span>

                        <div className="mt-auto pt-2 border-t border-stone-100 w-full text-[10px] text-stone-500 font-medium">
                          📲 Telefon kamerangizni QR-kodga qarating va menyuni oching!
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
