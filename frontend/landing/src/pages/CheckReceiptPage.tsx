import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { 
  CheckCircle2, 
  XCircle, 
  Search, 
  ShieldCheck, 
  Printer, 
  ArrowLeft, 
  Calendar, 
  CreditCard, 
  Store, 
  MapPin, 
  Phone, 
  FileText,
  Clock,
  Sparkles,
  ExternalLink,
  ChevronRight
} from 'lucide-react'
import { verifyReceipt, type VerifiedReceipt } from '../lib/api'

function formatMoney(amount: number | string): string {
  const num = Math.round(Number(amount) || 0)
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

function formatDateTime(dtStr?: string | null): string {
  if (!dtStr) return '—'
  try {
    const d = new Date(dtStr)
    return d.toLocaleString('uz-UZ', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return dtStr
  }
}

const paymentLabels: Record<string, string> = {
  cash: 'Naqd pul',
  card: 'Plastik karta (Humo/Uzcard)',
  click: 'Click',
  payme: 'Payme',
  uzum: 'Uzum Bank',
  other: 'Boshqa / Aralash',
}

export default function CheckReceiptPage() {
  const { orderId } = useParams<{ orderId?: string }>()
  const navigate = useNavigate()

  const [receipt, setReceipt] = useState<VerifiedReceipt | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState<string>(orderId || '')

  useEffect(() => {
    if (orderId) {
      loadReceipt(orderId)
    } else {
      setReceipt(null)
      setError(null)
    }
  }, [orderId])

  const loadReceipt = async (id: string) => {
    if (!id.trim()) return
    setLoading(true)
    setError(null)
    try {
      let cleanId = id.trim()
      if (cleanId.includes('/check/')) {
        cleanId = cleanId.split('/check/').pop()?.split('?')[0] || cleanId
      } else if (cleanId.includes('/chek/')) {
        cleanId = cleanId.split('/chek/').pop()?.split('?')[0] || cleanId
      }
      if (cleanId.startsWith('ZAAD_RECEIPT:') || cleanId.includes('_SUM:')) {
        const numMatch = cleanId.match(/#?(\d+)/)
        if (numMatch) {
          cleanId = numMatch[1]
        }
      }
      const data = await verifyReceipt(cleanId)
      setReceipt(data)
    } catch (err: any) {
      console.error('Check receipt error:', err)
      setError(
        err?.response?.data?.detail || 
        "Ushbu raqamli chek tizimda topilmadi yoki chek kodi noto'g'ri kiritilgan."
      )
      setReceipt(null)
    } finally {
      setLoading(false)
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchInput.trim()) return
    navigate(`/check/${encodeURIComponent(searchInput.trim())}`)
  }

  const handlePrint = () => {
    window.print()
  }

  const items = receipt?.items || []
  const subtotal = items.reduce(
    (sum, it) => sum + Number(it.price) * (it.qty || 1),
    0
  )

  return (
    <div className="min-h-screen bg-[#FDFCF8] text-[#292524] flex flex-col selection:bg-[#FFB7B2] selection:text-[#292524]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#292524] text-white flex items-center justify-center font-bold text-lg tracking-wider shadow-sm group-hover:scale-105 transition-transform">
              Z
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-stone-900 leading-none">
                ZAAD<span className="text-[#FFB7B2]">.UZ</span>
              </span>
              <span className="text-[10px] text-stone-500 font-medium tracking-wide">
                Elektron Chek Tizimi
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 px-3 py-1.5 rounded-lg hover:bg-stone-100 transition-colors flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Bosh sahifa</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
        {/* Search Bar */}
        <div className="mb-8">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col sm:flex-row gap-2 max-w-xl mx-auto bg-white p-2 rounded-2xl shadow-sm border border-stone-200"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Chek raqami (masalan: 8) yoki QR-kod ID..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 text-sm bg-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FFB7B2] font-medium"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-[#292524] hover:bg-[#3d3835] text-white rounded-xl text-sm font-bold shadow-soft transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Search className="w-4 h-4" />
              <span>Tekshirish</span>
            </button>
          </form>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-16 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-stone-200 border-t-[#292524] rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-stone-600">
              Chek ma'lumotlari tekshirilmoqda...
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="max-w-xl mx-auto bg-red-50 border border-red-200 rounded-3xl p-6 text-center space-y-3 shadow-soft">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
              <XCircle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-red-900">
              Chek topilmadi yoki tasdiqlanmadi
            </h2>
            <p className="text-xs text-red-700 leading-relaxed max-w-md mx-auto">
              {error}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="text-xs font-bold text-red-800 underline hover:text-red-950"
              >
                Boshqa chek raqamini kiritish
              </button>
            </div>
          </div>
        )}

        {/* Empty State (when visited without orderId) */}
        {!loading && !error && !receipt && (
          <div className="max-w-lg mx-auto text-center py-12 px-4 space-y-5">
            <div className="w-16 h-16 bg-amber-50 border border-amber-200 rounded-3xl flex items-center justify-center mx-auto text-amber-700 shadow-sm">
              <ShieldCheck className="w-9 h-9" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-stone-900 tracking-tight">
                Chek Haqiqiyligini Tekshirish
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">
                Chekdagi QR kodni telefoningiz orqali skaner qiling yoki yuqoridagi maydonga chek raqamini kiriting.
              </p>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 text-left text-xs space-y-2.5 text-stone-700">
              <div className="font-bold flex items-center gap-1.5 text-stone-900">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Ushbu xizmat nima beradi?</span>
              </div>
              <ul className="space-y-1.5 list-disc list-inside text-stone-600">
                <li>Chekning rasman restorandan berilganini tasdiqlaydi</li>
                <li>Xarid qilingan taomlar va to'lov summasini aniq ko'rsatadi</li>
                <li>Chekning elektron nusxasini saqlash imkonini beradi</li>
              </ul>
            </div>
          </div>
        )}

        {/* Verified Receipt Card */}
        {!loading && receipt && (
          <div className="max-w-xl mx-auto space-y-6">
            {/* Authenticity Badge */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-emerald-950 uppercase tracking-wide">
                    Chek Tasdiqlandi
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3 h-3" />
                    Rasmiy chek
                  </span>
                </div>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  Ushbu chek ZAAD Restoran Tizimi orqali ro'yxatga olingan va 100% haqiqiydir.
                </p>
              </div>
            </div>

            {/* Receipt Container */}
            <div className="bg-white rounded-3xl border border-stone-200 shadow-md p-6 sm:p-8 space-y-6 font-mono text-xs select-text">
              {/* Header */}
              <div className="text-center space-y-1 pb-4 border-b border-dashed border-stone-300">
                {receipt.restaurant?.logo_url && (
                  <img
                    src={receipt.restaurant.logo_url}
                    alt={receipt.restaurant.name}
                    className="w-14 h-14 object-cover rounded-2xl mx-auto mb-2 border border-stone-200"
                  />
                )}
                <h2 className="text-xl font-black uppercase tracking-wider text-stone-900 font-sans">
                  {receipt.restaurant?.name || 'ZAAD RESTORAN'}
                </h2>
                {receipt.restaurant?.address && (
                  <div className="flex items-center justify-center gap-1 text-[11px] text-stone-600">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{receipt.restaurant.address}</span>
                  </div>
                )}
                {receipt.restaurant?.phone && (
                  <div className="flex items-center justify-center gap-1 text-[11px] text-stone-600">
                    <Phone className="w-3.5 h-3.5" />
                    <span>Tel: {receipt.restaurant.phone}</span>
                  </div>
                )}
              </div>

              {/* Receipt Metadata */}
              <div className="grid grid-cols-2 gap-2 text-[11px] py-1 border-b border-dashed border-stone-300">
                <div>
                  <span className="text-stone-500 block">Chek raqami:</span>
                  <span className="font-black text-sm text-stone-900">
                    #{receipt.order_number}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-stone-500 block">Holati:</span>
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    <CheckCircle2 className="w-3 h-3" />
                    To'langan
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 block">Sana & Vaqt:</span>
                  <span className="font-semibold text-stone-800">
                    {formatDateTime(receipt.paid_at || receipt.created_at)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-stone-500 block">Joylashuv:</span>
                  <span className="font-bold text-stone-800">
                    {receipt.table_number
                      ? `Stol #${receipt.table_number}`
                      : receipt.room_name
                      ? `Xona: ${receipt.room_name}`
                      : 'Olib ketish'}
                  </span>
                </div>
                {receipt.customer_name && receipt.customer_name !== 'Mijoz' && (
                  <div>
                    <span className="text-stone-500 block">Mijoz:</span>
                    <span className="font-semibold text-stone-800">{receipt.customer_name}</span>
                  </div>
                )}
                <div className="text-right">
                  <span className="text-stone-500 block">To'lov turi:</span>
                  <span className="font-bold text-stone-800">
                    {paymentLabels[receipt.payment_method] || receipt.payment_method || 'Naqd pul'}
                  </span>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-2">
                <div className="flex justify-between font-bold text-stone-500 text-[11px] uppercase border-b border-stone-300 pb-1.5">
                  <span className="flex-1">Taom / Mahsulot</span>
                  <span className="w-12 text-center">Soni</span>
                  <span className="w-20 text-right">Narx</span>
                  <span className="w-24 text-right">Jami</span>
                </div>

                <div className="space-y-1.5 py-1">
                  {items.map((it, idx) => {
                    const itemTotal = Number(it.price) * (it.qty || 1)
                    return (
                      <div
                        key={idx}
                        className="flex justify-between items-baseline text-xs text-stone-800"
                      >
                        <span className="flex-1 font-semibold pr-2">
                          {it.name_uz}
                        </span>
                        <span className="w-12 text-center font-bold text-stone-600">
                          {it.qty}
                        </span>
                        <span className="w-20 text-right text-stone-600 text-[11px]">
                          {formatMoney(it.price)}
                        </span>
                        <span className="w-24 text-right font-black text-stone-900">
                          {formatMoney(itemTotal)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Totals */}
              <div className="border-t border-dashed border-stone-300 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Oraliq jami:</span>
                  <span className="font-bold">{formatMoney(subtotal)} so'm</span>
                </div>

                {receipt.discount_amount > 0 && (
                  <div className="flex justify-between text-red-600 font-bold">
                    <span>Chegirma:</span>
                    <span>-{formatMoney(receipt.discount_amount)} so'm</span>
                  </div>
                )}

                {receipt.service_fee_amount > 0 && (
                  <div className="flex justify-between text-stone-600">
                    <span>
                      Xizmat haqi ({receipt.service_fee_percent}%):
                    </span>
                    <span className="font-semibold">
                      +{formatMoney(receipt.service_fee_amount)} so'm
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-base font-black text-stone-900 border-t-2 border-stone-900 pt-2 mt-2">
                  <span>JAMI TO'LOV:</span>
                  <span>{formatMoney(receipt.total_amount)} so'm</span>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center pt-3 border-t border-dashed border-stone-300 text-[10px] text-stone-500 space-y-1">
                <p className="font-bold text-stone-700">
                  Xaridingiz uchun rahmat!
                </p>
                <p>
                  Ushbu chek elektron shaklda rasman tasdiqlangan.
                </p>
                <p className="text-[9px] text-stone-400">
                  ID: {receipt.id}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 py-3 px-4 bg-[#292524] hover:bg-[#3d3835] text-white rounded-2xl text-xs font-bold shadow-soft flex items-center justify-center gap-2 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Chop etish / Saqlash</span>
              </button>

              {receipt.restaurant?.id && (
                <a
                  href={`https://menu.zaad.uz/r/${receipt.restaurant.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-800 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <Store className="w-4 h-4 text-stone-600" />
                  <span>Restoran Menyu & Sharh</span>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                </a>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white py-6 mt-12 text-center text-xs text-stone-500">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            © {new Date().getFullYear()} ZAAD.UZ · Barcha huquqlar himoyalangan
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <Link to="/" className="hover:text-stone-900 transition-colors">
              Platforma haqida
            </Link>
            <Link to="/register" className="hover:text-stone-900 transition-colors">
              Restoranni ulash
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
