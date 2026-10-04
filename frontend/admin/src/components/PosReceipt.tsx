import React, { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Printer, X, Check, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { type Order, type Restaurant, type CashierShift } from '@/lib/api'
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
  printerWidth?: number // 80 or 58
  cashReceived?: number
  changeReturned?: number
}

export function PosReceiptModal({
  open,
  onOpenChange,
  type,
  order,
  shift,
  restaurant,
  cashierName = 'Kassir',
  printerWidth = 80,
  cashReceived,
  changeReturned,
}: PosReceiptProps) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('')
  const [selectedWidth, setSelectedWidth] = useState<number>(printerWidth)

  useEffect(() => {
    setSelectedWidth(printerWidth)
  }, [printerWidth])

  useEffect(() => {
    if (open && (type === 'customer' || type === 'precheck') && order) {
      const qrData = `ZAAD_RECEIPT:#${order.order_number}_SUM:${order.total_amount}_RESTO:${restaurant?.name || 'ZAAD'}`
      QRCode.toDataURL(qrData, { width: 120, margin: 1 })
        .then(setQrCodeUrl)
        .catch(() => setQrCodeUrl(''))
    }
  }, [open, type, order, restaurant])




  const handlePrint = () => {
    const receiptEl = document.getElementById('printable-receipt')
    if (!receiptEl) return

    const widthMm = selectedWidth === 58 ? 58 : 80
    const docTitle = order ? `Chek #${order.order_number}` : 'Chek'

    // Clone the receipt content and compute styles inline
    const clonedReceipt = receiptEl.cloneNode(true) as HTMLElement

    // Recursively inline all computed styles onto every element
    const inlineStyles = (source: Element, target: HTMLElement) => {
      const computed = window.getComputedStyle(source)
      // Key properties to inline for print fidelity
      const props = [
        'display', 'position', 'width', 'max-width', 'min-width',
        'height', 'max-height', 'margin', 'padding',
        'font-family', 'font-size', 'font-weight', 'font-style',
        'line-height', 'letter-spacing', 'text-align', 'text-decoration',
        'text-transform', 'white-space', 'word-break', 'overflow',
        'color', 'background-color', 'background',
        'border', 'border-top', 'border-bottom', 'border-left', 'border-right',
        'border-style', 'border-width', 'border-color', 'border-radius',
        'flex', 'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis',
        'justify-content', 'align-items', 'gap',
        'box-sizing', 'vertical-align',
      ]
      props.forEach(p => {
        const val = computed.getPropertyValue(p)
        if (val) {
          target.style.setProperty(p, val)
        }
      })
      // Force light-mode overrides: no dark backgrounds
      const bg = computed.getPropertyValue('background-color')
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
        // Keep explicitly set backgrounds (like .bg-black for headers)
        target.style.setProperty('background-color', bg)
      } else {
        target.style.setProperty('background-color', 'transparent')
      }
      // Force text color to black unless it's inside a .bg-black
      const bgColor = target.style.backgroundColor
      const isDarkBg = bgColor === 'rgb(0, 0, 0)' || bgColor === '#000000' || bgColor === 'black'
      if (!isDarkBg) {
        const textColor = computed.getPropertyValue('color')
        // If text is light-ish (for dark mode), force to black
        const rgb = textColor.match(/\d+/g)
        if (rgb && rgb.length >= 3) {
          const r = parseInt(rgb[0]), g = parseInt(rgb[1]), b = parseInt(rgb[2])
          const luminance = (0.299 * r + 0.587 * g + 0.114 * b)
          if (luminance > 160) {
            target.style.setProperty('color', '#000000')
          }
        }
      }

      // Recurse into children
      const sourceChildren = source.children
      const targetChildren = target.children
      for (let i = 0; i < sourceChildren.length; i++) {
        if (targetChildren[i]) {
          inlineStyles(sourceChildren[i], targetChildren[i] as HTMLElement)
        }
      }
    }

    inlineStyles(receiptEl, clonedReceipt)

    // Force the root receipt container styles
    clonedReceipt.style.setProperty('background-color', '#ffffff')
    clonedReceipt.style.setProperty('color', '#000000')
    clonedReceipt.style.setProperty('width', '100%')
    clonedReceipt.style.setProperty('max-width', `${widthMm}mm`)
    clonedReceipt.style.setProperty('padding', '3mm 2mm 6mm 2mm')
    clonedReceipt.style.setProperty('margin', '0 auto')
    clonedReceipt.style.setProperty('font-family', "'Courier New', Courier, monospace")
    clonedReceipt.style.setProperty('box-sizing', 'border-box')
    clonedReceipt.removeAttribute('id')
    clonedReceipt.removeAttribute('class')

    // Build a standalone HTML document
    const printHTML = `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8">
  <title>${docTitle}</title>
  <style>
    @page {
      margin: 0;
      size: ${widthMm}mm auto;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${widthMm}mm;
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      color: #000000 !important;
      color-scheme: light !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    img {
      max-width: 100%;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>${clonedReceipt.outerHTML}</body>
</html>`

    // Open a new window, write content, print it
    const printWin = window.open('', '_blank', `width=${widthMm * 3},height=800`)
    if (!printWin) {
      // Fallback: if popup blocked, try iframe approach
      const iframe = document.createElement('iframe')
      iframe.id = 'pos-print-iframe'
      iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:0;height:0;border:none;'
      document.body.appendChild(iframe)
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document
      if (iframeDoc) {
        iframeDoc.open()
        iframeDoc.write(printHTML)
        iframeDoc.close()
        setTimeout(() => {
          iframe.contentWindow?.print()
          setTimeout(() => iframe.remove(), 2000)
        }, 300)
      }
      return
    }

    printWin.document.open()
    printWin.document.write(printHTML)
    printWin.document.close()

    // Wait for images/content to load, then print
    printWin.onload = () => {
      setTimeout(() => {
        printWin.print()
        setTimeout(() => printWin.close(), 1000)
      }, 200)
    }
    // Fallback if onload doesn't fire
    setTimeout(() => {
      if (!printWin.closed) {
        printWin.print()
        setTimeout(() => printWin.close(), 1000)
      }
    }, 1500)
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

  const receiptWidthClass = selectedWidth === 58 ? 'max-w-[280px]' : 'max-w-[340px]'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto font-outfit p-4 sm:p-6 bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800">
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
              onClick={() => setSelectedWidth(80)}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all ${
                selectedWidth === 80
                  ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
              }`}
            >
              80mm
            </button>
            <button
              type="button"
              onClick={() => setSelectedWidth(58)}
              className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all ${
                selectedWidth === 58
                  ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
              }`}
            >
              58mm
            </button>
          </div>
        </DialogHeader>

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
                          ⚠️ Izoh: {it.note}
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

            {/* 2. CUSTOMER & PRECHECK RECEIPT FORMAT */}
            {(type === 'customer' || type === 'precheck') && order && (
              <div className="space-y-2 text-black">
                {/* Header */}
                <div className="text-center space-y-0.5 border-b border-dashed border-black pb-2">
                  {restaurant?.logo_url && (
                    <img
                      src={restaurant.logo_url}
                      alt="Logo"
                      className="h-10 w-10 mx-auto object-cover rounded-full mb-1"
                    />
                  )}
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

                  {type === 'precheck' && (
                    <div className="font-bold text-sm bg-black text-white py-0.5 mt-1">
                      *** HISOB-KITOB VARAQASI ***
                    </div>
                  )}
                </div>

                {/* Metadata */}
                <div className="text-[11px] space-y-0.5 border-b border-dashed border-black pb-1.5 pt-1">
                  <div className="flex justify-between">
                    <span>Chek raqami:</span>
                    <span className="font-bold">#{order.order_number}</span>
                  </div>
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
                    <span>{cashierName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sana & Vaqt:</span>
                    <span>
                      {new Date().toLocaleDateString('uz-UZ')}{' '}
                      {new Date().toLocaleTimeString('uz-UZ', {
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
                    <span className="flex-1">Taom</span>
                    <span className="w-10 text-center">Soni</span>
                    <span className="w-16 text-right">Narx</span>
                    <span className="w-16 text-right">Jami</span>
                  </div>

                  <div className="space-y-1">
                    {items.map((it, idx) => {
                      const itemTotal = Number(it.price) * (it.qty || 1)
                      return (
                        <div key={idx} className="flex justify-between text-[11px]">
                          <span className="flex-1 truncate pr-1">{it.name_uz}</span>
                          <span className="w-10 text-center font-bold">
                            {it.qty}
                          </span>
                          <span className="w-16 text-right text-[10px]">
                            {formatMoney(it.price)}
                          </span>
                          <span className="w-16 text-right font-bold">
                            {formatMoney(itemTotal)}
                          </span>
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

                {/* QR Code and Footer */}
                <div className="text-center pt-2 border-t border-dashed border-black space-y-1">
                  {qrCodeUrl && (
                    <div className="flex justify-center my-1">
                      <img
                        src={qrCodeUrl}
                        alt="QR Check"
                        className="w-20 h-20"
                      />
                    </div>
                  )}
                  <div className="text-[10px] font-bold">
                    Xaridingiz uchun rahmat!
                  </div>
                  <div className="text-[9px] text-gray-600">
                    Bizni tanlaganingizdan mamnunmiz · Yana kutib qolamiz!
                  </div>
                </div>
              </div>
            )}

            {/* 3. Z-REPORT (SHIFT CLOSING) FORMAT */}
            {type === 'shift_z' && shift && (
              <div className="space-y-2 text-black">
                <div className="text-center border-b-2 border-black pb-2 space-y-0.5">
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
        <div className="flex gap-2 pt-3 border-t border-stone-200 dark:border-stone-800">
          <Button
            type="button"
            variant="outline"
            className="flex-1 rounded-xl text-xs font-bold"
            onClick={() => onOpenChange(false)}
          >
            Yopish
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
