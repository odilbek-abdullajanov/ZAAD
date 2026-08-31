import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Save, Settings as SettingsIcon, Bot, Mail, Phone } from 'lucide-react'
import { api, type PlatformSetting } from '../lib/api'

export default function SettingsPage() {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    site_name: 'ZAAD',
    support_email: '',
    support_phone: '',
    support_telegram: '',
    lead_bot_token: '',
    lead_notify_chat_ids: '',
  })
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const { data } = useQuery({
    queryKey: ['platform-settings'],
    queryFn: async () => (await api.get<PlatformSetting>('/super/settings')).data,
  })

  useEffect(() => {
    if (data) {
      setForm({
        site_name: data.site_name || 'ZAAD',
        support_email: data.support_email || '',
        support_phone: data.support_phone || '',
        support_telegram: data.support_telegram || '',
        lead_bot_token: data.lead_bot_token || '',
        lead_notify_chat_ids: (data.lead_notify_chat_ids || []).join(', '),
      })
    }
  }, [data])

  const save = useMutation({
    mutationFn: async () => {
      const ids = form.lead_notify_chat_ids
        .split(',')
        .map((x) => parseInt(x.trim(), 10))
        .filter((x) => !isNaN(x))

      const { data: updated } = await api.put<PlatformSetting>(
        '/super/settings',
        {
          site_name: form.site_name,
          support_email: form.support_email || null,
          support_phone: form.support_phone || null,
          support_telegram: form.support_telegram || null,
          lead_bot_token: form.lead_bot_token || null,
          lead_notify_chat_ids: ids,
        }
      )
      return updated
    },
    onSuccess: (updated) => {
      qc.setQueryData(['platform-settings'], updated)
      setSavedMsg('✅ Sozlamalar muvaffaqiyatli saqlandi')
      setTimeout(() => setSavedMsg(null), 3000)
    },
    onError: (e: any) => {
      setSavedMsg('❌ ' + (e?.response?.data?.detail || 'Xato yuz berdi'))
      setTimeout(() => setSavedMsg(null), 4000)
    },
  })

  return (
    <div className="space-y-6 font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>Global Konfiguratsiya</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Platforma Sozlamalari
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Aloqa kontaktlari va administratorlar bildirishnoma botlari sozlamalari
          </p>
        </div>
      </div>

      {/* Main Settings Card */}
      <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-4 shadow-soft-sm">
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
            Platforma Nomi *
          </label>
          <input
            type="text"
            value={form.site_name}
            onChange={(e) => setForm({ ...form, site_name: e.target.value })}
            className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-stone-400" />
              <span>Qo'llab-quvvatlash Emaili</span>
            </label>
            <input
              type="email"
              value={form.support_email}
              onChange={(e) => setForm({ ...form, support_email: e.target.value })}
              placeholder="support@zaad.uz"
              className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-stone-400" />
              <span>Qo'llab-quvvatlash Telefoni</span>
            </label>
            <input
              type="tel"
              value={form.support_phone}
              onChange={(e) => setForm({ ...form, support_phone: e.target.value })}
              placeholder="+998 90 123 45 67"
              className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
            Support Telegram (@username)
          </label>
          <input
            type="text"
            value={form.support_telegram}
            onChange={(e) => setForm({ ...form, support_telegram: e.target.value })}
            placeholder="@zaad_support"
            className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
          />
        </div>
      </div>

      {/* Lead Notification Bot Card */}
      <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-4 shadow-soft-sm">
        <div>
          <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2]" />
            <span>Murojaatlar Bildirishnoma Boti</span>
          </h3>
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-1 leading-relaxed">
            Yangi lid yoki murojaat kelganda Super Adminlarga Telegram orqali xabar yuborish uchun bot tokeni va Chat ID'lar.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
            Bot Tokeni
          </label>
          <input
            type="text"
            value={form.lead_bot_token}
            onChange={(e) => setForm({ ...form, lead_bot_token: e.target.value })}
            placeholder="1234567890:AAAAA..."
            className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white font-mono text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
            Admin Chat ID'lari (vergul bilan ajratilgan)
          </label>
          <input
            type="text"
            value={form.lead_notify_chat_ids}
            onChange={(e) => setForm({ ...form, lead_notify_chat_ids: e.target.value })}
            placeholder="123456789, 987654321"
            className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white font-mono text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all"
          />
          <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] mt-1.5">
            Telegram ID raqamingizni bilish uchun <a href="https://t.me/userinfobot" target="_blank" rel="noreferrer" className="text-[#292524] dark:text-[#FFB7B2] underline font-semibold">@userinfobot</a> ga kiring.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs sm:text-sm tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95 font-outfit"
        >
          <Save className="w-4 h-4" />
          <span>{save.isPending ? 'Saqlanmoqda...' : 'Sozlamalarni Saqlash'}</span>
        </button>
        {savedMsg && (
          <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
            {savedMsg}
          </span>
        )}
      </div>
    </div>
  )
}
