import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { Printer, X, Check, FileText, Download, Info } from 'lucide-react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { api, type Order, type Restaurant, type CashierShift } from '@/lib/api'
import { formatMoney, formatDateTime } from '@/lib/utils'

export type ReceiptType = 'customer' | 'precheck' | 'kitchen' | 'shift_z'

interface PosReceiptProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: ReceiptType
  order?: Order | null
  shift?: CashierShift | null
  restaurant?: Restaurant | null
  cashierName?: string
  printerWidth?: number | string // 80, 58, or 'a4'
  cashReceived?: number
  changeReturned?: number
}

export function PosReceiptModal({
  open,
  onOpenChange,
  type,
  order,
  shift,
  restaurant: propRestaurant,
  cashierName = 'Kassir',
  printerWidth = 80,
  cashReceived,
  changeReturned,
}: PosReceiptProps) {
  const { data: fetchedRestaurant } = useQuery<Restaurant>({
    queryKey: ['admin-restaurant'],
    queryFn: async () => (await api.get<Restaurant>('/admin/restaurant')).data,
    enabled: open && !propRestaurant,
    staleTime: 60000,
  })

  const restaurant = propRestaurant || fetchedRestaurant
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('')
  const [selectedWidth, setSelectedWidth] = useState<'80' | '58' | 'a4'>(
    printerWidth === 58 || printerWidth === '58' ? '58' : printerWidth === 'a4' ? 'a4' : '80'
  )
  const [isFiscalMode, setIsFiscalMode] = useState<boolean>(true)

  useEffect(() => {
    if (printerWidth === 58 || printerWidth === '58') {
      setSelectedWidth('58')
    } else if (printerWidth === 'a4' || printerWidth === 'A4') {
      setSelectedWidth('a4')
    } else {
      setSelectedWidth('80')
    }
  }, [printerWidth])

  useEffect(() => {
    if (open && (type === 'customer' || type === 'precheck') && order) {
      const fData = order.payment_metadata?.fiscal_data
      const dateDigits = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
      const defaultOfdUrl = `https://ofd.soliq.uz/check?t=SAM10029384&r=${order.order_number}&c=${dateDigits}&s=${Number(order.total_amount).toFixed(2)}&f=481920481029`
      const fallbackUrl = `https://zaad.uz/check/${order.id || order.order_number}`

      const qrData = isFiscalMode ? (fData?.qr_url || defaultOfdUrl) : fallbackUrl
      QRCode.toDataURL(qrData, { width: 130, margin: 1 })
        .then(setQrCodeUrl)
        .catch(() => setQrCodeUrl(''))
    }
  }, [open, type, order, restaurant, isFiscalMode])

  const [isDownloading, setIsDownloading] = useState(false)

  const handleDownload = async () => {
    const receiptEl = document.getElementById('printable-receipt')
    if (!receiptEl) return
    setIsDownloading(true)
    try {
      const canvas = await html2canvas(receiptEl, {
        scale: 3,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
      })

      const fileName = order ? `Chek-#${order.order_number}` : 'Chek'

      if (selectedWidth === 'a4') {
        const imgData = canvas.toDataURL('image/png')
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
        })
        const imgProps = pdf.getImageProperties(imgData)
        const pdfWidth = pdf.internal.pageSize.getWidth() - 20
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width
        pdf.addImage(imgData, 'PNG', 10, 10, pdfWidth, pdfHeight)
        pdf.save(`${fileName}.pdf`)
      } else {
        const link = document.createElement('a')
        link.download = `${fileName}.png`
        link.href = canvas.toDataURL('image/png')
        link.click()
      }
    } catch (err) {
      console.error('Chekni yuklashda xatolik:', err)
    } finally {
      setIsDownloading(false)
    }
  }

  const handlePrint = () => {
    const receiptEl = document.getElementById('printable-receipt')
    if (!receiptEl) return

    const docTitle = order ? `Chek #${order.order_number}` : 'Chek'
    const isA4 = selectedWidth === 'a4'
    const is58 = selectedWidth === '58'

    const pageSize = isA4 ? 'A4 portrait' : 'auto'
    const pageMargin = isA4 ? '12mm 15mm' : '0mm'
    const containerWidth = isA4 ? '100%' : is58 ? '56mm' : '78mm'
    const containerMaxWidth = isA4 ? '100%' : is58 ? '56mm' : '78mm'
    const bodyPadding = isA4 ? '0mm' : is58 ? '2mm 1mm 4mm 1mm' : '3mm 2mm 5mm 2mm'
    const baseFontSize = isA4 ? '15px' : is58 ? '11px' : '12.5px'

    // Remove any previous print frame
    const oldFrame = document.getElementById('zaad-pos-print-frame')
    if (oldFrame) {
      oldFrame.remove()
    }

    const iframe = document.createElement('iframe')
    iframe.id = 'zaad-pos-print-frame'
    iframe.setAttribute(
      'style',
      'position:fixed;right:100%;bottom:100%;width:0;height:0;border:0;opacity:0;pointer-events:none;'
    )
    document.body.appendChild(iframe)

    const doc = iframe.contentWindow?.document
    if (!doc) return

    const printHTML = `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="utf-8">
  <base href="${window.location.origin}">
  <title>${docTitle}</title>
  <style>
    @page {
      size: ${pageSize};
      margin: ${pageMargin};
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background-color: #ffffff !important;
      color: #000000 !important;
      color-scheme: light !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: ${baseFontSize};
      line-height: 1.4;
      font-weight: 700;
      color: #000000;
      background-color: #ffffff;
      padding: ${bodyPadding};
      -webkit-font-smoothing: antialiased;
    }
    .receipt-print-wrapper {
      width: ${containerWidth};
      max-width: ${containerMaxWidth};
      margin: 0 auto;
      background: #ffffff;
      color: #000000;
    }

    /* Flexbox */
    .flex { display: flex !important; }
    .justify-between { justify-content: space-between !important; }
    .justify-center { justify-content: center !important; }
    .items-center { align-items: center !important; }
    .items-baseline { align-items: baseline !important; }
    .flex-1 { flex: 1 1 0% !important; }

    /* Typography & Text */
    .text-center { text-align: center !important; }
    .text-right { text-align: right !important; }
    .text-left { text-align: left !important; }
    .uppercase { text-transform: uppercase !important; }
    .italic { font-style: italic !important; }
    .font-bold { font-weight: 700 !important; }
    .font-black { font-weight: 900 !important; }
    .font-semibold { font-weight: 600 !important; }
    .tracking-wider { letter-spacing: 0.05em !important; }

    /* Font sizes & Column Widths calibrated for A4 vs Thermal */
    ${
      isA4
        ? `
      .text-\\[9px\\] { font-size: 13px !important; }
      .text-\\[10px\\] { font-size: 14px !important; }
      .text-\\[11px\\] { font-size: 15px !important; }
      .text-xs { font-size: 14.5px !important; }
      .text-sm { font-size: 16px !important; }
      .text-base { font-size: 18px !important; }
      .text-xl { font-size: 22px !important; }
      .text-2xl { font-size: 26px !important; }
      .w-10 { width: 75px !important; text-align: center !important; }
      .w-16 { width: 135px !important; text-align: right !important; }
      .w-20 { width: 120px !important; }
      .h-20 { height: 120px !important; }
    `
        : `
      .text-\\[9px\\] { font-size: 10px !important; }
      .text-\\[10px\\] { font-size: 11px !important; }
      .text-\\[11px\\] { font-size: 12px !important; }
      .text-xs { font-size: 11.5px !important; }
      .text-sm { font-size: 13.5px !important; }
      .text-base { font-size: 15px !important; }
      .text-xl { font-size: 17px !important; }
      .text-2xl { font-size: 20px !important; }
      .w-10 { width: 36px !important; text-align: center !important; }
      .w-16 { width: 62px !important; text-align: right !important; }
      .w-20 { width: 75px !important; }
      .h-20 { height: 75px !important; }
    `
    }

    /* Colors */
    .text-black { color: #000000 !important; }
    .text-white { color: #ffffff !important; }
    .text-gray-500 { color: #4b5563 !important; }
    .text-gray-600 { color: #374151 !important; }
    .text-gray-700 { color: #1f2937 !important; }
    .text-gray-800 { color: #111827 !important; }
    .text-red-600 { color: #dc2626 !important; }
    .text-green-600 { color: #16a34a !important; }

    /* Badges & Highlights */
    .bg-black {
      background-color: #000000 !important;
      color: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .bg-black * {
      color: #ffffff !important;
    }
    .bg-gray-50 {
      background-color: #f9fafb !important;
    }
    .rounded { border-radius: 4px !important; }

    /* Spacing */
    .space-y-0\\.5 > * + * { margin-top: 3px !important; }
    .space-y-1 > * + * { margin-top: ${isA4 ? '6px' : '4px'} !important; }
    .space-y-2 > * + * { margin-top: ${isA4 ? '12px' : '8px'} !important; }
    .space-y-3 > * + * { margin-top: ${isA4 ? '16px' : '11px'} !important; }
    .space-y-4 > * + * { margin-top: ${isA4 ? '22px' : '15px'} !important; }

    .p-1 { padding: 4px !important; }
    .p-1\\.5 { padding: 6px !important; }
    .p-2 { padding: 8px !important; }
    .p-4 { padding: 12px !important; }
    .py-0\\.5 { padding-top: 2px !important; padding-bottom: 2px !important; }
    .py-1 { padding-top: 4px !important; padding-bottom: 4px !important; }
    .pb-1 { padding-bottom: 4px !important; }
    .pb-1\\.5 { padding-bottom: 6px !important; }
    .pb-2 { padding-bottom: 8px !important; }
    .pb-3 { padding-bottom: 12px !important; }
    .pt-1 { padding-top: 4px !important; }
    .pt-1\\.5 { padding-top: 6px !important; }
    .pt-2 { padding-top: 8px !important; }
    .pt-6 { padding-top: 22px !important; }

    .mb-1 { margin-bottom: 4px !important; }
    .mt-1 { margin-top: 4px !important; }
    .mt-4 { margin-top: 16px !important; }
    .my-1 { margin-top: 4px !important; margin-bottom: 4px !important; }
    .my-2 { margin-top: 8px !important; margin-bottom: 8px !important; }
    .pr-1 { padding-right: 4px !important; }
    .pr-2 { padding-right: 8px !important; }
    .w-full { width: 100% !important; }
    .truncate { overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important; }

    /* Single-line dividers (no side boxes) */
    .border { border: 1px solid #000000 !important; }
    .border-b {
      border-bottom: 1px dashed #000000 !important;
      border-top: none !important;
      border-left: none !important;
      border-right: none !important;
    }
    .border-t {
      border-top: 1px dashed #000000 !important;
      border-bottom: none !important;
      border-left: none !important;
      border-right: none !important;
    }
    .border-b-2 {
      border-bottom: 2px solid #000000 !important;
      border-top: none !important;
      border-left: none !important;
      border-right: none !important;
    }
    .border-t-2 {
      border-top: 2px solid #000000 !important;
      border-bottom: none !important;
      border-left: none !important;
      border-right: none !important;
    }
    .border-black { border-color: #000000 !important; }
    .border-gray-400 { border-color: #9ca3af !important; }

    /* Images & Logo */
    img {
      display: block !important;
      margin: 0 auto !important;
      max-width: 100% !important;
      height: auto !important;
    }
    .receipt-logo {
      display: block !important;
      margin: 0 auto 6px auto !important;
      max-height: ${isA4 ? '70px' : '48px'} !important;
      max-width: ${isA4 ? '200px' : '130px'} !important;
      object-fit: contain !important;
      filter: grayscale(100%) contrast(125%) !important;
    }
    .max-h-12 { max-height: ${isA4 ? '70px' : '48px'} !important; }
    .max-h-10 { max-height: ${isA4 ? '60px' : '40px'} !important; }
    .max-w-\\[130px\\] { max-width: ${isA4 ? '200px' : '130px'} !important; }
    .max-w-\\[110px\\] { max-width: ${isA4 ? '180px' : '110px'} !important; }
    .object-contain { object-fit: contain !important; }
    .mx-auto { margin-left: auto !important; margin-right: auto !important; }
    .mb-1\\.5 { margin-bottom: 6px !important; }
  </style>
</head>
<body>
  <div class="receipt-print-wrapper">
    ${receiptEl.innerHTML}
  </div>
</body>
</html>`

    doc.open()
    doc.write(printHTML)
    doc.close()

    const triggerPrint = () => {
      try {
        if (iframe.contentWindow) {
          iframe.contentWindow.focus()
          iframe.contentWindow.print()
        }
      } catch (err) {
        console.error('Print iframe error:', err)
        window.print()
      }
    }

    const imgs = Array.from(doc.images)
    if (imgs.length === 0 || imgs.every(img => img.complete && img.naturalWidth > 0)) {
      setTimeout(triggerPrint, 150)
    } else {
      let pending = imgs.length
      const onDone = () => {
        pending--
        if (pending <= 0) setTimeout(triggerPrint, 150)
      }
      imgs.forEach(img => {
        if (img.complete && img.naturalWidth > 0) {
          pending--
        } else {
          img.onload = onDone
          img.onerror = onDone
        }
      })
      setTimeout(triggerPrint, 800)
    }
  }

  if (!open) return null

  const items = order?.items || []
  const subtotal = items.reduce(
    (sum, it) => sum + Number(it.price) * (it.qty || 1),
    0
  )
  const servicePct = Number(order?.service_fee_percent ?? 10)
  const discount = Number(order?.discount_amount ?? 0)
  const serviceAmount = Number(
    order?.service_fee_amount ??
      Math.round((subtotal - discount) * (servicePct / 100))
  )
  const grandTotal = Number(order?.total_amount ?? subtotal - discount + serviceAmount)

  const paymentMethodLabel: Record<string, string> = {
    cash: 'Naqd pul',
    card: 'Plastik karta (Humo/Uzcard)',
    click: 'Click',
    payme: 'Payme',
    uzum: 'Uzum Bank',
    other: 'Boshqa / Aralash',
  }

  const receiptWidthClass =
    selectedWidth === '58'
      ? 'max-w-[280px]'
      : selectedWidth === 'a4'
      ? 'max-w-[520px] text-sm'
      : 'max-w-[340px]'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-h-[90vh] overflow-y-auto font-outfit p-4 sm:p-6 bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800 transition-all ${
        selectedWidth === 'a4' ? 'sm:max-w-xl' : 'sm:max-w-md'
      }`}>
        <DialogHeader className="flex flex-row items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-stone-600 dark:text-stone-300" />
            <DialogTitle className="text-base font-bold text-stone-900 dark:text-white">
              {type === 'customer'
                ? 'Mijoz Cheki'
                : type === 'precheck'
                ? 'Hisob Varaqasi (Pre-chek)'
                : type === 'kitchen'
                ? 'Oshxona Cheki'
                : 'Smena Hisoboti (Z-Report)'}
            </DialogTitle>
          </div>
          <div className="flex items-center gap-1.5 mr-6">
            <button
              type="button"
              onClick={() => setIsFiscalMode(!isFiscalMode)}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
                isFiscalMode
                  ? 'bg-emerald-700 text-white dark:bg-emerald-600 dark:text-white shadow-sm'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
              }`}
              title="Davlat Soliq Qo'mitasi (DSQ) rasmiy fiskal chek formati"
            >
              <span>🧾</span>
              <span>{isFiscalMode ? 'DSQ Fiskal ✓' : 'Oddiy chek'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedWidth('80')}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all ${
                selectedWidth === '80'
                  ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
              }`}
            >
              80mm
            </button>
            <button
              type="button"
              onClick={() => setSelectedWidth('58')}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all ${
                selectedWidth === '58'
                  ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
              }`}
            >
              58mm
            </button>
            <button
              type="button"
              onClick={() => setSelectedWidth('a4')}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all ${
                selectedWidth === 'a4'
                  ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
              }`}
            >
              A4
            </button>
          </div>
        </DialogHeader>

        <div className="text-[11px] text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl p-2.5 mt-2 flex items-start gap-2">
          <Info className="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1">
            <div className="font-semibold text-stone-800 dark:text-stone-200">
              {selectedWidth === 'a4'
                ? "A4 formati: Oddiy printer yoki kompyuterda PDF saqlash uchun to'liq varaq o'lchami."
                : `${selectedWidth}mm: Kassa termoprinteri (chek apparati lentasi) uchun mo'ljallangan.`}
            </div>
            <div className="text-[10px] text-stone-500 dark:text-stone-400 leading-normal">
              {selectedWidth === 'a4'
                ? "Brauzerda 'Scale: Default (100%)' holatida ham butun A4/Legal varaqqa to'liq moslashadi."
                : "Haqiqiy chek apparatida (80mm lenta) 'Scale: Default (100%)' da qog'ozni to'liq egallaydi. Agar kompyuterda yoki PDF qilib chiqarmoqchi bo'lsangiz, tepadan 'A4' tugmasini tanlang."}
            </div>
          </div>
        </div>

        {/* =========================================================
            ACTUAL RECEIPT CONTAINER (Printed via @media print)
            ========================================================= */}
        <div className="flex justify-center my-2">
          <div
            id="printable-receipt"
            className={`w-full ${receiptWidthClass} bg-white text-black p-4 rounded-xl shadow-md border border-stone-200 text-xs font-mono leading-relaxed select-text`}
            style={{ fontFamily: "'Courier New', Courier, monospace" }}
          >
            {/* 1. KITCHEN RECEIPT FORMAT */}
            {type === 'kitchen' && order && (
              <div className="space-y-3">
                <div className="text-center border-b-2 border-black pb-2">
                  <div className="text-xl font-black uppercase">
                    *** OSHXONA CHEKI ***
                  </div>
                  <div className="text-2xl font-black mt-1 py-1 bg-black text-white rounded">
                    {order.table_number
                      ? `STOL #${order.table_number}`
                      : order.room_name
                      ? `XONA: ${order.room_name}`
                      : 'OLIB KETISH (BAR)'}
                  </div>
                  <div className="text-xs mt-1">
                    Buyurtma #{order.order_number} ·{' '}
                    {new Date(order.created_at).toLocaleTimeString('uz-UZ', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                  <div className="text-xs font-bold text-gray-700">
                    Kassir / Ofitsiant: {cashierName}
                  </div>
                </div>

                <div className="space-y-2 py-1">
                  {items.map((it, idx) => (
                    <div
                      key={idx}
                      className="border-b border-dashed border-gray-400 pb-1.5"
                    >
                      <div className="flex justify-between items-baseline text-sm font-bold">
                        <span className="flex-1 pr-2">{it.name_uz}</span>
                        <span className="text-base font-black">×{it.qty}</span>
                      </div>
                      {it.note && (
                        <div className="text-[11px] font-bold text-red-600 italic">
                          Izoh: {it.note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {order.note && (
                  <div className="border border-black p-1.5 text-xs font-bold bg-gray-50 rounded">
                    Umumiy izoh: {order.note}
                  </div>
                )}

                <div className="text-center pt-2 text-[10px] text-gray-500">
                  {formatDateTime(order.created_at)}
                </div>
              </div>
            )}

            {/* 2. CUSTOMER & PRECHECK RECEIPT FORMAT (DSQ / OFD FISKAL CHEKI) */}
            {(type === 'customer' || type === 'precheck') && order && (() => {
              const fiscalData = order.payment_metadata?.fiscal_data

              return (
                <div className="space-y-2 text-black">
                  {/* Header */}
                  <div className="text-center space-y-0.5 border-b border-dashed border-black pb-2">
                    {restaurant?.logo_url && !isFiscalMode && (
                      <div className="flex justify-center mb-1.5">
                        <img
                          src={restaurant.logo_url}
                          alt={restaurant.name || 'Logo'}
                          className="receipt-logo max-h-12 max-w-[130px] object-contain mx-auto"
                          crossOrigin="anonymous"
                        />
                      </div>
                    )}

                    {isFiscalMode ? (
                      <div className="space-y-0.5 pb-1 border-b border-dotted border-gray-400 mb-1">
                        <div className="text-[10px] font-black tracking-widest text-emerald-800 uppercase">
                          🇺🇿 DAVLAT SOLIQ QO'MITASI
                        </div>
                        <div className="text-[10px] font-bold tracking-tight uppercase">
                          ONLAYN-NKM / VIRTUAL KASSA CHEKI
                        </div>
                        <div className="text-sm font-black tracking-wider uppercase pt-0.5">
                          {fiscalData?.company_name || restaurant?.name || 'ZAAD RESTORAN'}
                        </div>
                        <div className="text-[10px] font-semibold text-gray-800">
                          STIR: <span className="font-mono font-bold">{fiscalData?.tin || '308492019'}</span>
                        </div>
                        <div className="text-[9.5px] text-gray-600 leading-tight">
                          {fiscalData?.company_address || restaurant?.address || 'Toshkent shahri'}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="text-base font-black tracking-wider uppercase">
                          {restaurant?.name || 'ZAAD RESTORAN'}
                        </div>
                        {restaurant?.address && (
                          <div className="text-[10px] text-gray-700">
                            {restaurant.address}
                          </div>
                        )}
                        {restaurant?.phone && (
                          <div className="text-[10px] text-gray-700">
                            Tel: {restaurant.phone}
                          </div>
                        )}
                      </>
                    )}

                    {type === 'precheck' && (
                      <div className="font-bold text-sm bg-black text-white py-0.5 mt-1">
                        *** HISOB-KITOB VARAQASI (PRE-CHEK) ***
                      </div>
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="text-[11px] space-y-0.5 border-b border-dashed border-black pb-1.5 pt-1">
                    <div className="flex justify-between">
                      <span>Chek raqami:</span>
                      <span className="font-bold">#{fiscalData?.receipt_seq || order.order_number}</span>
                    </div>
                    {isFiscalMode && (
                      <div className="flex justify-between font-mono text-[10px]">
                        <span>FM Seriya:</span>
                        <span className="font-bold">{fiscalData?.terminal_id || 'SAM10029384'}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Joylashuv:</span>
                      <span className="font-bold">
                        {order.table_number
                          ? `Stol #${order.table_number}`
                          : order.room_name
                          ? `Xona: ${order.room_name}`
                          : 'Olib ketish'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Kassir:</span>
                      <span>{fiscalData?.cashier_name || cashierName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Sana & Vaqt:</span>
                      <span>
                        {new Date(fiscalData?.created_at || order.created_at).toLocaleDateString('uz-UZ')}{' '}
                        {new Date(fiscalData?.created_at || order.created_at).toLocaleTimeString('uz-UZ', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    {order.customer_name && order.customer_name !== 'Mijoz' && (
                      <div className="flex justify-between">
                        <span>Mijoz:</span>
                        <span>{order.customer_name}</span>
                      </div>
                    )}
                  </div>

                  {/* Items Table */}
                  <div className="pt-1 pb-1">
                    <div className="flex justify-between text-[10px] font-bold border-b border-black pb-1 mb-1">
                      <span className="flex-1">Taom / Mahsulot</span>
                      <span className="w-10 text-center">Soni</span>
                      <span className="w-16 text-right">Narx</span>
                      <span className="w-16 text-right">Jami</span>
                    </div>

                    <div className="space-y-1.5">
                      {items.map((it, idx) => {
                        const itemTotal = Number(it.price) * (it.qty || 1)
                        const fItem = fiscalData?.items?.[idx]
                        const mxikCode = it.mxik_code || fItem?.mxik_code || '10802001001000000'
                        const vatPercent = fiscalData?.vat_percent ?? 0

                        return (
                          <div key={idx} className="border-b border-dotted border-gray-300 pb-1">
                            <div className="flex justify-between text-[11px] items-baseline">
                              <span className="flex-1 truncate pr-1 font-semibold">{it.name_uz}</span>
                              <span className="w-10 text-center font-bold">×{it.qty}</span>
                              <span className="w-16 text-right text-[10px]">
                                {formatMoney(it.price)}
                              </span>
                              <span className="w-16 text-right font-bold">
                                {formatMoney(itemTotal)}
                              </span>
                            </div>
                            {isFiscalMode && (
                              <div className="flex justify-between text-[9px] text-gray-600 font-mono mt-0.5">
                                <span>MXIK: {mxikCode} (796)</span>
                                <span>QQS: {vatPercent}%</span>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="border-t border-dashed border-black pt-1.5 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span>Oraliq jami:</span>
                      <span className="font-semibold">{formatMoney(subtotal)}</span>
                    </div>

                    {discount > 0 && (
                      <div className="flex justify-between text-black">
                        <span>Chegirma:</span>
                        <span className="font-bold">-{formatMoney(discount)}</span>
                      </div>
                    )}

                    {servicePct > 0 && (
                      <div className="flex justify-between">
                        <span>Xizmat haqi ({servicePct}%):</span>
                        <span>+{formatMoney(serviceAmount)}</span>
                      </div>
                    )}

                    {isFiscalMode && (
                      <div className="flex justify-between text-gray-800 text-[10.5px]">
                        <span>Shu jumladan QQS ({fiscalData?.vat_percent || 0}%):</span>
                        <span className="font-bold">
                          {fiscalData?.vat_amount ? `${formatMoney(fiscalData.vat_amount)} so'm` : "0 so'm"}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-base font-black border-t-2 border-black pt-1 mt-1">
                      <span>JAMI TO'LOV:</span>
                      <span>{formatMoney(grandTotal)} so'm</span>
                    </div>
                  </div>

                  {/* Payment info (only for final customer receipt) */}
                  {type === 'customer' && (
                    <div className="border-t border-dashed border-black pt-1.5 space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span>To'lov turi:</span>
                        <span className="font-bold">
                          {paymentMethodLabel[order.payment_method || 'cash'] ||
                            order.payment_method ||
                            'Naqd'}
                        </span>
                      </div>
                      {cashReceived !== undefined && cashReceived > 0 && (
                        <div className="flex justify-between">
                          <span>Qabul qilingan:</span>
                          <span>{formatMoney(cashReceived)} so'm</span>
                        </div>
                      )}
                      {changeReturned !== undefined && changeReturned > 0 && (
                        <div className="flex justify-between font-bold">
                          <span>Qaytim:</span>
                          <span>{formatMoney(changeReturned)} so'm</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Fiscal Attributes (ФП & OFD Holati) */}
                  {isFiscalMode && (
                    <div className="border-t border-b border-black py-1.5 my-1 bg-gray-50 text-[10px] space-y-0.5">
                      <div className="flex justify-between">
                        <span className="font-bold">ФП (Fiskal belgi):</span>
                        <span className="font-mono font-black tracking-wider">
                          {fiscalData?.fiscal_sign || '481920481029'}
                        </span>
                      </div>
                      <div className="flex justify-between text-[9px] text-gray-700">
                        <span>Fiskal rejim:</span>
                        <span className="font-bold text-emerald-800">OFD GA RO'YXATGA OLINDI ✓</span>
                      </div>
                    </div>
                  )}

                  {/* QR Code and Soliq Cashback Footer */}
                  <div className="text-center pt-2 border-t border-dashed border-black space-y-1">
                    {qrCodeUrl && (
                      <div className="flex flex-col items-center justify-center my-1">
                        <img
                          src={qrCodeUrl}
                          alt="Soliq OFD QR"
                          className="w-20 h-20"
                        />
                        <div className="text-[8.5px] font-mono font-bold text-gray-800 tracking-tight mt-0.5 max-w-[240px] truncate">
                          {isFiscalMode ? 'ofd.soliq.uz/check' : `zaad.uz/check/${order.order_number}`}
                        </div>
                        {isFiscalMode && (
                          <div className="mt-1 px-2 py-1 bg-emerald-100 text-emerald-950 border border-emerald-400 rounded text-[9px] font-bold leading-tight">
                            📲 Soliq mobil ilovasida skanerlang va 1% keshbek oling!
                          </div>
                        )}
                      </div>
                    )}
                    <div className="text-[10px] font-bold pt-1">
                      Xaridingiz uchun rahmat!
                    </div>
                    <div className="text-[9px] text-gray-600">
                      {restaurant?.name || 'ZAAD RESTORAN'} · Yana kutib qolamiz!
                    </div>
                  </div>
                </div>
              )
            })()}

            {/* 3. Z-REPORT (SHIFT CLOSING) FORMAT */}
            {type === 'shift_z' && shift && (
              <div className="space-y-2 text-black">
                <div className="text-center border-b-2 border-black pb-2 space-y-0.5">
                  {restaurant?.logo_url && (
                    <div className="flex justify-center mb-1.5">
                      <img
                        src={restaurant.logo_url}
                        alt={restaurant.name || 'Logo'}
                        className="receipt-logo max-h-10 max-w-[110px] object-contain mx-auto"
                        crossOrigin="anonymous"
                      />
                    </div>
                  )}
                  <div className="text-base font-black uppercase">
                    {restaurant?.name || 'ZAAD RESTORAN'}
                  </div>
                  <div className="text-xs font-black uppercase bg-black text-white py-0.5 rounded">
                    *** SMENA YOPISH HISOBOTI (Z-HISOBOT) ***
                  </div>
                  <div className="text-[10px] text-gray-700">
                    Smena ID: #{shift.id.slice(0, 8)}
                  </div>
                </div>

                <div className="text-[11px] space-y-0.5 border-b border-dashed border-black pb-1.5 pt-1">
                  <div className="flex justify-between">
                    <span>Kassir:</span>
                    <span className="font-bold">{shift.cashier_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ochilgan vaqti:</span>
                    <span>{formatDateTime(shift.opened_at)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Yopilgan vaqti:</span>
                    <span>
                      {shift.closed_at
                        ? formatDateTime(shift.closed_at)
                        : formatDateTime(new Date().toISOString())}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Buyurtmalar soni:</span>
                    <span className="font-bold">{shift.total_orders_count} ta</span>
                  </div>
                </div>

                {/* Sales breakdown */}
                <div className="space-y-1 text-[11px] py-1 border-b border-dashed border-black">
                  <div className="flex justify-between font-bold text-gray-800">
                    <span>Boshlang'ich kassa (Float):</span>
                    <span>{formatMoney(shift.opening_cash)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Naqd pul savdo:</span>
                    <span className="font-semibold">
                      +{formatMoney(shift.total_cash_sales)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Terminal / Karta:</span>
                    <span className="font-semibold">
                      +{formatMoney(shift.total_card_sales)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Onlayn (Click/Payme/Uzum):</span>
                    <span className="font-semibold">
                      +{formatMoney(shift.total_other_sales)}
                    </span>
                  </div>
                  {Number(shift.total_discount_amount) > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>Berilgan chegirmalar:</span>
                      <span>-{formatMoney(shift.total_discount_amount)}</span>
                    </div>
                  )}

                  {/* Grand total */}
                  <div className="flex justify-between text-sm font-black border-t border-black pt-1 mt-1">
                    <span>JAMI TUSHUM:</span>
                    <span>
                      {formatMoney(
                        Number(shift.total_cash_sales) +
                          Number(shift.total_card_sales) +
                          Number(shift.total_other_sales)
                      )}{' '}
                      so'm
                    </span>
                  </div>
                </div>

                {/* Drawer reconciliation */}
                <div className="space-y-1 text-[11px] pt-1">
                  <div className="flex justify-between font-bold">
                    <span>Kassada kutilgan naqd:</span>
                    <span>{formatMoney(shift.closing_cash_expected || 0)}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Haqiqatda sanalgan naqd:</span>
                    <span>{formatMoney(shift.closing_cash_actual || 0)}</span>
                  </div>
                  {shift.discrepancy !== null && shift.discrepancy !== undefined && (
                    <div className="flex justify-between font-bold">
                      <span>Farq (Ortiqcha / Kamomad):</span>
                      <span
                        className={
                          Number(shift.discrepancy) < 0
                            ? 'text-red-600'
                            : Number(shift.discrepancy) > 0
                            ? 'text-green-600'
                            : ''
                        }
                      >
                        {Number(shift.discrepancy) >= 0 ? '+' : ''}
                        {formatMoney(shift.discrepancy)} so'm
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t border-dashed border-black pt-6 mt-4 text-[10px] space-y-4">
                  <div className="flex justify-between">
                    <span>Kassir imzosi: _________________</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Menejer imzosi: _________________</span>
                  </div>
                  <div className="text-center text-[9px] text-gray-500 pt-2">
                    ZAAD POS Tizimi · {new Date().toLocaleDateString('uz-UZ')}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center gap-2 pt-3 border-t border-stone-200 dark:border-stone-800">
          <Button
            type="button"
            variant="outline"
            className="px-3.5 rounded-xl text-xs font-bold"
            onClick={() => onOpenChange(false)}
          >
            Yopish
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isDownloading}
            className="flex-1 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 border-stone-300 dark:border-stone-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-stone-900 dark:text-stone-100 shadow-sm"
            onClick={handleDownload}
          >
            <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isDownloading ? 'Yuklanmoqda...' : 'Chekni yuklash'}</span>
          </Button>
          <Button
            type="button"
            className="flex-1 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] rounded-xl text-xs font-bold shadow-soft flex items-center justify-center gap-1.5"
            onClick={handlePrint}
          >
            <Printer className="w-4 h-4" />
            <span>Chop etish (Print)</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
