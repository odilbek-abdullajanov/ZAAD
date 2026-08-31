import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import QRCode from 'qrcode'
import { Download, Printer, Copy, Check, Radio, QrCode } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  url: string
  fileName: string
}

export function buildCustomerUrl(path: string): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    const protocol = window.location.protocol

    // 1. Wildcard Magic DNS (admin.16.171.198.130.sslip.io -> menu.16.171.198.130.sslip.io)
    if (host.includes('sslip.io') || host.includes('nip.io')) {
      const menuHost = host.startsWith('admin.') ? host.replace('admin.', 'menu.') : `menu.${host}`
      return `${protocol}//${menuHost}${path}`
    }

    // 2. Real Domains (admin.zaad.uz -> menu.zaad.uz)
    if (host.endsWith('zaad.uz')) {
      return `https://menu.zaad.uz${path}`
    }

    // 3. Raw Public IP (16.171.198.130 -> menu.16.171.198.130.sslip.io)
    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) && host !== '127.0.0.1') {
      return `${protocol}//menu.${host}.sslip.io${path}`
    }
  }

  const customEnv = import.meta.env.VITE_CUSTOMER_BASE_URL as string | undefined
  if (customEnv && !customEnv.includes('localhost')) {
    return `${customEnv.replace(/\/$/, '')}${path}`
  }

  return `http://localhost:5174${path}`
}

export function QrDialog({ open, onOpenChange, title, url, fileName }: Props) {
  const { t } = useTranslation()
  const [dataUrl, setDataUrl] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'qr' | 'nfc'>('qr')
  const [copied, setCopied] = useState(false)
  const [nfcStatus, setNfcStatus] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setDataUrl('')
    setCopied(false)
    setNfcStatus(null)
    QRCode.toDataURL(url, {
      width: 1024,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#1C1917', light: '#FDFCF8' },
    })
      .then(setDataUrl)
      .catch((err) => {
        console.error('QR generate error:', err)
        setError(String(err?.message || err))
      })
  }, [open, url])

  const handleCopy = () => {
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `${fileName}.png`
    a.click()
  }

  const handlePrint = () => {
    if (!dataUrl) return
    const w = window.open('', '_blank', 'width=600,height=700')
    if (!w) return
    w.document.write(`
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { display: flex; flex-direction: column; align-items: center;
                   font-family: sans-serif; padding: 40px; background: #FDFCF8; color: #292524; }
            img { max-width: 480px; width: 100%; border-radius: 24px; }
            h2 { margin: 16px 0 4px; font-size: 24px; font-weight: bold; }
            p { color: #78716C; margin: 0; font-size: 13px; word-break: break-all; }
          </style>
        </head>
        <body onload="window.print();">
          <img src="${dataUrl}" />
          <h2>${title}</h2>
          <p>${url}</p>
        </body>
      </html>
    `)
    w.document.close()
  }

  const writeWebNfc = async () => {
    if (!('NDEFReader' in window)) {
      setNfcStatus("Brauzeringiz Web NFC ni qo'llab-quvvatlamaydi. 'NFC Tools' ilovasi orqali yozing.")
      return
    }
    try {
      setNfcStatus("Telefoningizni NFC chipiga tekkizing...")
      // @ts-ignore
      const ndef = new window.NDEFReader()
      await ndef.write({
        records: [{ recordType: "url", data: url }]
      })
      setNfcStatus("✅ NFC chipiga muvaffaqiyatli yozildi!")
    } catch (err: any) {
      setNfcStatus(`❌ Xato: ${err?.message || err}`)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-[#FDFCF8] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-[#FDFCF8] p-6 rounded-[2.5rem] shadow-soft-xl font-outfit">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center justify-between">
            <span>{title}</span>
            <div className="flex gap-1 bg-stone-100 dark:bg-stone-900 p-1 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('qr')}
                className={`px-3 py-1 rounded-xl font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'qr' ? 'bg-[#FFE4E1] text-[#292524] dark:bg-[#292524] dark:text-[#FFB7B2] shadow-soft-sm' : 'text-[#78716C] dark:text-[#A8A29E]'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                QR Kod
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('nfc')}
                className={`px-3 py-1 rounded-xl font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'nfc' ? 'bg-[#FFE4E1] text-[#292524] dark:bg-[#292524] dark:text-[#FFB7B2] shadow-soft-sm' : 'text-[#78716C] dark:text-[#A8A29E]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                NFC Karta
              </button>
            </div>
          </DialogTitle>
        </DialogHeader>

        {activeTab === 'qr' ? (
          <div className="flex flex-col items-center gap-3 py-4">
            {error ? (
              <div className="w-[260px] h-[260px] rounded-[2rem] border border-rose-200 bg-rose-50/50 flex items-center justify-center text-xs text-rose-600 p-4 text-center">
                QR yaratishda xato:<br />{error}
              </div>
            ) : dataUrl ? (
              <div className="p-4 bg-white rounded-[2rem] shadow-soft-md border border-stone-200 dark:border-stone-800">
                <img
                  src={dataUrl}
                  alt="QR"
                  className="w-[240px] h-[240px] rounded-2xl"
                />
              </div>
            ) : (
              <div className="w-[260px] h-[260px] rounded-[2rem] border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 animate-pulse" />
            )}
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] break-all text-center max-w-xs font-mono font-medium">
              {url}
            </p>
          </div>
        ) : (
          <div className="py-4 space-y-4 text-sm">
            <div className="p-4 rounded-[1.75rem] bg-[#FFE4E1]/30 dark:bg-stone-900 border border-[#FFB7B2]/40 space-y-2">
              <div className="flex items-center gap-2 text-[#292524] dark:text-[#FFB7B2] font-bold">
                <Radio className="w-4 h-4" />
                <span>NFC Chipga Yozish Uslubi (NTAG213/215/216)</span>
              </div>
              <p className="text-xs text-[#78716C] dark:text-stone-300 font-medium">
                Stol yoki xodim kartasiga ushbu havolani yozing. Mijoz telefonini tekkizishi bilan menyu avtomatik ochiladi!
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#78716C] dark:text-[#A8A29E] font-bold">NFC Havolasi:</label>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={url}
                  className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl px-3.5 py-2 text-xs font-mono text-[#292524] dark:text-[#FFB7B2]"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopy}
                  className="rounded-2xl border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-[#292524] dark:text-[#FDFCF8] font-bold"
                >
                  {copied ? <Check className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {nfcStatus && (
              <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-xs font-mono text-center text-[#292524] dark:text-[#FDFCF8]">
                {nfcStatus}
              </div>
            )}

            <Button
              type="button"
              onClick={writeWebNfc}
              className="w-full bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs uppercase tracking-wider py-3 rounded-2xl shadow-soft"
            >
              <Radio className="w-4 h-4 mr-2" /> Web NFC orqali Yozish
            </Button>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2 border-t border-stone-100 dark:border-stone-800 pt-4">
          <Button variant="outline" onClick={handleDownload} disabled={!dataUrl} className="rounded-2xl border-stone-200 dark:border-stone-700 text-[#292524] dark:text-[#FDFCF8] font-bold text-xs">
            <Download className="h-4 w-4 mr-1" />
            {t('common.download', { defaultValue: 'Yuklab olish' })}
          </Button>
          <Button onClick={handlePrint} disabled={!dataUrl} className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft">
            <Printer className="h-4 w-4 mr-1" />
            {t('common.print', { defaultValue: 'Chop etish' })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
