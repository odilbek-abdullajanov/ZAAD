import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, Mail, Phone, Save, Settings as SettingsIcon, ShieldCheck } from 'lucide-react'
import { api, type PlatformSetting } from '../lib/api'

export default function SettingsPage() {
  const qc = useQueryClient()
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const { data: setting } = useQuery({
    queryKey: ['platform-settings'],
    queryFn: async () =>
      (await api.get<PlatformSetting>('/super/settings')).data,
  })

  const [form, setForm] = useState({
    site_name: '',
    support_email: '',
    support_phone: '',
    support_telegram: '',
    lead_bot_token: '',
    lead_notify_chat_ids: '',
  })

  useEffect(() => {
    if (setting) {
      setForm({
        site_name: setting.site_name,
        support_email: setting.support_email ?? '',
        support_phone: setting.support_phone ?? '',
        support_telegram: setting.support_telegram ?? '',
        lead_bot_token: setting.lead_bot_token ?? '',
        lead_notify_chat_ids: setting.lead_notify_chat_ids.join(', '),
      })
    }
  }, [setting])

  const save = useMutation({
    mutationFn: async () => {
      const chatIds = form.lead_notify_chat_ids
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map(Number)
        .filter((n) => !Number.isNaN(n))
      await api.patch('/super/settings', {
        site_name: form.site_name.trim(),
        support_email: form.support_email.trim() || null,
        support_phone: form.support_phone.trim() || null,
        support_telegram: form.support_telegram.trim() || null,
        lead_bot_token: form.lead_bot_token.trim() || null,
        lead_notify_chat_ids: chatIds,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platform-settings'] })
      setSavedMsg('✅ Sozlamalar muvaffaqiyatli saqlandi')
      setTimeout(() => setSavedMsg(null), 3000)
    },
    onError: (e: any) => {
      setSavedMsg('❌ ' + (e?.response?.data?.detail || 'Xato yuz berdi'))
      setTimeout(() => setSavedMsg(null), 4000)
    },
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 shadow-lg dark:shadow-none backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>GLOBAL KONFIGURATSIYA</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            Platforma Sozlamalari
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-light">
            Aloqa kontaktlari va administratorlar bildirishnoma botlari sozlamalari
          </p>
        </div>
      </div>

      {/* Main Settings Card */}
      <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-6 sm:p-8 space-y-4 shadow-sm">
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
            Platforma Nomi *
          </label>
          <input
            type="text"
            value={form.site_name}
            onChange={(e) => setForm({ ...form, site_name: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>Qo'llab-quvvatlash Emaili</span>
            </label>
            <input
              type="email"
              value={form.support_email}
              onChange={(e) => setForm({ ...form, support_email: e.target.value })}
              placeholder="support@zaad.uz"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>Qo'llab-quvvatlash Telefoni</span>
            </label>
            <input
              type="tel"
              value={form.support_phone}
              onChange={(e) => setForm({ ...form, support_phone: e.target.value })}
              placeholder="+998 90 123 45 67"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
            Support Telegram (@username)
          </label>
          <input
            type="text"
            value={form.support_telegram}
            onChange={(e) => setForm({ ...form, support_telegram: e.target.value })}
            placeholder="@zaad_support"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all font-mono"
          />
        </div>
      </div>

      {/* Lead Notification Bot Card */}
      <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-6 sm:p-8 space-y-4 shadow-sm">
        <div>
          <h3 className="font-extrabold font-manrope text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#10b981]" />
            <span>Murojaatlar Bildirishnoma Boti</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
            Yangi lid yoki murojaat kelganda Super Adminlarga Telegram orqali xabar yuborish uchun bot tokeni va Chat ID'lar.
          </p>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
            Bot Tokeni
          </label>
          <input
            type="text"
            value={form.lead_bot_token}
            onChange={(e) => setForm({ ...form, lead_bot_token: e.target.value })}
            placeholder="1234567890:AAAAA..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-[#10b981] transition-all"
          />
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
            Admin Chat ID'lari (vergul bilan ajratilgan)
          </label>
          <input
            type="text"
            value={form.lead_notify_chat_ids}
            onChange={(e) => setForm({ ...form, lead_notify_chat_ids: e.target.value })}
            placeholder="123456789, 987654321"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-[#10b981] transition-all"
          />
          <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-1.5">
            Telegram ID raqamingizni bilish uchun <a href="https://t.me/userinfobot" target="_blank" rel="noreferrer" className="text-[#10b981] underline">@userinfobot</a> ga kiring.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition-all disabled:opacity-50 shadow-[0_0_20px_rgba(16,185,129,0.35)]"
        >
          <Save className="w-4 h-4" />
          <span>{save.isPending ? 'Saqlanmoqda...' : 'Sozlamalarni Saqlash'}</span>
        </button>
        {savedMsg && (
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {savedMsg}
          </span>
        )}
      </div>
    </div>
  )
}
