import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import QRCode from 'qrcode'
import { Download, Printer, Copy, Check, Radio, Sparkles, QrCode } from 'lucide-react'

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
      color: { dark: '#111111', light: '#FFFFFF' },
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
                   font-family: sans-serif; padding: 40px; }
            img { max-width: 480px; width: 100%; }
            h2 { margin: 16px 0 4px; }
            p { color: #555; margin: 0; font-size: 13px; }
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
      <DialogContent className="max-w-md bg-zinc-950 border border-white/10 text-white p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-black font-manrope flex items-center justify-between">
            <span>{title}</span>
            <div className="flex gap-1 bg-zinc-900 p-1 rounded-xl border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('qr')}
                className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'qr' ? 'bg-emerald-500 text-black shadow-sm' : 'text-zinc-400'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                QR Kod
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('nfc')}
                className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'nfc' ? 'bg-emerald-500 text-black shadow-sm' : 'text-zinc-400'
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
              <div className="w-[260px] h-[260px] rounded-2xl border border-rose-500/30 bg-rose-500/10 flex items-center justify-center text-xs text-rose-400 p-4 text-center">
                QR yaratishda xato:<br />{error}
              </div>
            ) : dataUrl ? (
              <div className="p-3 bg-white rounded-3xl shadow-2xl">
                <img
                  src={dataUrl}
                  alt="QR"
                  className="w-[240px] h-[240px] rounded-xl"
                />
              </div>
            ) : (
              <div className="w-[260px] h-[260px] rounded-3xl border border-white/10 bg-white/5 animate-pulse" />
            )}
            <p className="text-xs text-zinc-400 break-all text-center max-w-xs font-mono">
              {url}
            </p>
          </div>
        ) : (
          <div className="py-4 space-y-4 text-sm">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <Radio className="w-4 h-4" />
                <span>NFC Chipga Yozish Uslubi (NTAG213/215/216)</span>
              </div>
              <p className="text-xs text-zinc-300">
                Stol yoki xodim kartasiga ushbu havolani yozing. Mijoz telefonini tekkizishi bilan menyu avtomatik ochiladi!
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-bold">NFC Havolasi:</label>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={url}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-emerald-400"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopy}
                  className="border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {nfcStatus && (
              <div className="p-3 rounded-xl bg-zinc-900 border border-white/10 text-xs font-mono text-center">
                {nfcStatus}
              </div>
            )}

            <Button
              type="button"
              onClick={writeWebNfc}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider py-3"
            >
              <Radio className="w-4 h-4 mr-2" /> Web NFC orqali Yozish
            </Button>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2 border-t border-white/10 pt-4">
          <Button variant="outline" onClick={handleDownload} disabled={!dataUrl} className="border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold text-xs">
            <Download className="h-4 w-4 mr-1" />
            {t('common.download', { defaultValue: 'Yuklab olish' })}
          </Button>
          <Button onClick={handlePrint} disabled={!dataUrl} className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs">
            <Printer className="h-4 w-4 mr-1" />
            {t('common.print', { defaultValue: 'Chop etish' })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
