export type Lang = 'uz' | 'ru'

export interface RestaurantTheme {
  template_id?: number | null
  primary_color?: string | null
  accent_color?: string | null
  gradient_from?: string | null
  gradient_to?: string | null
  gradient_angle?: number | null
  background_type?:
    | 'solid'
    | 'gradient'
    | 'mesh'
    | 'ambient_liquid'
    | 'ambient_nature'
    | 'liquid_mesh'
    | null
  background_color?: string | null
  header_style?: string | null
  hero_style?: string | null
  category_style?: string | null
  card_style?: string | null
  cart_style?: string | null
  font_family?: string | null
  border_radius?: string | null
  card_shadow?: string | null
  hero_title_uz?: string | null
  hero_title_ru?: string | null
  hero_subtitle_uz?: string | null
  hero_subtitle_ru?: string | null
  hero_image_url?: string | null
  about_text_uz?: string | null
  about_text_ru?: string | null
  spin_wheel_enabled?: boolean | null
  spin_wheel_theme?: 'luxury' | 'light' | 'brand' | null
  waiter_bring_out_enabled?: boolean | null
  waiter_bring_out_text_uz?: string | null
  waiter_bring_out_text_ru?: string | null
  waiter_bring_out_fee?: number | null
  // Telegram WebApp specific
  webapp_theme_mode?: 'match_brand' | 'telegram_native' | 'dark_luxury' | 'light_clean' | 'liquid_glass' | null
  webapp_primary_color?: string | null
  webapp_accent_color?: string | null
  webapp_bg_color?: string | null
  webapp_header_style?: 'compact' | 'banner' | 'minimal' | null
  webapp_card_style?: 'grid' | 'expanded' | 'horizontal' | null
  webapp_category_style?: 'pill' | 'scroll' | 'chip' | null
  webapp_show_search?: boolean | null
  webapp_show_specials?: boolean | null
  webapp_sets_style?: 'cards' | 'grid' | 'compact' | null
  webapp_wishlist_style?: 'chips' | 'checkbox' | null
  webapp_card_display?: 'card_chip' | 'text' | null
  webapp_haptic_enabled?: boolean | null
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'cooking'
  | 'ready'
  | 'completed'
  | 'cancelled'
  | 'scheduled'

export type PlaceStatus =
  | 'available'
  | 'occupied'
  | 'reserved'
  | 'pending_order'
  | 'dirty'

export interface RestaurantInfo {
  id: string
  name: string
  description: string | null
  phone: string | null
  address: string | null
  logo_url: string | null
  default_language: Lang
  working_hours_open: string
  working_hours_close: string
  payment_settings?: Record<string, any> | null
  latitude?: number | null
  longitude?: number | null
  geofence_radius_meters?: number | null
  geo_restriction_enabled?: boolean
}

export interface GalleryImage {
  id: string
  url: string
  caption: string | null
  sort_order: number
  image_type: string
  created_at: string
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
  is_daily_special: boolean
  prep_minutes: number | null
  rating_avg: string
  rating_count: number
}

export interface RatingSummary {
  avg: number
  count: number
}

export interface ReviewPublic {
  id: string
  menu_item_id: string | null
  customer_name: string | null
  rating: number
  comment: string | null
  created_at: string
}

export interface ReviewCreatePayload {
  order_id: string
  menu_item_id?: string | null
  rating: number
  comment?: string
  customer_name?: string
}

export interface MenuCategory {
  id: string
  name_uz: string
  name_ru: string
  sort_order: number
  items: MenuItem[]
}

export interface MenuResponse {
  categories: MenuCategory[]
}

export interface PlaceContext {
  place_type: 'table' | 'room' | 'general'
  place_id: string
  place_label: string
  status: PlaceStatus
  has_active_session: boolean
  session_id: string | null
  reservation_id: string | null
  reserved_customer_name: string | null
  reserved_customer_phone: string | null
}

export interface OrderItemPayload {
  menu_item_id: string
  qty: number
}

export interface OrderItemResponse {
  menu_item_id: string
  name_uz: string
  name_ru: string
  price: string
  qty: number
}

export interface OrderResponse {
  id: string
  order_number: number
  status: OrderStatus
  payment_method?: string | null
  is_paid?: boolean
  paid_at?: string | null
  payment_url?: string | null
  items: OrderItemResponse[]
  total_amount: string
  prep_minutes: number | null
  note: string | null
  customer_name: string | null
  customer_phone: string | null
  table_id: string | null
  room_id: string | null
  confirmed_at: string | null
  ready_at: string | null
  completed_at: string | null
  cancelled_at: string | null
  created_at: string
}

export interface CartLine {
  menu_item_id: string
  name_uz: string
  name_ru: string
  price: string
  qty: number
  image_url: string | null
}
