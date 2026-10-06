import axios, { AxiosError } from 'axios'

const TOKEN_KEY = 'dasturxon_admin_token'

export const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      if (!window.location.pathname.endsWith('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

// ===== Types =====

export interface AdminMe {
  id: string
  username: string
  full_name: string | null
  role: 'super_admin' | 'restaurant_admin' | 'chef' | 'cashier'
  restaurant_id: string | null
}

export interface DashboardStats {
  today_orders: number
  today_revenue: string
  pending_orders: number
  cooking_orders: number
  ready_orders: number
  completed_orders_today: number
  total_menu_items: number
  available_tables: number
  occupied_tables: number
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'cooking'
  | 'ready'
  | 'completed'
  | 'cancelled'
  | 'scheduled'

export type ServiceType = 'waiter' | 'self_pickup' | 'reservation' | 'delivery'

export interface OrderItem {
  menu_item_id: string
  name_uz: string
  name_ru: string
  price: string
  qty: number
  note?: string | null
  mxik_code?: string | null
  package_code?: string | null
  vat_percent?: number | string | null
}

export interface FiscalReceiptItem {
  line_no: number
  name: string
  name_ru?: string
  qty: number
  price: number
  total: number
  mxik_code: string
  package_code: string
  vat_percent: number
  vat_amount: number
}

export interface FiscalReceiptData {
  is_fiscal: boolean
  fiscal_id: string
  fiscal_sign: string
  terminal_id: string
  receipt_seq: number
  company_name: string
  tin: string
  company_address?: string
  vat_percent: number
  vat_amount: number
  total_amount: number
  discount_amount?: number
  service_fee_amount?: number
  service_fee_percent?: number
  payment_method?: string
  created_at: string
  qr_url: string
  cashier_name: string
  provider: string
  status: string
  items?: FiscalReceiptItem[]
  message?: string
  soliq_cashback_note?: string
}

export interface Order {
  id: string
  order_number: number
  restaurant_id: string
  table_id: string | null
  table_number: number | null
  room_id: string | null
  room_name: string | null
  customer_telegram_id: number | null
  customer_name: string | null
  customer_phone: string | null
  service_type: ServiceType
  status: OrderStatus
  payment_method: string | null
  is_paid?: boolean
  paid_at?: string | null
  items: OrderItem[]
  total_amount: string
  discount_amount?: string
  service_fee_amount?: string
  service_fee_percent?: string
  promo_code?: string | null
  cashier_shift_id?: string | null
  prep_minutes: number | null
  note: string | null
  confirmed_at: string | null
  ready_at: string | null
  completed_at: string | null
  cancelled_at: string | null
  created_at: string
  updated_at: string
  payment_metadata?: {
    cashier_id?: string
    cashier_name?: string
    cash_received?: string
    change_returned?: string
    split_details?: any
    cashier_note?: string
    fiscal_data?: FiscalReceiptData
    [key: string]: any
  } | null
  delivery_metadata?: {
    provider?: string
    external_id?: string
    delivery_address?: string
    courier_name?: string
    courier_phone?: string
    comment?: string
    delivery_status?: string
    estimated_minutes?: number
    [key: string]: any
  } | null
}

export interface MenuCategory {
  id: string
  name_uz: string
  name_ru: string
  sort_order: number
  is_active: boolean
}

export interface MenuItem {
  id: string
  category_id: string
  name_uz: string
  name_ru: string
  description_uz: string | null
  description_ru: string | null
  price: string
  image_url: string | null
  is_available: boolean
  is_daily_special: boolean
  sort_order: number
  prep_minutes: number | null
  rating_avg: string
  rating_count: number
  mxik_code?: string | null
  package_code?: string | null
  vat_percent?: string | number | null
}

export interface Table {
  id: string
  number: number
  capacity: number
  status: 'available' | 'occupied' | 'reserved' | 'pending_order' | 'dirty'
  waiter_id?: string | null
}

export interface Restaurant {
  id: string
  name: string
  description: string | null
  bot_token?: string | null
  bot_username: string | null
  phone: string | null
  address: string | null
  logo_url: string | null
  default_language: 'uz' | 'ru'
  status: 'active' | 'inactive' | 'suspended'
  working_hours_open?: string | null
  working_hours_close?: string | null
  reservation_advance_min_hours?: number | null
  waiter_bot_token?: string | null
  waiter_bot_username?: string | null
  owner_telegram_id?: number | null
  card_number?: string | null
  card_holder?: string | null
  payment_settings?: Record<string, any> | null
  theme_json?: Record<string, any> | null
}


export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export interface Reservation {
  id: string
  restaurant_id: string
  table_id: string | null
  table_number: number | null
  room_id: string | null
  room_name: string | null
  bot_user_id: string | null
  customer_telegram_id: number
  customer_name: string
  customer_phone: string
  people_count: number
  reserved_for: string
  duration_minutes: number
  note: string | null
  pre_order_items?: Array<{ name_uz?: string; name_ru?: string; qty: number; price?: string }> | null
  pre_order_total?: string
  preparation_timing?: 'ready_on_arrival' | 'cook_on_arrival' | string | null
  reminder_minutes_before?: number
  wishlist?: string[] | null
  status: ReservationStatus
  confirmed_at: string | null
  cancelled_at: string | null
  completed_at: string | null
  rejection_reason: string | null
  language: 'uz' | 'ru'
  created_at: string
  updated_at: string
}

export interface ReservationApprove {
  table_id?: string | null
  room_id?: string | null
  custom_pin?: string | null
}

export interface ReservationApproveResponse {
  reservation: Reservation
  pin: string
  table_session_id: string
}

export interface ReservationReject {
  reason: string
}

export type NotificationType =
  | 'call_waiter'
  | 'request_bill'
  | 'reservation_request'
  | 'new_order'
  | 'order_status_change'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  body: string | null
  related_table_id: string | null
  related_order_id: string | null
  related_reservation_id: string | null
  is_read: boolean
  read_at: string | null
  created_at: string
}

export interface NotificationCounts {
  unread: number
  total: number
}

export interface TableSession {
  id: string
  restaurant_id: string
  table_id: string | null
  table_number: number | null
  room_id: string | null
  reservation_id: string | null
  started_at: string
  expires_at: string
  ended_at: string | null
  members: Array<Record<string, unknown>>
  is_active: boolean
  created_at: string
}

export interface Room {
  id: string
  restaurant_id: string
  name: string
  description: string | null
  capacity: number
  image_url: string | null
  is_active: boolean
  status: 'available' | 'occupied' | 'reserved' | 'pending_order' | 'dirty'
  waiter_id?: string | null
}

// ===== Expenses & Analytics =====

export type ExpenseCategory =
  | 'ingredients'
  | 'salary'
  | 'rent'
  | 'utilities'
  | 'equipment'
  | 'marketing'
  | 'other'

export interface Expense {
  id: string
  category: ExpenseCategory
  title: string
  description: string | null
  amount: string
  expense_date: string
  created_at: string
}

export interface DailyStat {
  day: string
  revenue: string
  orders_count: number
}

export interface TopMenuItem {
  menu_item_id: string
  name_uz: string
  name_ru: string
  qty_sold: number
  revenue: string
}

export interface HourlyStat {
  hour: number
  orders_count: number
}

export interface WeekdayStat {
  weekday: number
  orders_count: number
}

export interface ExpenseByCategory {
  category: ExpenseCategory
  total: string
}

export interface AnalyticsReport {
  period_from: string
  period_to: string
  revenue_total: string
  orders_total: number
  avg_order_value: string
  expenses_total: string
  profit: string
  profit_margin_pct: number
  daily: DailyStat[]
  top_items: TopMenuItem[]
  hourly: HourlyStat[]
  weekday: WeekdayStat[]
  expenses_by_category: ExpenseByCategory[]
}

// ===== POS & Cashier =====

export interface CashierShift {
  id: string
  restaurant_id: string
  cashier_id?: string | null
  cashier_name: string
  opened_at: string
  closed_at?: string | null
  opening_cash: string
  closing_cash_actual?: string | null
  closing_cash_expected?: string | null
  total_orders_count: number
  total_cash_sales: string
  total_card_sales: string
  total_other_sales: string
  total_discount_amount: string
  status: 'open' | 'closed'
  note?: string | null
  current_cash_in_drawer: string
  discrepancy?: string | null
}

export interface POSSettings {
  service_fee_percent: number
  tax_percent: number
  receipt_header?: string | null
  receipt_footer?: string | null
  receipt_printer_width: number
  auto_print_receipt: boolean
  auto_print_kitchen: boolean
}

export interface POSTableInfo {
  table_id: string
  number: number
  capacity: number
  status: 'available' | 'occupied' | 'reserved' | 'pending_order' | 'dirty'
  room_id?: string | null
  room_name?: string | null
  active_order_id?: string | null
  active_order_number?: number | null
  active_order_total: string
  active_order_items_count: number
  active_order_created_at?: string | null
  active_order_status?: string | null
  waiter_name?: string | null
}

// ===== Inventory (Omborxona) =====

export interface InventoryItem {
  id: string
  restaurant_id: string
  name: string
  category: string
  unit: string
  current_stock: string
  min_stock_alert: string
  unit_cost: string
  sku?: string | null
  supplier_name?: string | null
  notes?: string | null
  is_low_stock: boolean
  total_value: string
  created_at: string
  updated_at: string
}

export interface InventoryStats {
  total_items: number
  low_stock_items: number
  total_inventory_value: string
  monthly_in_amount: string
  monthly_waste_amount: string
}

export interface InventoryTransaction {
  id: string
  item_id: string
  item_name: string
  unit: string
  type: 'in' | 'out' | 'waste' | 'order_deduct' | 'adjustment'
  quantity: string
  unit_price: string
  total_price: string
  reason?: string | null
  supplier_name?: string | null
  performed_by?: string | null
  notes?: string | null
  created_at: string
}

export interface MenuItemIngredient {
  id: string
  menu_item_id: string
  inventory_item_id: string
  item_name: string
  unit: string
  unit_cost: string
  quantity_per_portion: string
  cost_per_portion: string
}

export interface RecipeItem {
  menu_item_id: string
  menu_item_name_uz: string
  menu_item_name_ru: string
  menu_item_price: string
  category_name: string
  ingredients: MenuItemIngredient[]
  total_cost: string
  gross_margin: string
  gross_margin_pct: number
}

export interface InventorySupplier {
  id: string
  restaurant_id: string
  name: string
  phone?: string | null
  company?: string | null
  products_supplied?: string | null
  notes?: string | null
  created_at: string
  updated_at: string
}

export const inventoryApi = {
  getStats: () => api.get<InventoryStats>('/admin/inventory/stats').then((r) => r.data),
  getItems: (params?: { category?: string; search?: string; low_stock_only?: boolean }) =>
    api.get<InventoryItem[]>('/admin/inventory/items', { params }).then((r) => r.data),
  createItem: (data: Partial<InventoryItem>) =>
    api.post<InventoryItem>('/admin/inventory/items', data).then((r) => r.data),
  updateItem: (id: string, data: Partial<InventoryItem>) =>
    api.put<InventoryItem>(`/admin/inventory/items/${id}`, data).then((r) => r.data),
  deleteItem: (id: string) => api.delete(`/admin/inventory/items/${id}`).then((r) => r.data),

  getTransactions: (params?: { item_id?: string; trans_type?: string; limit?: number }) =>
    api.get<InventoryTransaction[]>('/admin/inventory/transactions', { params }).then((r) => r.data),
  createTransaction: (data: {
    item_id: string
    type: 'in' | 'out' | 'waste' | 'adjustment'
    quantity: number | string
    unit_price?: number | string
    reason?: string
    supplier_name?: string
    notes?: string
    add_to_expenses?: boolean
  }) => api.post<InventoryTransaction>('/admin/inventory/transactions', data).then((r) => r.data),

  getRecipes: () => api.get<RecipeItem[]>('/admin/inventory/recipes').then((r) => r.data),
  addRecipeIngredient: (data: {
    menu_item_id: string
    inventory_item_id: string
    quantity_per_portion: number | string
  }) => api.post<MenuItemIngredient>('/admin/inventory/recipes', data).then((r) => r.data),
  deleteRecipeIngredient: (id: string) =>
    api.delete(`/admin/inventory/recipes/${id}`).then((r) => r.data),

  getSuppliers: () =>
    api.get<InventorySupplier[]>('/admin/inventory/suppliers').then((r) => r.data),
  createSupplier: (data: Partial<InventorySupplier>) =>
    api.post<InventorySupplier>('/admin/inventory/suppliers', data).then((r) => r.data),
  updateSupplier: (id: string, data: Partial<InventorySupplier>) =>
    api.put<InventorySupplier>(`/admin/inventory/suppliers/${id}`, data).then((r) => r.data),
  deleteSupplier: (id: string) =>
    api.delete(`/admin/inventory/suppliers/${id}`).then((r) => r.data),
}

// ===== Onboarding & White-Glove Setup =====

export interface OnboardingStatus {
  has_menu: boolean
  menu_items_count: number
  categories_count: number
  has_tables: boolean
  tables_count: number
  rooms_count: number
  has_bot: boolean
  bot_username?: string | null
  has_fiscal: boolean
  fiscal_tin?: string | null
  percent_complete: number
  ready_to_launch: boolean
}

export interface SeedTemplateRequest {
  template_type: string
  seed_tables?: boolean
  seed_rooms?: boolean
  override_existing?: boolean
}

export interface QRSheetItem {
  type: 'table' | 'room'
  id: string
  label: string
  sub_label: string
  qr_url: string
  capacity: number
}

export const onboardingApi = {
  getStatus: () => api.get<OnboardingStatus>('/admin/onboarding/status').then((r) => r.data),
  seedTemplate: (data: SeedTemplateRequest) =>
    api.post<{ status: string; message: string }>('/admin/onboarding/seed-template', data).then((r) => r.data),
  getQRSheets: () => api.get<QRSheetItem[]>('/admin/onboarding/qr-sheets').then((r) => r.data),
}

// ===== Delivery & Integrations (Step 4) =====

export type DeliverySettings = {
  uzum_tezkor?: {
    enabled?: boolean
    store_id?: string
    webhook_secret?: string
  }
  yandex_eats?: {
    enabled?: boolean
    client_id?: string
  }
  own_delivery?: {
    enabled?: boolean
    min_order_amount?: number
    delivery_fee?: number
  }
  external_pos?: {
    enabled?: boolean
    type?: 'iiko' | 'rkeeper' | 'other'
    webhook_url?: string
    api_key?: string
  }
  [key: string]: any
}

export interface IntegrationsSettings {
  operating_mode: 'full_ecosystem' | 'standalone_qr'
  delivery_settings: DeliverySettings
  webhook_base_url: string
}

export const integrationsApi = {
  getSettings: () => api.get<IntegrationsSettings>('/integrations/admin/settings').then((r) => r.data),
  updateSettings: (data: Partial<IntegrationsSettings>) =>
    api.put<IntegrationsSettings>('/integrations/admin/settings', data).then((r) => r.data),
  assignCourier: (
    orderId: string,
    data: { courier_name: string; courier_phone: string; estimated_minutes?: number; delivery_status?: string }
  ) => api.post(`/integrations/admin/orders/${orderId}/courier`, data).then((r) => r.data),
  testExternalPos: (data: { webhook_url: string; api_key?: string }) =>
    api.post<{ success: boolean; status_code: number; message: string }>('/integrations/admin/test-external-pos', data).then((r) => r.data),
}



