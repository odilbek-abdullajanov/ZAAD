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
import { Pencil, Trash2, Plus } from 'lucide-react'
import { formatMoney } from '@/lib/utils'
import { ImageUpload } from '@/components/ImageUpload'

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
}

export function MenuPage() {
  const { t, i18n } = useTranslation()
  const [categories, setCategories] = useState<MenuCategory[]>([])
  const [items, setItems] = useState<MenuItem[]>([])
  const [activeCat, setActiveCat] = useState<string | null>(null)

  const [catForm, setCatForm] = useState<CategoryForm | null>(null)
  const [itemForm, setItemForm] = useState<ItemForm | null>(null)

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
    const body = { ...catForm }
    delete (body as { id?: string }).id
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
    const body: Record<string, unknown> = {
      category_id: itemForm.category_id,
      name_uz: itemForm.name_uz,
      name_ru: itemForm.name_ru,
      description_uz: itemForm.description_uz || null,
      description_ru: itemForm.description_ru || null,
      price: itemForm.price,
      image_url: itemForm.image_url || null,
      is_available: itemForm.is_available,
      is_daily_special: itemForm.is_daily_special,
      prep_minutes: itemForm.prep_minutes ? parseInt(itemForm.prep_minutes, 10) : null,
      sort_order: itemForm.sort_order,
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
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold">{t('menu.title')}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg">{t('menu.categories')}</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setCatForm({ ...emptyCategory })}>
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-1">
            {categories.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center justify-between rounded-md px-3 py-2 text-sm cursor-pointer ${
                  activeCat === c.id ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                }`}
                onClick={() => setActiveCat(c.id)}
              >
                <div className="flex items-center gap-2">
                  <span>{lang === 'ru' ? c.name_ru : c.name_uz}</span>
                  {!c.is_active && <Badge variant="outline">off</Badge>}
                </div>
                <div className="opacity-0 group-hover:opacity-100 flex gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setCatForm({ ...c })
                    }}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      void deleteCategory(c)
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg">{t('menu.items')}</CardTitle>
            <Button
              size="sm"
              disabled={!activeCat}
              onClick={() => setItemForm({ ...emptyItem, category_id: activeCat || '' })}
            >
              <Plus className="h-4 w-4 mr-1" />
              {t('menu.add_item')}
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {visibleItems.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">—</div>
            ) : (
              visibleItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between border rounded-md p-3">
                  <div className="space-y-0.5">
                    <div className="font-medium flex items-center gap-2">
                      {lang === 'ru' ? it.name_ru : it.name_uz}
                      {!it.is_available && <Badge variant="outline">off</Badge>}
                      {it.is_daily_special && <Badge>★</Badge>}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {formatMoney(it.price)} so'm
                      {it.prep_minutes && ` · ${it.prep_minutes} daq`}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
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
                        })
                      }
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => void deleteItem(it)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!catForm} onOpenChange={(o) => !o && setCatForm(null)}>
        <DialogContent>
          {catForm && (
            <form onSubmit={saveCategory} className="space-y-3">
              <DialogHeader>
                <DialogTitle>{catForm.id ? t('menu.edit') : t('menu.add_category')}</DialogTitle>
              </DialogHeader>
              <div className="space-y-1.5">
                <Label>{t('menu.name_uz')}</Label>
                <Input value={catForm.name_uz} onChange={(e) => setCatForm({ ...catForm, name_uz: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label>{t('menu.name_ru')}</Label>
                <Input value={catForm.name_ru} onChange={(e) => setCatForm({ ...catForm, name_ru: e.target.value })} required />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={catForm.is_active}
                  onChange={(e) => setCatForm({ ...catForm, is_active: e.target.checked })}
                />
                <Label>{t('menu.is_available')}</Label>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">{t('common.cancel')}</Button>
                </DialogClose>
                <Button type="submit">{t('menu.save')}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!itemForm} onOpenChange={(o) => !o && setItemForm(null)}>
        <DialogContent className="max-w-2xl">
          {itemForm && (
            <form onSubmit={saveItem} className="space-y-3">
              <DialogHeader>
                <DialogTitle>{itemForm.id ? t('menu.edit') : t('menu.add_item')}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t('menu.category')}</Label>
                  <Select value={itemForm.category_id} onValueChange={(v) => setItemForm({ ...itemForm, category_id: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{lang === 'ru' ? c.name_ru : c.name_uz}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t('menu.price')}</Label>
                  <Input type="number" step="0.01" min="0" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('menu.name_uz')}</Label>
                  <Input value={itemForm.name_uz} onChange={(e) => setItemForm({ ...itemForm, name_uz: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('menu.name_ru')}</Label>
                  <Input value={itemForm.name_ru} onChange={(e) => setItemForm({ ...itemForm, name_ru: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('menu.description_uz')}</Label>
                  <Textarea value={itemForm.description_uz} onChange={(e) => setItemForm({ ...itemForm, description_uz: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('menu.description_ru')}</Label>
                  <Textarea value={itemForm.description_ru} onChange={(e) => setItemForm({ ...itemForm, description_ru: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('menu.prep_minutes')}</Label>
                  <Input type="number" min="1" max="240" value={itemForm.prep_minutes} onChange={(e) => setItemForm({ ...itemForm, prep_minutes: e.target.value })} />
                </div>
                <ImageUpload
                  value={itemForm.image_url || null}
                  onChange={(url) => setItemForm({ ...itemForm, image_url: url || '' })}
                  label={t('menu.image_url')}
                  aspect="square"
                />

                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={itemForm.is_available} onChange={(e) => setItemForm({ ...itemForm, is_available: e.target.checked })} />
                  <Label>{t('menu.is_available')}</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={itemForm.is_daily_special} onChange={(e) => setItemForm({ ...itemForm, is_daily_special: e.target.checked })} />
                  <Label>{t('menu.is_daily_special')}</Label>
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">{t('common.cancel')}</Button>
                </DialogClose>
                <Button type="submit">{t('menu.save')}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
