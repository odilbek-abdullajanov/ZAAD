/**
 * ZAAD POS & Waiter Terminal — Offline Resilience & Sync Engine
 * 
 * Provides:
 * 1. Persistent IndexedDB caching for Menu, Tables, and Rooms (Instant offline load)
 * 2. Offline Order Queue for orders created while offline
 * 3. Automatic Background Sync when network connectivity is restored
 * 4. Real-time network detection hook (useOfflineSync)
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import type { AxiosInstance } from 'axios'
import type { MenuItem, MenuCategory, POSTableInfo, Room, Table, Order } from './api'

const DB_NAME = 'zaad_pos_offline_v1'
const DB_VERSION = 1

export interface QueuedOfflineOrder {
  id: string
  type: 'create_order' | 'pay_order' | 'confirm_order'
  payload: any
  created_at: string
  client_order_number?: number
  table_label?: string
  total_amount?: number
  status: 'pending_sync' | 'syncing' | 'failed'
  retries: number
  last_error?: string
}

// --------------------------------------------------------------------------
// 1. IndexedDB Helper Functions
// --------------------------------------------------------------------------

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported in this environment'))
      return
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result

      // Store 1: Cache (key-value store for menu, tables, etc.)
      if (!db.objectStoreNames.contains('cache')) {
        db.createObjectStore('cache', { keyPath: 'key' })
      }

      // Store 2: Order Queue
      if (!db.objectStoreNames.contains('order_queue')) {
        const orderStore = db.createObjectStore('order_queue', { keyPath: 'id' })
        orderStore.createIndex('status', 'status', { unique: false })
        orderStore.createIndex('created_at', 'created_at', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

// Cache setters and getters
export async function cacheMenuData(items: MenuItem[], categories: MenuCategory[]): Promise<void> {
  try {
    const db = await openDatabase()
    const tx = db.transaction('cache', 'readwrite')
    const store = tx.objectStore('cache')
    store.put({ key: 'menu_items', data: items, timestamp: Date.now() })
    store.put({ key: 'menu_categories', data: categories, timestamp: Date.now() })
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onerror = reject
    })
  } catch (err) {
    console.warn('[OfflineDB] Failed to cache menu:', err)
  }
}

export async function getCachedMenuData(): Promise<{ items: MenuItem[]; categories: MenuCategory[] } | null> {
  try {
    const db = await openDatabase()
    const tx = db.transaction('cache', 'readonly')
    const store = tx.objectStore('cache')

    const getItems = new Promise<any>((resolve) => {
      const req = store.get('menu_items')
      req.onsuccess = () => resolve(req.result?.data || null)
      req.onerror = () => resolve(null)
    })

    const getCategories = new Promise<any>((resolve) => {
      const req = store.get('menu_categories')
      req.onsuccess = () => resolve(req.result?.data || null)
      req.onerror = () => resolve(null)
    })

    const [items, categories] = await Promise.all([getItems, getCategories])
    if (!items) return null
    return { items: items || [], categories: categories || [] }
  } catch {
    return null
  }
}

export async function cacheTablesData(tables: POSTableInfo[] | Table[], rooms: Room[]): Promise<void> {
  try {
    const db = await openDatabase()
    const tx = db.transaction('cache', 'readwrite')
    const store = tx.objectStore('cache')
    store.put({ key: 'tables', data: tables, timestamp: Date.now() })
    store.put({ key: 'rooms', data: rooms, timestamp: Date.now() })
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onerror = reject
    })
  } catch (err) {
    console.warn('[OfflineDB] Failed to cache tables:', err)
  }
}

export async function getCachedTablesData(): Promise<{ tables: any[]; rooms: Room[] } | null> {
  try {
    const db = await openDatabase()
    const tx = db.transaction('cache', 'readonly')
    const store = tx.objectStore('cache')

    const getTables = new Promise<any>((resolve) => {
      const req = store.get('tables')
      req.onsuccess = () => resolve(req.result?.data || null)
      req.onerror = () => resolve(null)
    })

    const getRooms = new Promise<any>((resolve) => {
      const req = store.get('rooms')
      req.onsuccess = () => resolve(req.result?.data || null)
      req.onerror = () => resolve(null)
    })

    const [tables, rooms] = await Promise.all([getTables, getRooms])
    if (!tables) return null
    return { tables: tables || [], rooms: rooms || [] }
  } catch {
    return null
  }
}

// --------------------------------------------------------------------------
// 2. Queue Operations
// --------------------------------------------------------------------------

export async function enqueueOfflineOrder(
  order: Omit<QueuedOfflineOrder, 'id' | 'created_at' | 'status' | 'retries'>
): Promise<QueuedOfflineOrder> {
  const db = await openDatabase()
  const queuedItem: QueuedOfflineOrder = {
    ...order,
    id: `offline_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    created_at: new Date().toISOString(),
    status: 'pending_sync',
    retries: 0,
  }

  const tx = db.transaction('order_queue', 'readwrite')
  tx.objectStore('order_queue').put(queuedItem)

  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onerror = reject
  })

  return queuedItem
}

export async function getOfflineOrdersQueue(): Promise<QueuedOfflineOrder[]> {
  try {
    const db = await openDatabase()
    const tx = db.transaction('order_queue', 'readonly')
    const store = tx.objectStore('order_queue')

    return new Promise((resolve) => {
      const req = store.getAll()
      req.onsuccess = () => resolve(req.result || [])
      req.onerror = () => resolve([])
    })
  } catch {
    return []
  }
}

export async function removeOfflineOrder(id: string): Promise<void> {
  try {
    const db = await openDatabase()
    const tx = db.transaction('order_queue', 'readwrite')
    tx.objectStore('order_queue').delete(id)
    await new Promise((resolve) => {
      tx.oncomplete = resolve
      tx.onerror = resolve
    })
  } catch (err) {
    console.error('[OfflineDB] Remove error:', err)
  }
}

export async function updateOfflineOrderStatus(
  id: string,
  status: QueuedOfflineOrder['status'],
  error?: string
): Promise<void> {
  try {
    const db = await openDatabase()
    const tx = db.transaction('order_queue', 'readwrite')
    const store = tx.objectStore('order_queue')
    const req = store.get(id)

    req.onsuccess = () => {
      const item: QueuedOfflineOrder = req.result
      if (item) {
        item.status = status
        item.retries += 1
        if (error) item.last_error = error
        store.put(item)
      }
    }

    await new Promise((resolve) => {
      tx.oncomplete = resolve
      tx.onerror = resolve
    })
  } catch {}
}

// --------------------------------------------------------------------------
// 3. Sync Execution Engine
// --------------------------------------------------------------------------

export async function syncOfflineQueue(
  apiInstance: AxiosInstance
): Promise<{ successCount: number; failedCount: number; syncedOrders: Order[] }> {
  const queue = await getOfflineOrdersQueue()
  if (queue.length === 0) {
    return { successCount: 0, failedCount: 0, syncedOrders: [] }
  }

  let successCount = 0
  let failedCount = 0
  const syncedOrders: Order[] = []

  for (const item of queue) {
    try {
      await updateOfflineOrderStatus(item.id, 'syncing')

      if (item.type === 'create_order') {
        const res = await apiInstance.post<Order>('/admin/orders', item.payload)
        syncedOrders.push(res.data)
        await removeOfflineOrder(item.id)
        successCount++
      } else if (item.type === 'pay_order') {
        const { orderId, body } = item.payload
        const res = await apiInstance.post<Order>(`/admin/orders/${orderId}/pay`, body)
        syncedOrders.push(res.data)
        await removeOfflineOrder(item.id)
        successCount++
      } else if (item.type === 'confirm_order') {
        const { orderId } = item.payload
        const res = await apiInstance.patch<Order>(`/admin/orders/${orderId}`, { status: 'confirmed' })
        syncedOrders.push(res.data)
        await removeOfflineOrder(item.id)
        successCount++
      }
    } catch (err: any) {
      console.error(`[OfflineSync] Sync failed for item ${item.id}:`, err)
      const errorMsg = err?.response?.data?.detail || err.message || 'Tarmoq xatosi'
      await updateOfflineOrderStatus(item.id, 'failed', String(errorMsg))
      failedCount++
    }
  }

  return { successCount, failedCount, syncedOrders }
}

// --------------------------------------------------------------------------
// 4. React Hook for Terminals (POS & Waiter)
// --------------------------------------------------------------------------

export function useOfflineSync(apiInstance: AxiosInstance, onSyncedSuccess?: (count: number) => void) {
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const [queuedOrders, setQueuedOrders] = useState<QueuedOfflineOrder[]>([])
  const [isSyncing, setIsSyncing] = useState<boolean>(false)
  const syncLock = useRef(false)

  const refreshQueue = useCallback(async () => {
    const list = await getOfflineOrdersQueue()
    setQueuedOrders(list)
  }, [])

  const executeSync = useCallback(async () => {
    if (syncLock.current || !navigator.onLine) return
    syncLock.current = true
    setIsSyncing(true)

    try {
      const result = await syncOfflineQueue(apiInstance)
      await refreshQueue()
      if (result.successCount > 0 && onSyncedSuccess) {
        onSyncedSuccess(result.successCount)
      }
    } finally {
      setIsSyncing(false)
      syncLock.current = false
    }
  }, [apiInstance, onSyncedSuccess, refreshQueue])

  // Network online/offline event listeners
  useEffect(() => {
    refreshQueue()

    const handleOnline = () => {
      setIsOnline(true)
      // Attempt auto-sync when network returns
      setTimeout(() => {
        executeSync()
      }, 1000)
    }

    const handleOffline = () => {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Optional heartbeat ping to verify real Internet access every 30s
    const pingInterval = setInterval(async () => {
      if (navigator.onLine) {
        try {
          // Rapid light ping to verify backend reachability
          await fetch('/favicon.ico', { method: 'HEAD', cache: 'no-store' })
          if (!isOnline) {
            setIsOnline(true)
            executeSync()
          }
        } catch {
          setIsOnline(false)
        }
      } else {
        setIsOnline(false)
      }
    }, 25000)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearInterval(pingInterval)
    }
  }, [executeSync, isOnline, refreshQueue])

  const queueOrder = useCallback(
    async (order: Omit<QueuedOfflineOrder, 'id' | 'created_at' | 'status' | 'retries'>) => {
      const saved = await enqueueOfflineOrder(order)
      await refreshQueue()
      return saved
    },
    [refreshQueue]
  )

  return {
    isOnline,
    queuedCount: queuedOrders.length,
    queuedOrders,
    isSyncing,
    syncNow: executeSync,
    queueOrder,
    refreshQueue,
  }
}
