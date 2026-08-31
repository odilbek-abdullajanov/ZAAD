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
    <div className="space-y-1 font-outfit">
      <p className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] uppercase tracking-wider">
        {label}
      </p>
      <div className="flex items-center gap-2 bg-stone-50 dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 px-4 py-2.5">
        <code className="flex-1 text-xs font-mono text-[#292524] dark:text-white break-all">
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
          className="p-1.5 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-800 transition flex-shrink-0 text-stone-500 hover:text-stone-900 dark:hover:text-white"
          title="Nusxa olish"
        >
          {copied ? (
            <Check className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" />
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
      <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#FDFCF8] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 rounded-[2.5rem] shadow-soft-xl max-w-lg w-full max-h-[90vh] overflow-y-auto z-10 text-[#292524] dark:text-white font-outfit">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 hover:text-stone-900 dark:hover:text-white flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] border border-[#FFB7B2]/40 flex items-center justify-center text-[#292524]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-xl text-[#292524] dark:text-[#FDFCF8]">
                Restoran Tayyor! 🎉
              </h2>
              <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 font-medium">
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
              className="flex-1 py-3 px-4 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-soft active:scale-95 transition-all"
            >
              {copiedAll ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedAll ? "Hammasi Nusxalandi! ✓" : "Barchasini Nusxalash"}</span>
            </button>
            <a
              href={adminUrl}
              target="_blank"
              rel="noreferrer"
              className="py-3 px-4 rounded-2xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition-all text-[#292524] dark:text-[#FDFCF8]"
            >
              <span>Adminni Ochish</span>
              <ExternalLink className="w-4 h-4 text-[#FF857F]" />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
