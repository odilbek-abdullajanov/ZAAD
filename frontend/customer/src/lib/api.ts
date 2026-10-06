import axios from 'axios'
import type {
  GalleryImage,
  MenuResponse,
  OrderItemPayload,
  OrderResponse,
  PlaceContext,
  RatingSummary,
  RestaurantInfo,
  ReviewCreatePayload,
  ReviewPublic,
} from './types'

export const api = axios.create({
  baseURL: '/api/customer',
  timeout: 15_000,
})

export async function fetchRestaurantInfo(rid: string): Promise<RestaurantInfo> {
  const { data } = await api.get<RestaurantInfo>(`/r/${rid}/info`)
  return data
}

export async function fetchMenu(rid: string): Promise<MenuResponse> {
  const { data } = await api.get<MenuResponse>(`/r/${rid}/menu`)
  return data
}

export async function fetchGallery(rid: string): Promise<GalleryImage[]> {
  const { data } = await api.get<GalleryImage[]>(`/r/${rid}/gallery`)
  return data
}

export async function fetchTableContext(
  rid: string,
  tableId: string
): Promise<PlaceContext> {
  const { data } = await api.get<PlaceContext>(`/r/${rid}/t/${tableId}/context`)
  return data
}

export async function fetchRoomContext(
  rid: string,
  roomId: string
): Promise<PlaceContext> {
  const { data } = await api.get<PlaceContext>(
    `/r/${rid}/room/${roomId}/context`
  )
  return data
}

export interface CreateOrderBody {
  table_id?: string
  room_id?: string
  items: OrderItemPayload[]
  customer_name: string
  customer_phone: string
  payment_method?: string
  note?: string
  promo_code?: string
  redeem_points?: number
  latitude?: number | null
  longitude?: number | null
}

export async function createOrder(
  rid: string,
  body: CreateOrderBody
): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>(`/r/${rid}/orders`, body)
  return data
}

export interface PromoValidateResponse {
  valid: boolean
  discount_amount: string
  code: string | null
  reason: string | null
}

export async function validatePromo(
  rid: string,
  code: string,
  subtotal: number
): Promise<PromoValidateResponse> {
  const { data } = await api.post<PromoValidateResponse>(
    `/r/${rid}/promo/validate`,
    { code, subtotal: subtotal.toFixed(2) }
  )
  return data
}

export interface LoyaltyBalanceResponse {
  bot_user_id: string | null
  points: number
  point_value_som: string
}

export async function fetchLoyaltyBalance(
  rid: string,
  phone: string
): Promise<LoyaltyBalanceResponse> {
  const { data } = await api.get<LoyaltyBalanceResponse>(
    `/r/${rid}/loyalty/balance`,
    { params: { phone } }
  )
  return data
}

export async function fetchOrder(
  rid: string,
  orderId: string
): Promise<OrderResponse> {
  const { data } = await api.get<OrderResponse>(`/r/${rid}/orders/${orderId}`)
  return data
}

export async function bringOrder(
  rid: string,
  orderId: string
): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>(`/r/${rid}/orders/${orderId}/bring`)
  return data
}

export async function callWaiter(
  rid: string,
  body: { table_id?: string; room_id?: string; note?: string }
): Promise<void> {
  await api.post(`/r/${rid}/call-waiter`, body)
}

export async function requestBill(
  rid: string,
  body: { table_id?: string; room_id?: string }
): Promise<void> {
  await api.post(`/r/${rid}/request-bill`, body)
}

export async function fetchRestaurantRating(rid: string): Promise<RatingSummary> {
  const { data } = await api.get<RatingSummary>(`/r/${rid}/rating`)
  return data
}

export async function fetchReviews(
  rid: string,
  menuItemId?: string
): Promise<ReviewPublic[]> {
  const params = menuItemId ? { menu_item_id: menuItemId } : undefined
  const { data } = await api.get<ReviewPublic[]>(`/r/${rid}/reviews`, { params })
  return data
}

export async function createReview(
  rid: string,
  body: ReviewCreatePayload
): Promise<ReviewPublic> {
  const { data } = await api.post<ReviewPublic>(`/r/${rid}/reviews`, body)
  return data
}

// ===== Telegram WebApp Booking & Reservations =====

export interface BookingRoom {
  id: string
  name: string
  capacity: number
  price_per_hour: string
  description?: string | null
}

export interface BookingTable {
  id: string
  number: number
  capacity: number
  status: string
}

export interface BookingCardInfo {
  has_card: boolean
  card_number_masked?: string | null
  card_holder_masked?: string | null
}

export interface BookingOptionsResponse {
  restaurant_id: string
  restaurant_name: string
  phone?: string | null
  address?: string | null
  working_hours_open: string
  working_hours_close: string
  card_info: BookingCardInfo
  rooms: BookingRoom[]
  tables: BookingTable[]
}

export interface CreateReservationPayload {
  customer_name: string
  customer_phone: string
  customer_telegram_id?: number | null
  people_count: number
  reserved_for: string
  duration_minutes?: number
  table_id?: string | null
  room_id?: string | null
  note?: string | null
  language?: 'uz' | 'ru'
  pre_order_items?: Array<{
    menu_item_id: string
    name_uz: string
    name_ru?: string
    price: string
    qty: number
  }> | null
  pre_order_total?: number
  preparation_timing?: 'ready_on_arrival' | 'cook_on_arrival'
  wishlist?: string[] | null
  reminder_minutes_before?: number
}

export interface ReservationResponse {
  id: string
  restaurant_id: string
  table_id?: string | null
  table_number?: number | null
  room_id?: string | null
  room_name?: string | null
  customer_name: string
  customer_phone: string
  people_count: number
  reserved_for: string
  duration_minutes: number
  note?: string | null
  pre_order_items?: Array<{
    menu_item_id: string
    name_uz: string
    name_ru?: string
    price: string
    qty: number
  }> | null
  pre_order_total?: string
  preparation_timing?: 'ready_on_arrival' | 'cook_on_arrival'
  wishlist?: string[] | null
  reminder_minutes_before?: number
  receipt_url?: string | null
  receipt_submitted_at?: string | null
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  created_at: string
}

export async function fetchBookingOptions(rid: string): Promise<BookingOptionsResponse> {
  const { data } = await api.get<BookingOptionsResponse>(`/r/${rid}/booking-options`)
  return data
}

export async function createReservation(
  rid: string,
  body: CreateReservationPayload
): Promise<ReservationResponse> {
  const { data } = await api.post<ReservationResponse>(`/r/${rid}/reservations`, body)
  return data
}

export async function fetchMyBookings(
  rid: string,
  params: { phone?: string; telegram_id?: number }
): Promise<ReservationResponse[]> {
  const { data } = await api.get<ReservationResponse[]>(`/r/${rid}/my-bookings`, { params })
  return data
}

export async function submitReceipt(
  rid: string,
  reservationId: string,
  receipt_url: string
): Promise<ReservationResponse> {
  const { data } = await api.post<ReservationResponse>(
    `/r/${rid}/reservations/${reservationId}/receipt`,
    { receipt_url }
  )
  return data
}

