import { useCallback, useEffect, useState } from 'react'
import type { CartLine, MenuItem } from './types'

const STORAGE_PREFIX = 'dasturxon_cart_'

function storageKey(rid: string, placeId: string): string {
  return `${STORAGE_PREFIX}${rid}_${placeId}`
}

function loadCart(rid: string, placeId: string): CartLine[] {
  try {
    const raw = localStorage.getItem(storageKey(rid, placeId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveCart(rid: string, placeId: string, items: CartLine[]): void {
  try {
    localStorage.setItem(storageKey(rid, placeId), JSON.stringify(items))
  } catch {
    /* quota — ignore */
  }
}

export function clearCartStorage(rid: string, placeId: string): void {
  try {
    localStorage.removeItem(storageKey(rid, placeId))
  } catch {
    /* ignore */
  }
}

export function cartTotal(items: CartLine[]): number {
  return items.reduce((sum, it) => sum + Number(it.price) * it.qty, 0)
}

export function cartCount(items: CartLine[]): number {
  return items.reduce((sum, it) => sum + it.qty, 0)
}

export function useCart(rid: string, placeId: string) {
  const [items, setItems] = useState<CartLine[]>(() => loadCart(rid, placeId))

  useEffect(() => {
    setItems(loadCart(rid, placeId))
  }, [rid, placeId])

  useEffect(() => {
    saveCart(rid, placeId, items)
  }, [rid, placeId, items])

  const add = useCallback((item: MenuItem) => {
    setItems((prev) => {
      const existing = prev.find((l) => l.menu_item_id === item.id)
      if (existing) {
        return prev.map((l) =>
          l.menu_item_id === item.id ? { ...l, qty: l.qty + 1 } : l
        )
      }
      return [
        ...prev,
        {
          menu_item_id: item.id,
          name_uz: item.name_uz,
          name_ru: item.name_ru,
          price: item.price,
          qty: 1,
          image_url: item.image_url,
        },
      ]
    })
  }, [])

  const inc = useCallback((menuItemId: string) => {
    setItems((prev) =>
      prev.map((l) =>
        l.menu_item_id === menuItemId ? { ...l, qty: Math.min(99, l.qty + 1) } : l
      )
    )
  }, [])

  const dec = useCallback((menuItemId: string) => {
    setItems((prev) =>
      prev
        .map((l) =>
          l.menu_item_id === menuItemId ? { ...l, qty: l.qty - 1 } : l
        )
        .filter((l) => l.qty > 0)
    )
  }, [])

  const remove = useCallback((menuItemId: string) => {
    setItems((prev) => prev.filter((l) => l.menu_item_id !== menuItemId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const qtyOf = useCallback(
    (menuItemId: string): number =>
      items.find((l) => l.menu_item_id === menuItemId)?.qty ?? 0,
    [items]
  )

  return {
    items,
    add,
    inc,
    dec,
    remove,
    clear,
    qtyOf,
    total: cartTotal(items),
    count: cartCount(items),
  }
}
