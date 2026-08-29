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
