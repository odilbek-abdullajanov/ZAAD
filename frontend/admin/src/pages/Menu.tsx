import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { api, type MenuCategory, type MenuItem } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog'
import { Pencil, Trash2, Plus, UtensilsCrossed, Sparkles } from 'lucide-react'
import { formatMoney } from '@/lib/utils'
import { ImageUpload } from '@/components/ImageUpload'
import { AiMenuImporterModal } from '@/components/AiMenuImporterModal'

type CategoryForm = {
  id?: string
  name_uz: string
  name_ru: string
  sort_order: number
  is_active: boolean
}

type ItemForm = {
  id?: string
  category_id: string
  name_uz: string
  name_ru: string
  description_uz: string
  description_ru: string
  price: string
  image_url: string
  is_available: boolean
  is_daily_special: boolean
  prep_minutes: string
  sort_order: number
  mxik_code?: string
  package_code?: string
  vat_percent?: string
}

const emptyCategory: CategoryForm = { name_uz: '', name_ru: '', sort_order: 0, is_active: true }
const emptyItem: ItemForm = {
  category_id: '',
  name_uz: '',
  name_ru: '',
  description_uz: '',
  description_ru: '',
  price: '',
  image_url: '',
  is_available: true,
  is_daily_special: false,
  prep_minutes: '',
  sort_order: 0,
  mxik_code: '',
  package_code: '796',
  vat_percent: '0',
}

const FOOD_DICTIONARY: Record<string, string> = {
  "osh": "Плов",
  "palov": "Плов",
  "to'y oshi": "Свадебный плов",
  "choyxona oshi": "Чайханский плов",
  "somsa": "Самса",
  "tandir somsa": "Тандырная самса",
  "shashlik": "Шашлык",
  "qiyma shashlik": "Люля-кебаб (молотый шашлык)",
  "kuskovoy shashlik": "Кусковой шашлык",
  "jigar shashlik": "Шашлык из печени",
  "tovuq shashlik": "Шашлык из курицы",
  "sho'rva": "Шурпа",
  "shorva": "Шурпа",
  "mastava": "Мастава",
  "lag'mon": "Лагман",
  "lagmon": "Лагман",
  "qovurma lag'mon": "Жареный лагман",
  "manti": "Манты",
  "xonim": "Ханум",
  "chuchvara": "Чучвара",
  "norin": "Нарын",
  "jiz": "Джиз",
  "qozon kabob": "Казан-кебаб",
  "bifshteks": "Бифштекс",
  "kotlet": "Котлета",
  "salat": "Салат",
  "achchiq-chuchuk": "Ачичук",
  "achichuk": "Ачичук",
  "bahor salati": "Весенний салат",
  "fransuzcha salat": "Французский салат",
  "sezar": "Цезарь",
  "grekcha": "Греческий салат",
  "olivye": "Оливье",
  "non": "Лепёшка",
  "patir": "Патыр",
  "tandir non": "Тандырная лепёшка",
  "choy": "Чай",
  "ko'k choy": "Зелёный чай",
  "qora choy": "Чёрный чай",
  "limonli choy": "Чай с лимоном",
  "qahva": "Кофе",
  "kofe": "Кофе",
  "suv": "Вода",
  "gazli suv": "Газированная вода",
  "gazsiz suv": "Негазированная вода",
  "sharbat": "Сок",
  "sok": "Сок",
  "kompot": "Компот",
  "ayron": "Айран",
  "kola": "Кола",
  "fanta": "Фанта",
  "sprite": "Спрайт",
  "muzqaymoq": "Мороженое",
  "pitsa": "Пицца",
  "burger": "Бургер",
  "chizburger": "Чизбургер",
  "lavash": "Лаваш",
  "klab sendvich": "Клаб-сэндвич",
  "kartoshka fri": "Картофель фри",
  "derevenskiy kartoshka": "Картофель по-деревенски",
  "naggets": "Наггетсы",
  "tovuq": "Курица",
  "go'sht": "Мясо",
  "baliq": "Рыба",
  "garnir": "Гарнир",
  "guruch": "Рис",
  "pyure": "Пюре",
  "ichimliklar": "Напитки",
  "issiq ichimliklar": "Горячие напитки",
  "sovuq ichimliklar": "Холодные напитки",
  "shirinliklar": "Десерты",
  "desert": "Десерт",
  "desertlar": "Десерты",
  "tort": "Торт",
  "chizkeyk": "Чизкейк",
  "birinchi taomlar": "Первые блюда",
  "ikkinchi taomlar": "Вторые блюда",
  "milliy taomlar": "Национальные блюда",
  "yevropa taomlari": "Европейские блюда",
  "turk taomlari": "Турецкие блюда",
  "gazaklar": "Закуски",
  "issiq taomlar": "Горячие блюда",
  "salatlar": "Салаты",
  "sho'rvalar": "Супы",
  "fast fud": "Фастфуд",
  "kabob": "Кебаб",
  "sous": "Соус",
  "non mahsulotlari": "Мучные изделия",
}

