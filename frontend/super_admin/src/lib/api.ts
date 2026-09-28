import axios, { AxiosError } from 'axios'

const TOKEN_KEY = 'dasturxon_super_token'

export const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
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

export function setToken(t: string) {
  localStorage.setItem(TOKEN_KEY, t)
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export interface Me {
  id: string
  username: string
  full_name: string | null
  role: 'super_admin' | 'restaurant_admin' | 'chef' | 'cashier'
  restaurant_id: string | null
}

export interface KitchenCredentials {
  username: string
  password: string
  role?: string
  kitchen_url?: string
  login_url?: string
}

export interface Restaurant {
  id: string
  name: string
  description: string | null
  tariff?: string
  bot_username: string | null
  phone: string | null
  address: string | null
  logo_url: string | null
  default_language: 'uz' | 'ru'
  status: 'active' | 'inactive' | 'suspended'
  waiter_bot_token: string | null
  waiter_bot_username: string | null
  kitchen_credentials?: KitchenCredentials | null
}

export interface PlatformStats {
  total_restaurants: number
  active_restaurants: number
  inactive_restaurants: number
  total_orders: number
  today_orders: number
  today_revenue: string
  total_admins: number
}

export interface RestaurantStatsApi {
  restaurant_id: string
  total_orders: number
  total_revenue: string
}

// ===== Leads =====

export type LeadSource = 'landing_form' | 'telegram_bot' | 'other'
export type LeadStatus = 'new' | 'contacted' | 'converted' | 'rejected'

export interface Lead {
  id: string
  name: string
  phone: string
  restaurant_name: string | null
  message: string | null
  source: LeadSource
  status: LeadStatus
  telegram_user_id: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

// ===== Platform settings =====

export interface PlatformSetting {
  id: string
  site_name: string
  support_email: string | null
  support_phone: string | null
  support_telegram: string | null
  lead_bot_token: string | null
  lead_notify_chat_ids: number[]
  updated_at: string
}

// ===== Admin user =====

export interface AdminUserItem {
  id: string
  username: string
  full_name: string | null
  role: 'super_admin' | 'restaurant_admin' | 'chef' | 'cashier'
  is_active: boolean
  restaurant_id: string | null
  restaurant_name: string | null
  plain_password?: string | null
  kitchen_url?: string | null
  admin_url?: string | null
  created_at: string
}

// ===== Audit log =====

export interface AuditLogItem {
  id: string
  actor_id: string | null
  actor_username: string | null
  action: string
  resource_type: string
  resource_id: string | null
  details: Record<string, unknown> | null
  summary: string | null
  ip_address: string | null
  created_at: string
}

// ===== Broadcast =====

export interface BroadcastResult {
  queued: number
  restaurants: number
}

// ===== Landing CMS =====

export type SocialPlatform =
  | 'telegram'
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'youtube'
  | 'email'
  | 'phone'
  | 'website'
  | 'custom'

export interface SocialLink {
  platform: SocialPlatform
  label_uz: string
  label_ru: string
  url: string
  is_active: boolean
  order_idx: number
}

export interface Tariff {
  id: string
  name_uz: string
  name_ru: string
  price_uz: string
  price_ru: string
  period_uz: string
  period_ru: string
  badge_uz: string
  badge_ru: string
  features_uz: string[]
  features_ru: string[]
  cta_text_uz: string
  cta_text_ru: string
  cta_url: string
  is_highlighted: boolean
  is_active: boolean
  order_idx: number
}
