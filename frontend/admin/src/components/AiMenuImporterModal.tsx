import { useState, useRef, type ChangeEvent } from 'react'
import {
  Sparkles,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
  RefreshCw,
  Edit2,
  Plus,
  Check,
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { formatMoney } from '@/lib/utils'

export interface ParsedItem {
  name_uz: string
  name_ru?: string
  description_uz?: string
  description_ru?: string
  price: number
  prep_minutes?: number
  selected?: boolean
}

export interface ParsedCategory {
  name_uz: string
  name_ru?: string
  items: ParsedItem[]
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AiMenuImporterModal({ open, onOpenChange, onSuccess }: Props) {
  const [step, setStep] = useState<'upload' | 'analyzing' | 'review'>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [filePreview, setFilePreview] = useState<string | null>(null)
  const [rawText, setRawText] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isCommitting, setIsCommitting] = useState(false)
  const [parsedCategories, setParsedCategories] = useState<ParsedCategory[]>([])

  const fileInputRef = useRef<HTMLInputElement>(null)

  const resetState = () => {
    setStep('upload')
    setFile(null)
    setFilePreview(null)
    setRawText('')
    setErrorMsg(null)
    setIsCommitting(false)
    setParsedCategories([])
  }

  const handleClose = () => {
    resetState()
    onOpenChange(false)
  }

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (!selected) return

    if (selected.size > 20 * 1024 * 1024) {
      setErrorMsg("Fayl hajmi 20MB dan oshmasligi kerak")
      return
    }

    setFile(selected)
    setErrorMsg(null)

    if (selected.type.startsWith('image/')) {
      const url = URL.createObjectURL(selected)
      setFilePreview(url)
    } else {
      setFilePreview(null)
    }
  }

  const handleStartAnalysis = async () => {
    if (!file && !rawText.trim()) {
      setErrorMsg("Iltimos, menyu rasmini yuklang yoki matnini kiriting")
      return
    }

    setStep('analyzing')
    setErrorMsg(null)

    try {
      const formData = new FormData()
      if (file) {
        formData.append('file', file)
      }
      if (rawText.trim()) {
        formData.append('text', rawText.trim())
      }

      const res = await api.post<{ success: boolean; categories: ParsedCategory[] }>(
        '/admin/menu/ai-parse',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      )

      if (res.data?.categories && res.data.categories.length > 0) {
        // Mark all items selected by default
        const withSelection = res.data.categories.map((c) => ({
          ...c,
          items: c.items.map((it) => ({
            ...it,
            selected: true,
            price: Number(it.price) || 0,
          })),
        }))
        setParsedCategories(withSelection)
        setStep('review')
      } else {
        throw new Error("Menyudan taomlar topilmadi. Iltimos, sifatliroq rasm yoki matn kiriting.")
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || err.message || "AI tahlilida xatolik yuz berdi")
      setStep('upload')
    }
  }

  const toggleItemSelect = (catIdx: number, itemIdx: number) => {
    setParsedCategories((prev) => {
      const copy = [...prev]
      const cat = { ...copy[catIdx] }
      const items = [...cat.items]
      items[itemIdx] = { ...items[itemIdx], selected: !items[itemIdx].selected }
      cat.items = items
      copy[catIdx] = cat
      return copy
    })
  }

  const updateItemField = (catIdx: number, itemIdx: number, field: keyof ParsedItem, value: any) => {
    setParsedCategories((prev) => {
      const copy = [...prev]
      const cat = { ...copy[catIdx] }
      const items = [...cat.items]
      items[itemIdx] = { ...items[itemIdx], [field]: value }
      cat.items = items
      copy[catIdx] = cat
      return copy
    })
  }

  const handleCommit = async () => {
    setIsCommitting(true)
    setErrorMsg(null)

    try {
      // Filter out unselected items
      const payloadCategories = parsedCategories
        .map((c) => ({
          name_uz: c.name_uz,
          name_ru: c.name_ru || c.name_uz,
          items: c.items
            .filter((it) => it.selected)
            .map((it) => ({
              name_uz: it.name_uz,
              name_ru: it.name_ru || it.name_uz,
              description_uz: it.description_uz || '',
              description_ru: it.description_ru || it.description_uz || '',
              price: Number(it.price) || 0,
              prep_minutes: Number(it.prep_minutes) || 15,
            })),
        }))
        .filter((c) => c.items.length > 0)

      if (payloadCategories.length === 0) {
        setErrorMsg("Hech qanday taom tanlanmadi!")
        setIsCommitting(false)
        return
      }

      await api.post('/admin/menu/ai-commit', { categories: payloadCategories })

      onSuccess()
      handleClose()
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || err.message || "Saqlashda xatolik yuz berdi")
    } finally {
      setIsCommitting(false)
    }
  }

  const totalSelectedItems = parsedCategories.reduce(
    (sum, c) => sum + c.items.filter((it) => it.selected).length,
    0
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-white dark:bg-[#1E1B18] text-stone-900 dark:text-stone-100 p-6 max-h-[92vh] flex flex-col rounded-[2.2rem] border border-stone-200 dark:border-stone-800 shadow-2xl font-outfit">
        <DialogHeader className="pb-3 border-b border-stone-100 dark:border-stone-800">
          <DialogTitle className="text-xl font-bold flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 flex items-center justify-center text-[#292524] dark:text-[#FFB7B2]">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-lg font-bold">AI Menu Importer (Gemini Vision)</span>
              <p className="text-xs text-stone-500 dark:text-stone-400 font-normal">
                Qog'oz menyu rasmi, PDF yoki matndan avtomatik taomlarni kiritish
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        {errorMsg && (
          <div className="my-2 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ========================================================
            STEP 1: UPLOAD / INPUT
            ======================================================== */}
        {step === 'upload' && (
          <div className="space-y-4 py-2 overflow-y-auto">
            {/* File Drag & Drop / Click Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-6 rounded-[1.75rem] border-2 border-dashed border-stone-300 dark:border-stone-700 hover:border-[#FFB7B2] bg-stone-50/60 dark:bg-stone-900/40 cursor-pointer transition text-center space-y-3 group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={handleFileSelect}
              />
              <div className="w-12 h-12 rounded-2xl bg-white dark:bg-stone-800 shadow-sm flex items-center justify-center mx-auto text-stone-600 dark:text-stone-300 group-hover:scale-110 transition">
                <UploadCloud className="w-6 h-6 text-[#292524] dark:text-[#FFB7B2]" />
              </div>
              <div>
                <p className="font-bold text-sm text-stone-800 dark:text-stone-200">
                  {file ? file.name : "Menyu fotosurati yoki PDF faylini tanlang"}
                </p>
                <p className="text-xs text-stone-400 mt-1">
                  JPG, PNG, WebP yoki PDF (Maks. 20MB)
                </p>
              </div>
            </div>

            {/* Thumbnail preview if image */}
            {filePreview && (
              <div className="relative w-full max-h-48 rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-black/5 flex items-center justify-center">
                <img
                  src={filePreview}
                  alt="Menyu preview"
                  className="max-h-48 object-contain rounded-2xl"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setFile(null)
                    setFilePreview(null)
                  }}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-black transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Alternative Textarea for raw text */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                Yoki menyu matnini nusxalab qo'ying:
              </label>
              <Textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Masalan:&#10;Sho'rvalar:&#10;Mastava - 25000 so'm&#10;Ko'za sho'rva - 32000 so'm&#10;&#10;Taomlar:&#10;Osh palov - 38000 so'm"
                rows={5}
                className="rounded-2xl text-xs bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800"
              />
            </div>
          </div>
        )}

        {/* ========================================================
            STEP 2: ANALYZING (PROGRESS)
            ======================================================== */}
        {step === 'analyzing' && (
          <div className="py-16 text-center space-y-4">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 animate-ping" />
              <div className="w-16 h-16 rounded-full bg-[#FFE4E1] dark:bg-[#292524] text-[#292524] dark:text-[#FFB7B2] flex items-center justify-center text-3xl font-bold shadow-lg border border-[#FFB7B2]/40">
                <Sparkles className="w-8 h-8 animate-spin" />
              </div>
            </div>

            <div className="space-y-1">
              <h4 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                Gemini AI Menyuni Tahlil Qilmoqda...
              </h4>
              <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mx-auto">
                Taom nomlari, narxlari va kategoriyalari sun'iy intellekt yordamida o'qilmoqda. Bir necha soniya kuting...
              </p>
            </div>
          </div>
        )}

        {/* ========================================================
            STEP 3: REVIEW & EDIT
            ======================================================== */}
        {step === 'review' && (
          <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-1 max-h-[60vh]">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-stone-100 dark:bg-stone-900 text-xs font-semibold">
              <span className="text-stone-700 dark:text-stone-300">
                Aniqlangan kategoriyalar: <strong>{parsedCategories.length} ta</strong> | Tanlangan taomlar: <strong>{totalSelectedItems} ta</strong>
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setStep('upload')}
                className="text-xs h-7 rounded-xl text-stone-500 hover:text-stone-900"
              >
                Qayta yuklash ↻
              </Button>
            </div>

            {parsedCategories.map((cat, cIdx) => (
              <div
                key={cIdx}
                className="p-4 rounded-[1.75rem] border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/30 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-stone-200/70 dark:border-stone-800">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-stone-900 dark:text-stone-100">
                      📂 {cat.name_uz}
                    </span>
                    {cat.name_ru && cat.name_ru !== cat.name_uz && (
                      <span className="text-xs text-stone-400">({cat.name_ru})</span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-stone-500">
                    {cat.items.length} ta taom
                  </span>
                </div>

                <div className="space-y-2">
                  {cat.items.map((it, iIdx) => (
                    <div
                      key={iIdx}
                      className={`p-3 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                        it.selected
                          ? 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 shadow-sm'
                          : 'bg-stone-100/50 dark:bg-stone-900/20 border-transparent opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <input
                          type="checkbox"
                          checked={it.selected}
                          onChange={() => toggleItemSelect(cIdx, iIdx)}
                          className="w-4 h-4 rounded text-[#292524] accent-[#FFB7B2] cursor-pointer"
                        />
                        <div className="flex-1 space-y-1">
                          <Input
                            value={it.name_uz}
                            onChange={(e) => updateItemField(cIdx, iIdx, 'name_uz', e.target.value)}
                            placeholder="Taom nomi"
                            className="h-8 text-xs font-bold rounded-xl bg-transparent"
                          />
                          <Input
                            value={it.description_uz || ''}
                            onChange={(e) => updateItemField(cIdx, iIdx, 'description_uz', e.target.value)}
                            placeholder="Tavsifi (ixtiyoriy)"
                            className="h-7 text-[11px] rounded-xl text-stone-500 bg-transparent"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            value={it.price}
                            onChange={(e) => updateItemField(cIdx, iIdx, 'price', Number(e.target.value))}
                            placeholder="Narxi"
                            className="h-8 w-28 text-xs font-extrabold rounded-xl text-right"
                          />
                          <span className="text-xs font-semibold text-stone-500">so'm</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer buttons */}
        <DialogFooter className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            className="rounded-2xl text-xs font-semibold"
          >
            Bekor qilish
          </Button>

          {step === 'upload' && (
            <Button
              type="button"
              onClick={handleStartAnalysis}
              className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl px-5 py-2.5 shadow-soft flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Tahlilni Boshlash ✨</span>
            </Button>
          )}

          {step === 'review' && (
            <Button
              type="button"
              onClick={handleCommit}
              disabled={isCommitting || totalSelectedItems === 0}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl px-6 py-2.5 shadow-soft flex items-center gap-2 disabled:opacity-50"
            >
              {isCommitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Bazaga saqlanmoqda...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{totalSelectedItems} ta taomni Menyu ga saqlash ✓</span>
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