function transliterateUzToRu(str: string): string {
  const map: Record<string, string> = {
    "sh": "ш", "Sh": "Ш", "SH": "Ш",
    "ch": "ч", "Ch": "Ч", "CH": "Ч",
    "yo": "ё", "Yo": "Ё", "YO": "Ё",
    "yu": "ю", "Yu": "Ю", "YU": "Ю",
    "ya": "я", "Ya": "Я", "YA": "Я",
    "ye": "е", "Ye": "Е", "YE": "Е",
    "o'": "о", "O'": "О", "g'": "г", "G'": "Г",
    "oʻ": "о", "Oʻ": "О", "gʻ": "г", "Gʻ": "Г",
    "a": "а", "b": "б", "d": "д", "e": "е", "f": "ф", "g": "г", "h": "х",
    "i": "и", "j": "ж", "k": "к", "l": "л", "m": "м", "n": "н", "o": "о",
    "p": "п", "q": "к", "r": "р", "s": "с", "t": "т", "u": "у", "v": "в",
    "x": "х", "y": "й", "z": "з",
    "A": "А", "B": "Б", "D": "Д", "E": "Е", "F": "Ф", "G": "Г", "H": "Х",
    "I": "И", "J": "Ж", "K": "К", "L": "Л", "M": "М", "N": "Н", "O": "О",
    "P": "П", "Q": "К", "R": "Р", "S": "С", "T": "Т", "U": "У", "V": "В",
    "X": "Х", "Y": "Й", "Z": "З"
  }
  let res = str
  for (const k of ["sh", "Sh", "SH", "ch", "Ch", "CH", "yo", "Yo", "YO", "yu", "Yu", "YU", "ya", "Ya", "YA", "ye", "Ye", "YE", "o'", "O'", "g'", "G'", "oʻ", "Oʻ", "gʻ", "Gʻ"]) {
    res = res.split(k).join(map[k])
  }
  return res.split('').map(c => map[c] || c).join('')
}

