import { useState } from 'react'
import { Bell, CreditCard, X, CheckCircle2, Droplet, BookOpen, HelpCircle, Sparkles, DollarSign, Smartphone } from 'lucide-react'
import { callWaiter, requestBill } from '../lib/api'

interface Props {
  open: boolean
  onClose: () => void
  restaurantId: string
  placeType: 'table' | 'room' | 'general'
  placeId: string
  placeLabel?: string
  lang: 'uz' | 'ru'
}

const WAITER_REASONS = [
  { id: 'water', labelUz: '💧 Suv / Salfetka', labelRu: '💧 Вода / Салфетки', icon: Droplet },
  { id: 'menu', labelUz: '📖 Yangi menyu', labelRu: '📖 Меню', icon: BookOpen },
  { id: 'question', labelUz: '❓ Savol bor', labelRu: '❓ Вопрос официанту', icon: HelpCircle },
  { id: 'clean', labelUz: '🧹 Tozalash / Yordam', labelRu: '🧹 Уборка стола', icon: Sparkles },
]

const BILL_METHODS = [
  { id: 'cash', labelUz: '💵 Naqd pul', labelRu: '💵 Наличные', icon: DollarSign },
  { id: 'card', labelUz: '💳 Plastik karta (Terminal)', labelRu: '💳 Терминал / Карта', icon: CreditCard },
  { id: 'online', labelUz: '📱 Click / Payme / Uzum', labelRu: '📱 Онлайн оплата', icon: Smartphone },
]

