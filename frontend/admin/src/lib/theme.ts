import { api } from './api'

export type BackgroundType = 'solid' | 'gradient' | 'mesh' | 'ambient_liquid' | 'ambient_nature' | 'liquid_mesh'

export type LayoutStyle = 'classic' | 'compact' | 'glass' | 'minimal' | 'branded' | 'liquid_glass'
export type HeroStyle = 'full' | 'compact' | 'minimal' | 'split' | 'overlay'
export type CategoryStyle = 'tab' | 'pill' | 'accordion' | 'scroll' | 'dropdown' | 'liquid_glass'
export type CardStyle = 'minimal' | 'expanded' | 'rounded' | 'horizontal' | 'glass' | 'liquid_glass'
export type CartStyle = 'bottom_bar' | 'fab' | 'slide_panel' | 'liquid_glass'
export type FontFamily = 'Inter' | 'Playfair Display' | 'Cinzel' | 'DM Sans' | 'Cormorant Garamond' | 'Montserrat' | 'Lora' | 'Poppins'
export type BorderRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
export type CardShadow = 'none' | 'sm' | 'md' | 'lg' | 'xl'

export interface ThemeTemplate {
  id: number
  name_uz: string
  name_ru: string
  description_uz: string
  description_ru: string
  preview_primary: string
  preview_accent: string
  primary_color: string
  accent_color: string
  gradient_from: string
  gradient_to: string
  gradient_angle: number
  background_type: BackgroundType
  background_color: string | null
  header_style: LayoutStyle
  hero_style: HeroStyle
  category_style: CategoryStyle
  card_style: CardStyle
  cart_style: CartStyle
  font_family: FontFamily
  border_radius: BorderRadius
  card_shadow: CardShadow
}

export interface RestaurantTheme {
  template_id?: number | null
  primary_color?: string | null
  accent_color?: string | null
  gradient_from?: string | null
  gradient_to?: string | null
  gradient_angle?: number | null
  background_type?: BackgroundType | null
  background_color?: string | null
  header_style?: LayoutStyle | null
  hero_style?: HeroStyle | null
  category_style?: CategoryStyle | null
  card_style?: CardStyle | null
  cart_style?: CartStyle | null
  font_family?: FontFamily | null
  border_radius?: BorderRadius | null
  card_shadow?: CardShadow | null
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
  // Telegram WebApp alohida sozlamalari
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

export const DEFAULT_THEME: RestaurantTheme = {
  primary_color: '#e94840',
  accent_color: '#f59e0b',
  gradient_from: '#e94840',
  gradient_to: '#f59e0b',
  gradient_angle: 135,
  background_type: 'mesh',
  header_style: 'classic',
  hero_style: 'full',
  category_style: 'tab',
  card_style: 'expanded',
  cart_style: 'bottom_bar',
  font_family: 'Inter',
  border_radius: 'lg',
  card_shadow: 'md',
  spin_wheel_enabled: true,
  spin_wheel_theme: 'brand',
  webapp_theme_mode: 'match_brand',
  webapp_primary_color: '#0088cc',
  webapp_accent_color: '#10b981',
  webapp_header_style: 'compact',
  webapp_card_style: 'grid',
  webapp_category_style: 'pill',
  webapp_show_search: true,
  webapp_show_specials: true,
  webapp_sets_style: 'cards',
  webapp_wishlist_style: 'chips',
  webapp_haptic_enabled: true,
}

export async function fetchTheme(): Promise<RestaurantTheme> {
  const { data } = await api.get<RestaurantTheme>('/admin/theme')
  return data
}

export async function saveTheme(
  patch: RestaurantTheme
): Promise<RestaurantTheme> {
  const { data } = await api.patch<RestaurantTheme>('/admin/theme', patch)
  return data
}

export async function resetTheme(): Promise<void> {
  await api.delete('/admin/theme')
}

export async function fetchTemplates(): Promise<ThemeTemplate[]> {
  const { data } = await api.get<ThemeTemplate[]>('/admin/templates')
  return data
}