function autoTranslateUzToRu(text: string): string {
  if (!text || !text.trim()) return ''
  const trimmed = text.trim()
  const lower = trimmed.toLowerCase().replace(/['`ʻ’]/g, "'")
  if (FOOD_DICTIONARY[lower]) {
    return FOOD_DICTIONARY[lower]
  }
  const words = trimmed.split(/\s+/)
  const translated = words.map(w => {
    const clean = w.toLowerCase().replace(/['`ʻ’]/g, "'")
    if (FOOD_DICTIONARY[clean]) return FOOD_DICTIONARY[clean]
    return transliterateUzToRu(w)
  })
  return translated.join(' ')
}

export function MenuPage() {
  const { t, i18n } = useTranslation()
  const [categories, setCategories] = useState<MenuCategory[]>([])
  const [items, setItems] = useState<MenuItem[]>([])
  const [activeCat, setActiveCat] = useState<string | null>(null)

  const [catForm, setCatForm] = useState<CategoryForm | null>(null)
  const [itemForm, setItemForm] = useState<ItemForm | null>(null)
  const [aiModalOpen, setAiModalOpen] = useState(false)

  async function load() {
    const [c, i] = await Promise.all([
      api.get<MenuCategory[]>('/admin/menu/categories'),
      api.get<MenuItem[]>('/admin/menu/items'),
    ])
    setCategories(c.data)
    setItems(i.data)
    if (c.data.length > 0 && (activeCat === null || !c.data.find((x) => x.id === activeCat))) {
      setActiveCat(c.data[0].id)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const lang = i18n.language as 'uz' | 'ru'

  const visibleItems = activeCat ? items.filter((x) => x.category_id === activeCat) : []

  async function saveCategory(e: FormEvent) {
    e.preventDefault()
    if (!catForm) return
    const nameUz = catForm.name_uz.trim()
    const nameRu = catForm.name_ru.trim() || nameUz
    const body: Record<string, unknown> = {
      name_uz: nameUz,
      name_ru: nameRu,
      sort_order: catForm.sort_order,
      is_active: catForm.is_active,
    }
    if (catForm.id) {
      await api.patch(`/admin/menu/categories/${catForm.id}`, body)
    } else {
      await api.post('/admin/menu/categories', body)
    }
    setCatForm(null)
    await load()
  }

  async function deleteCategory(c: MenuCategory) {
    if (!confirm(t('menu.confirm_delete'))) return
    await api.delete(`/admin/menu/categories/${c.id}`)
    await load()
  }

  async function saveItem(e: FormEvent) {
    e.preventDefault()
    if (!itemForm) return
    const nameUz = itemForm.name_uz.trim()
    const nameRu = itemForm.name_ru.trim() || nameUz
    const descUz = itemForm.description_uz.trim() || null
    const descRu = itemForm.description_ru.trim() || descUz
    const body: Record<string, unknown> = {
      category_id: itemForm.category_id,
      name_uz: nameUz,
      name_ru: nameRu,
      description_uz: descUz,
      description_ru: descRu,
      price: itemForm.price,
      image_url: itemForm.image_url || null,
      is_available: itemForm.is_available,
      is_daily_special: itemForm.is_daily_special,
      prep_minutes: itemForm.prep_minutes ? parseInt(itemForm.prep_minutes, 10) : null,
      sort_order: itemForm.sort_order,
      mxik_code: itemForm.mxik_code?.trim() || null,
      package_code: itemForm.package_code?.trim() || '796',
      vat_percent: itemForm.vat_percent !== undefined && itemForm.vat_percent !== '' ? parseFloat(itemForm.vat_percent) : 0,
    }
    if (itemForm.id) {
      await api.patch(`/admin/menu/items/${itemForm.id}`, body)
    } else {
      await api.post('/admin/menu/items', body)
    }
    setItemForm(null)
    await load()
  }

  async function deleteItem(it: MenuItem) {
    if (!confirm(t('menu.confirm_delete'))) return
    await api.delete(`/admin/menu/items/${it.id}`)
    await load()
  }

  return (
    <div className="space-y-6 w-full font-outfit pb-24">

      {/* Title Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>Taomlar Katalogi</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            {t('menu.title')}
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Kategoriyalar, taomlar, narxlar va rasm galereyasini boshqarish
          </p>
        </div>

        <div className="flex gap-2 self-start sm:self-center">
          <Button
            size="sm"
            onClick={() => setAiModalOpen(true)}
            className="bg-[#FFE4E1] hover:bg-[#ffd1cc] text-[#292524] border border-[#FFB7B2]/60 dark:bg-[#292524] dark:hover:bg-[#3d3835] dark:text-[#FFB7B2] font-bold text-xs rounded-2xl shadow-soft-sm flex items-center gap-1.5"
          >
            <Sparkles className="h-4 w-4 text-[#FF857F] animate-pulse" />
            <span>AI Menu Importer ✨</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setCatForm({ ...emptyCategory })}
            variant="outline"
            className="rounded-2xl border-stone-200 dark:border-stone-700 text-xs font-bold"
          >
            <Plus className="h-4 w-4 mr-1" />
            + Kategoriya
          </Button>
          <Button
            size="sm"
            disabled={!activeCat}
            onClick={() => setItemForm({ ...emptyItem, category_id: activeCat || '' })}
            className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
          >
            <Plus className="h-4 w-4 mr-1" />
            {t('menu.add_item')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Categories list */}
        <Card className="lg:col-span-1 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-5 border-b border-stone-100 dark:border-stone-800">
            <CardTitle className="text-base font-bold text-[#292524] dark:text-[#FDFCF8]">{t('menu.categories')}</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setCatForm({ ...emptyCategory })} className="rounded-xl h-8 w-8 p-0">
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-1.5 p-3">
            {categories.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  activeCat === c.id
                    ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm dark:bg-[#292524] dark:text-[#FFB7B2]'
                    : 'text-[#78716C] dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-900'
                }`}
                onClick={() => setActiveCat(c.id)}
              >
                <div className="flex items-center gap-2 truncate">
                  <span>{lang === 'ru' ? c.name_ru : c.name_uz}</span>
                  {!c.is_active && <Badge variant="outline" className="text-[9px] px-1.5 py-0">off</Badge>}
                </div>
                <div className="opacity-0 group-hover:opacity-100 flex gap-1 items-center shrink-0">
                  <button
                    className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg"
                    onClick={(e) => {
                      e.stopPropagation()
                      setCatForm({ ...c })
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    className="p-1 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 rounded-lg"
                    onClick={(e) => {
                      e.stopPropagation()
                      void deleteCategory(c)
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Menu Items */}
        <Card className="lg:col-span-3 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-6 border-b border-stone-100 dark:border-stone-800">
            <CardTitle className="text-base font-bold text-[#292524] dark:text-[#FDFCF8]">{t('menu.items')}</CardTitle>
            <span className="text-xs font-semibold text-[#78716C] dark:text-stone-400">
              Jami: {visibleItems.length} ta taom
            </span>
          </CardHeader>
          <CardContent className="space-y-3 p-6">
            {visibleItems.length === 0 ? (
              <div className="text-center text-[#78716C] dark:text-stone-400 py-16 font-medium">
                Ushbu kategoriyada taomlar mavjud emas
              </div>
            ) : (
              visibleItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 bg-stone-50/50 dark:bg-stone-900/50 hover:shadow-soft-sm transition-all">
                  <div className="flex items-center gap-4">
                    {it.image_url ? (
                      <img src={it.image_url} alt={it.name_uz} className="w-14 h-14 rounded-2xl object-cover border border-stone-200/80 dark:border-stone-800 shadow-soft-sm" />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-[#FFE4E1]/50 dark:bg-stone-800 flex items-center justify-center text-[#292524] dark:text-[#FFB7B2] font-bold text-lg">
                        🍽️
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                        {lang === 'ru' ? it.name_ru : it.name_uz}
                        {!it.is_available && <Badge variant="outline" className="text-[10px]">Mavjud emas</Badge>}
                        {it.is_daily_special && <Badge className="text-[10px]">★ Kun taomi</Badge>}
                      </div>
                      <div className="text-xs text-[#78716C] dark:text-stone-400 font-medium">
                        <span className="font-bold text-[#292524] dark:text-[#FFB7B2]">{formatMoney(it.price)} so'm</span>
                        {it.prep_minutes && ` · ⏱️ ${it.prep_minutes} daq`}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl border-stone-200 dark:border-stone-700 h-9 w-9 p-0"
                      onClick={() =>
                        setItemForm({
                          id: it.id,
                          category_id: it.category_id,
                          name_uz: it.name_uz,
                          name_ru: it.name_ru,
                          description_uz: it.description_uz || '',
                          description_ru: it.description_ru || '',
                          price: it.price,
                          image_url: it.image_url || '',
                          is_available: it.is_available,
                          is_daily_special: it.is_daily_special,
                          prep_minutes: it.prep_minutes ? String(it.prep_minutes) : '',
                          sort_order: it.sort_order,
                          mxik_code: it.mxik_code || '',
                          package_code: it.package_code || '796',
                          vat_percent: it.vat_percent !== undefined && it.vat_percent !== null ? String(it.vat_percent) : '0',
                        })
                      }
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 h-9 w-9 p-0"
                      onClick={() => void deleteItem(it)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Dialog */}
      <Dialog open={!!catForm} onOpenChange={(o) => !o && setCatForm(null)}>
        <DialogContent className="max-w-md bg-[#FDFCF8] dark:bg-[#1C1917] border-stone-200 dark:border-stone-800 rounded-[2.5rem] p-6 shadow-soft-xl font-outfit">
          {catForm && (
            <form onSubmit={saveCategory} className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8]">
                  {catForm.id ? t('menu.edit') : t('menu.add_category')}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('menu.name_uz')} *</Label>
                <Input
                  value={catForm.name_uz}
                  onChange={(e) => setCatForm({ ...catForm, name_uz: e.target.value })}
                  placeholder="Masalan: Milliy taomlar"
                  required
                  className="rounded-2xl border-stone-200 dark:border-stone-800"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    {t('menu.name_ru')} <span className="text-[11px] font-normal text-stone-400">(ixtiyoriy)</span>
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      if (catForm.name_uz) {
                        setCatForm({ ...catForm, name_ru: autoTranslateUzToRu(catForm.name_uz) })
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF8A80] hover:text-[#E94840] dark:text-[#FFB7B2] dark:hover:text-[#ffa9a3] transition-colors"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Avto-tarjima</span>
                  </button>
                </div>
                <Input
                  value={catForm.name_ru}
                  onChange={(e) => setCatForm({ ...catForm, name_ru: e.target.value })}
                  placeholder="Bo'sh qolsa o'zbekchadan olinadi"
                  className="rounded-2xl border-stone-200 dark:border-stone-800"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={catForm.is_active}
                  onChange={(e) => setCatForm({ ...catForm, is_active: e.target.checked })}
                  className="w-4 h-4 rounded text-[#292524] focus:ring-[#FFB7B2]"
                />
                <Label className="text-xs font-semibold text-[#292524] dark:text-[#FDFCF8]">{t('menu.is_available')}</Label>
              </div>
              <DialogFooter className="pt-2">
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="rounded-2xl border-stone-200 dark:border-stone-700">{t('common.cancel')}</Button>
                </DialogClose>
                <Button type="submit" className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft">
                  {t('menu.save')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Item Dialog */}
      <Dialog open={!!itemForm} onOpenChange={(o) => !o && setItemForm(null)}>
        <DialogContent className="max-w-2xl bg-[#FDFCF8] dark:bg-[#1C1917] border-stone-200 dark:border-stone-800 rounded-[2.5rem] p-6 shadow-soft-xl font-outfit">
          {itemForm && (
            <form onSubmit={saveItem} className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8]">
                  {itemForm.id ? t('menu.edit') : t('menu.add_item')}
                </DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('menu.category')} *</Label>
                  <Select value={itemForm.category_id} onValueChange={(v) => setItemForm({ ...itemForm, category_id: v })}>
                    <SelectTrigger className="rounded-2xl border-stone-200 dark:border-stone-800"><SelectValue /></SelectTrigger>
                    <SelectContent className="rounded-2xl border-stone-200 dark:border-stone-800">
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{lang === 'ru' ? c.name_ru : c.name_uz}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('menu.price')} *</Label>
                  <Input type="number" step="0.01" min="0" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} required className="rounded-2xl border-stone-200 dark:border-stone-800" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('menu.name_uz')} *</Label>
                  <Input
                    value={itemForm.name_uz}
                    onChange={(e) => setItemForm({ ...itemForm, name_uz: e.target.value })}
                    placeholder="Masalan: To'y oshi"
                    required
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                      {t('menu.name_ru')} <span className="text-[11px] font-normal text-stone-400">(ixtiyoriy)</span>
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        if (itemForm.name_uz) {
                          setItemForm({
                            ...itemForm,
                            name_ru: autoTranslateUzToRu(itemForm.name_uz),
                            description_ru: itemForm.description_uz ? autoTranslateUzToRu(itemForm.description_uz) : itemForm.description_ru,
                          })
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF8A80] hover:text-[#E94840] dark:text-[#FFB7B2] dark:hover:text-[#ffa9a3] transition-colors"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Avto-tarjima</span>
                    </button>
                  </div>
                  <Input
                    value={itemForm.name_ru}
                    onChange={(e) => setItemForm({ ...itemForm, name_ru: e.target.value })}
                    placeholder="Bo'sh qolsa o'zbekchadan olinadi"
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('menu.description_uz')}</Label>
                  <Textarea
                    value={itemForm.description_uz}
                    onChange={(e) => setItemForm({ ...itemForm, description_uz: e.target.value })}
                    placeholder="Tarkibi, xususiyatlari..."
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    {t('menu.description_ru')} <span className="text-[11px] font-normal text-stone-400">(ixtiyoriy)</span>
                  </Label>
                  <Textarea
                    value={itemForm.description_ru}
                    onChange={(e) => setItemForm({ ...itemForm, description_ru: e.target.value })}
                    placeholder="Bo'sh qolsa o'zbekchadan olinadi"
                    className="rounded-2xl border-stone-200 dark:border-stone-800"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('menu.prep_minutes')}</Label>
                  <Input type="number" min="1" max="240" value={itemForm.prep_minutes} onChange={(e) => setItemForm({ ...itemForm, prep_minutes: e.target.value })} className="rounded-2xl border-stone-200 dark:border-stone-800" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    MXIK (ИКПУ) Kodi <span className="text-[10px] text-stone-400">(DSQ)</span>
                  </Label>
                  <Input
                    placeholder="Bo'sh qolsa: 10802001001000000"
                    value={itemForm.mxik_code || ''}
                    onChange={(e) => setItemForm({ ...itemForm, mxik_code: e.target.value })}
                    className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    QQS stavkasi (%) <span className="text-[10px] text-stone-400">(0 yoki 12)</span>
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="0"
                    value={itemForm.vat_percent || '0'}
                    onChange={(e) => setItemForm({ ...itemForm, vat_percent: e.target.value })}
                    className="rounded-2xl border-stone-200 dark:border-stone-800 font-mono text-xs"
                  />
                </div>
                <ImageUpload
                  value={itemForm.image_url || null}
                  onChange={(url) => setItemForm({ ...itemForm, image_url: url || '' })}
                  label={t('menu.image_url')}
                  aspect="square"
                />

                <div className="flex items-center gap-2 pt-1">
                  <input type="checkbox" checked={itemForm.is_available} onChange={(e) => setItemForm({ ...itemForm, is_available: e.target.checked })} className="w-4 h-4 rounded text-[#292524] focus:ring-[#FFB7B2]" />
                  <Label className="text-xs font-semibold text-[#292524] dark:text-[#FDFCF8]">{t('menu.is_available')}</Label>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input type="checkbox" checked={itemForm.is_daily_special} onChange={(e) => setItemForm({ ...itemForm, is_daily_special: e.target.checked })} className="w-4 h-4 rounded text-[#292524] focus:ring-[#FFB7B2]" />
                  <Label className="text-xs font-semibold text-[#292524] dark:text-[#FDFCF8]">{t('menu.is_daily_special')}</Label>
                </div>
              </div>
              <DialogFooter className="pt-2">
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="rounded-2xl border-stone-200 dark:border-stone-700">{t('common.cancel')}</Button>
                </DialogClose>
                <Button type="submit" className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft">
                  {t('menu.save')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* AI Menu Importer Modal */}
      <AiMenuImporterModal
        open={aiModalOpen}
        onOpenChange={setAiModalOpen}
        onSuccess={load}
      />
    </div>
  )
}
