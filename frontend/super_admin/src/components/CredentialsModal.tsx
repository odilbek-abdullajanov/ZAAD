import { useState } from 'react'
import { Check, Copy, ExternalLink, X, ShieldCheck } from 'lucide-react'

interface Restaurant {
  id: string
  name: string
  bot_username: string | null
}

interface Props {
  open: boolean
  restaurant: Restaurant
  adminUsername: string
  adminPassword: string
  adminBaseUrl: string
  customerBaseUrl?: string
  onClose: () => void
}

function CopyField({
  label,
  value,
  type = 'text',
}: {
  label: string
  value: string
  type?: string
}) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="space-y-1">
      <p className="text-xs font-mono font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
        {label}
      </p>
      <div className="flex items-center gap-2 bg-slate-50 dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-white/10 px-3.5 py-2.5">
        <code className="flex-1 text-xs font-mono text-slate-900 dark:text-white break-all">
          {value}
        </code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(value).then(() => {
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            })
          }}
          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-800 transition flex-shrink-0 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
          title="Nusxa olish"
        >
          {copied ? (
            <Check className="w-4 h-4 text-[#10b981]" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  )
}

export default function CredentialsModal({
  open,
  restaurant,
  adminUsername,
  adminPassword,
  adminBaseUrl,
  customerBaseUrl,
  onClose,
}: Props) {
  if (!open) return null

  const adminUrl = `${adminBaseUrl.replace(/\/$/, '')}/login`
  const botUrl = restaurant.bot_username
    ? `https://t.me/${restaurant.bot_username}`
    : null

  const fullText = `📋 ${restaurant.name} — Restoran ma'lumotlari

🔗 Admin panel: ${adminUrl}
👤 Login: ${adminUsername}
🔒 Parol: ${adminPassword}

${botUrl ? `🤖 Telegram bot: ${botUrl}\n` : ''}${
    customerBaseUrl
      ? `📱 Mijoz QR oldi: ${customerBaseUrl.replace(/\/$/, '')}/r/${restaurant.id}/...`
      : ''
  }`

  const [copiedAll, setCopiedAll] = useState(false)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose} />
      <div className="relative bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto z-10 text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[#10b981]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold font-manrope text-xl text-slate-900 dark:text-white">
                Restoran Tayyor! 🎉
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Kirish ma'lumotlarini restoran egasiga yuboring
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <CopyField label="Admin Panel Havolasi" value={adminUrl} />
            <CopyField label="Admin Login" value={adminUsername} />
            <CopyField label="Admin Parol" value={adminPassword} type="password" />
            {botUrl && <CopyField label="Telegram Bot Havolasi" value={botUrl} />}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(fullText).then(() => {
                  setCopiedAll(true)
                  setTimeout(() => setCopiedAll(false), 2000)
                })
              }}
              className="flex-1 py-3 px-4 rounded-2xl bg-[#10b981] hover:bg-emerald-400 text-black text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.35)] transition-all"
            >
              {copiedAll ? <Check className="w-4 h-4 text-black stroke-[3]" /> : <Copy className="w-4 h-4 text-black stroke-[2.5]" />}
              <span>{copiedAll ? "Hammasi Nusxalandi! ✓" : "Barchasini Nusxalash"}</span>
            </button>
            <a
              href={adminUrl}
              target="_blank"
              rel="noreferrer"
              className="py-3 px-4 rounded-2xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-zinc-900 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all text-slate-700 dark:text-zinc-200"
            >
              <span>Adminni Ochish</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
