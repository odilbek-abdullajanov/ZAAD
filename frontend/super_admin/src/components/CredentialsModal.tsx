import { useState } from 'react'
import { Check, Copy, ExternalLink, X, ShieldCheck, ChefHat, Store } from 'lucide-react'
import type { KitchenCredentials } from '../lib/api'

interface Restaurant {
  id: string
  name: string
  bot_username: string | null
  kitchen_credentials?: KitchenCredentials | null
}

interface Props {
  open: boolean
  restaurant: Restaurant
  adminUsername: string
  adminPassword: string
  adminBaseUrl: string
  customerBaseUrl?: string
  kitchenCredentials?: KitchenCredentials | null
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
  kitchenCredentials,
  onClose,
}: Props) {
  if (!open) return null

  const adminUrl = `${adminBaseUrl.replace(/\/$/, '')}/login`
  const kitchenUrl = kitchenCredentials?.kitchen_url || `${adminBaseUrl.replace(/\/$/, '')}/standalone/kitchen`
  const botUrl = restaurant.bot_username
    ? `https://t.me/${restaurant.bot_username}`
    : null

  const kitchen = kitchenCredentials || restaurant.kitchen_credentials

  const fullText = `📋 ${restaurant.name} — Restoran ma'lumotlari

🏢 ADMIN PANEL (Boshqaruv, menyu, hisobotlar):
🔗 Havola: ${adminUrl}
👤 Login: ${adminUsername}
🔒 Parol: ${adminPassword}
${kitchen ? `
👨‍🍳 OSHXONA EKRANI (KDS Planshet/Monitor):
🔗 Havola: ${kitchenUrl}
👤 Oshxona Login: ${kitchen.username}
🔒 Oshxona Parol: ${kitchen.password}
` : ''}${botUrl ? `\n🤖 Telegram bot: ${botUrl}\n` : ''}${
    customerBaseUrl
      ? `📱 Mijozlar menyusi: ${customerBaseUrl.replace(/\/$/, '')}/r/${restaurant.id}`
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

          {/* Admin Credentials */}
          <div className="p-4 rounded-2xl bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-3 shadow-soft-sm">
            <div className="flex items-center gap-2 pb-1 border-b border-stone-100 dark:border-stone-800 text-[#292524] dark:text-white font-bold text-xs uppercase tracking-wider">
              <Store className="w-4 h-4 text-[#FF857F]" />
              <span>Restoran Admin Hisobi</span>
            </div>
            <CopyField label="Admin Panel Havolasi" value={adminUrl} />
            <CopyField label="Admin Login" value={adminUsername} />
            <CopyField label="Admin Parol" value={adminPassword} />
          </div>

          {/* Kitchen Credentials */}
          {kitchen && (
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-3 shadow-soft-sm">
              <div className="flex items-center justify-between pb-1 border-b border-amber-200/60 dark:border-amber-900/30 text-amber-950 dark:text-amber-200 font-bold text-xs uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <ChefHat className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Oshxona (KDS) Hisobi</span>
                </div>
                <a
                  href={kitchenUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:underline flex items-center gap-1 normal-case"
                >
                  <span>Ekranni ochish</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <CopyField label="Oshxona Ekrani Havolasi" value={kitchenUrl} />
              <CopyField label="Oshxona Logini" value={kitchen.username} />
              <CopyField label="Oshxona Paroli" value={kitchen.password} />
            </div>
          )}

          {botUrl && <CopyField label="Telegram Bot Havolasi" value={botUrl} />}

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
