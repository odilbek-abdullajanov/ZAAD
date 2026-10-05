import axios from 'axios'
import type {
  LeadCreatePayload,
  LeadOut,
  RestaurantCard,
  SocialLink,
  Tariff,
} from './types'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

export interface RegisterRestaurantPayload {
  restaurant_name: string
  owner_name: string
  phone: string
  username: string
  password: string
  bot_token?: string | null
  owner_telegram_id?: number | null
  address?: string
  description?: string
  tariff?: string
}

export interface RegisterRestaurantResult {
  success: boolean
  restaurant_id: string
  restaurant_name: string
  username: string
  tariff?: string
  access_token: string
  bot_username?: string | null
  message: string
}

export interface CheckUsernameResult {
  available: boolean
  username: string
  message: string
}

export async function checkUsername(username: string): Promise<CheckUsernameResult> {
  const { data } = await api.get<CheckUsernameResult>('/landing/check-username', {
    params: { username },
  })
  return data
}

export async function registerRestaurant(
  payload: RegisterRestaurantPayload
): Promise<RegisterRestaurantResult> {
  const { data } = await api.post<RegisterRestaurantResult>(
    '/landing/register-restaurant',
    payload
  )
  return data
}

export async function submitLead(
  payload: LeadCreatePayload
): Promise<LeadOut> {
  const { data } = await api.post<LeadOut>('/landing/leads', payload)
  return data
}

export const submitContactForm = submitLead


export async function fetchPublicRestaurants(): Promise<RestaurantCard[]> {
  const { data } = await api.get<RestaurantCard[]>('/landing/restaurants')
  return data
}

export interface LandingTextEntry {
  uz: string
  ru: string
  en?: string
}

export interface LandingContent {
  texts: Record<string, LandingTextEntry>
  social_links: SocialLink[]
  tariffs: Tariff[]
}

export async function fetchLandingContent(): Promise<LandingContent> {
  const { data } = await api.get<LandingContent>('/landing/content')
  return data
}

export interface ReceiptItem {
  name_uz: string
  qty: number
  price: number
  total?: number
  note?: string
}

export interface VerifiedReceipt {
  valid: boolean
  id: string
  order_number: number
  created_at: string
  paid_at?: string | null
  is_paid: boolean
  status: string
  service_type: string
  payment_method: string
  customer_name?: string | null
  table_number?: number | null
  room_name?: string | null
  note?: string | null
  items: ReceiptItem[]
  total_amount: number
  discount_amount: number
  service_fee_amount: number
  service_fee_percent: number
  restaurant?: {
    id: string
    name: string
    slug: string
    address?: string | null
    phone?: string | null
    logo_url?: string | null
  } | null
}

export async function verifyReceipt(identifier: string): Promise<VerifiedReceipt> {
  const { data } = await api.get<VerifiedReceipt>(`/landing/receipt/${encodeURIComponent(identifier)}`)
  return data
}