export default function WaiterCallModal({
  open,
  onClose,
  restaurantId,
  placeType,
  placeId,
  placeLabel,
  lang,
}: Props) {
  const [activeTab, setActiveTab] = useState<'call' | 'bill'>('call')
  const [selectedReason, setSelectedReason] = useState<string>('💧 Suv / Salfetka')
  const [selectedBillMethod, setSelectedBillMethod] = useState<string>('💳 Plastik karta (Terminal)')
  const [customNote, setCustomNote] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (!open) return null

  const handleSend = async () => {
    setIsLoading(true)
    setErrorMsg(null)

    try {
      const payload: { table_id?: string; room_id?: string; note?: string } = {}
      if (placeType === 'table') {
        payload.table_id = placeId
      } else if (placeType === 'room') {
        payload.room_id = placeId
      }

      if (activeTab === 'call') {
        payload.note = customNote.trim() ? `${selectedReason} (${customNote.trim()})` : selectedReason
        await callWaiter(restaurantId, payload)
      } else {
        payload.note = customNote.trim() ? `${selectedBillMethod} (${customNote.trim()})` : selectedBillMethod
        await requestBill(restaurantId, payload)
      }

      setIsSuccess(true)
      setTimeout(() => {
        setIsSuccess(false)
        onClose()
      }, 2400)
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || (lang === 'uz' ? 'Xatolik yuz berdi. Qayta urinib ko\'ring.' : 'Произошла ошибка. Попробуйте еще раз.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full sm:max-w-md bg-white dark:bg-[#1E1B18] rounded-t-[2.2rem] sm:rounded-[2.2rem] shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-stone-100 dark:border-stone-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 flex items-center justify-center text-[#292524] dark:text-[#FFB7B2]">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-stone-900 dark:text-stone-50 leading-tight">
                {lang === 'uz' ? 'Ofitsiant xizmati' : 'Сервис официанта'}
              </h3>
              <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 mt-0.5">
                {placeLabel || (placeType === 'table' ? `Stol #${placeId}` : placeType === 'room' ? `Xona: ${placeId}` : 'Mijoz')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success View */}
        {isSuccess ? (
          <div className="p-10 text-center space-y-3 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center text-3xl font-bold">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h4 className="text-lg font-bold text-stone-900 dark:text-stone-50">
              {activeTab === 'call' 
                ? (lang === 'uz' ? 'Ofitsiant chaqirildi!' : 'Официант вызван!')
                : (lang === 'uz' ? 'Hisob so\'raldi!' : 'Счет запрошен!')}
            </h4>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-xs mx-auto">
              {lang === 'uz' 
                ? 'Ofitsiant terminaliga xabar yetkazildi. Tez orada stolingizga yetib keladi.'
                : 'Оповещение отправлено на терминал официанта. Скоро к вам подойдут.'}
            </p>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            {/* Tabs: Chaqirish / Hisob */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-stone-100 dark:bg-stone-900/80 border border-stone-200/60 dark:border-stone-800">
              <button
                type="button"
                onClick={() => setActiveTab('call')}
                className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                  activeTab === 'call'
                    ? 'bg-white dark:bg-[#2A2622] text-[#292524] dark:text-[#FFB7B2] shadow-sm'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900'
                }`}
              >
                <Bell className="w-4 h-4" />
                <span>{lang === 'uz' ? 'Ofitsiant' : 'Официант'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('bill')}
                className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                  activeTab === 'bill'
                    ? 'bg-white dark:bg-[#2A2622] text-[#292524] dark:text-[#FFB7B2] shadow-sm'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>{lang === 'uz' ? 'Hisob so\'rash' : 'Счет'}</span>
              </button>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            {/* Content for Call */}
            {activeTab === 'call' && (
              <div className="space-y-3">
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                  {lang === 'uz' ? 'Sababni tanlang:' : 'Выберите причину:'}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {WAITER_REASONS.map((r) => {
                    const isSelected = selectedReason === (lang === 'uz' ? r.labelUz : r.labelRu)
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedReason(lang === 'uz' ? r.labelUz : r.labelRu)}
                        className={`p-3 rounded-2xl border text-left text-xs font-semibold transition-all flex items-center gap-2.5 ${
                          isSelected
                            ? 'bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 border-[#FFB7B2] text-[#292524] dark:text-[#FFB7B2] shadow-sm ring-1 ring-[#FFB7B2]'
                            : 'bg-stone-50 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-stone-300'
                        }`}
                      >
                        <r.icon className="w-4 h-4 shrink-0 text-[#292524] dark:text-[#FFB7B2]" />
                        <span className="truncate">{lang === 'uz' ? r.labelUz : r.labelRu}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Content for Bill */}
            {activeTab === 'bill' && (
              <div className="space-y-3">
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                  {lang === 'uz' ? 'To\'lov usulini tanlang:' : 'Способ оплаты:'}
                </label>
                <div className="space-y-2">
                  {BILL_METHODS.map((m) => {
                    const isSelected = selectedBillMethod === (lang === 'uz' ? m.labelUz : m.labelRu)
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedBillMethod(lang === 'uz' ? m.labelUz : m.labelRu)}
                        className={`w-full p-3.5 rounded-2xl border text-left text-xs font-semibold transition-all flex items-center justify-between ${
                          isSelected
                            ? 'bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 border-[#FFB7B2] text-[#292524] dark:text-[#FFB7B2] shadow-sm ring-1 ring-[#FFB7B2]'
                            : 'bg-stone-50 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <m.icon className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" />
                          <span>{lang === 'uz' ? m.labelUz : m.labelRu}</span>
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Optional Note */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                {lang === 'uz' ? 'Qo\'shimcha izoh (ixtiyoriy):' : 'Примечание (необязательно):'}
              </label>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder={lang === 'uz' ? 'Masalan: tezroq iltimos...' : 'Например: побыстрее...'}
                maxLength={100}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/60 text-stone-900 dark:text-stone-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#FFB7B2]"
              />
            </div>

            {/* Action Button */}
            <button
              type="button"
              onClick={handleSend}
              disabled={isLoading}
              className="w-full py-4 rounded-2xl bg-[#292524] hover:bg-[#3D3835] active:scale-[0.99] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#FFA9A3] dark:text-[#292524] font-bold text-sm shadow-soft-md transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Bell className="w-4 h-4" />
              <span>
                {isLoading
                  ? (lang === 'uz' ? 'Yuborilmoqda...' : 'Отправка...')
                  : activeTab === 'call'
                  ? (lang === 'uz' ? 'Ofitsiantni chaqirish 🛎️' : 'Вызвать официанта 🛎️')
                  : (lang === 'uz' ? 'Hisobni keltirish 💳' : 'Принести счет 💳')}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
