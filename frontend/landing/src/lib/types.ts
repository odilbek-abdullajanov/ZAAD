export type Lang = 'uz' | 'ru' | 'en'

export interface RestaurantCard {
  id: string
  name: string
  description: string | null
  logo_url: string | null
  address: string | null
  phone: string | null
  rating_avg: number
  rating_count: number
  first_url: string
}

export interface LeadCreatePayload {
  name: string
  phone: string
  restaurant_name?: string
  message?: string
}

export interface LeadOut {
  id: string
  name: string
  phone: string
  created_at: string
}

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
  label_en?: string
  url: string
  is_active: boolean
  order_idx: number
}

export interface Tariff {
  id: string
  name_uz: string
  name_ru: string
  name_en?: string
  price_uz: string
  price_ru: string
  price_en?: string
  period_uz: string
  period_ru: string
  period_en?: string
  badge_uz: string
  badge_ru: string
  badge_en?: string
  features_uz: string[]
  features_ru: string[]
  features_en?: string[]
  cta_text_uz: string
  cta_text_ru: string
  cta_text_en?: string
  cta_url: string
  is_highlighted: boolean
  is_active: boolean
  order_idx: number
}
