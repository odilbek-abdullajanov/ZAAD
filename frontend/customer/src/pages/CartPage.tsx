import { useNavigate, useParams } from 'react-router-dom'
import { Minus, Plus, ShoppingCart, Trash2, Utensils } from 'lucide-react'

import Header from '../components/Header'
import { useCart } from '../lib/cart'
import { formatPrice, pickName, useLang } from '../lib/i18n'

interface Props {
  placeType: 'table' | 'room' | 'general'
}

export default function CartPage({ placeType }: Props) {
  const params = useParams()
  const navigate = useNavigate()
  const { lang, setLang, t } = useLang()

  const rid = params.rid as string
  const placeId = (placeType === 'table' ? params.tableId : placeType === 'room' ? params.roomId : 'online') as string

  const cart = useCart(rid, placeId)

  const goBack = () => {
    if (placeType === 'table') navigate(`/r/${rid}/t/${placeId}`)
    else if (placeType === 'room') navigate(`/r/${rid}/room/${placeId}`)
    else navigate(`/r/${rid}`)
  }

  const goCheckout = () => {
    if (placeType === 'table') navigate(`/r/${rid}/t/${placeId}/checkout`)
    else if (placeType === 'room') navigate(`/r/${rid}/room/${placeId}/checkout`)
    else navigate(`/r/${rid}/checkout`)
  }

  return (
    <div
      className="min-h-screen pb-32 transition-colors"
      style={{ background: 'var(--page-bg, var(--surface-card, #ffffff))' }}
    >
      <Header
        title={t('cart_title')}
        lang={lang}
        onLangChange={setLang}
        onBack={goBack}
      />

      <main className="mx-auto max-w-2xl px-4 py-4">
        {cart.items.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3" style={{ background: 'var(--surface-muted)' }}>
              <ShoppingCart className="w-7 h-7" style={{ color: 'var(--text-tertiary)' }} />
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>{t('cart_empty')}</p>
            <button
              type="button"
              onClick={goBack}
              className="mt-4 px-5 py-2.5 rounded-full font-bold text-sm shadow-md transition-all active:scale-95"
              style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
            >
              {t('back_to_menu')}
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {cart.items.map((line) => (
                <div
                  key={line.menu_item_id}
                  className="surface-card rounded-2xl p-3 flex gap-3 shadow-sm border"
                  style={{ border: '1px solid var(--border-color)' }}
                >
                  {line.image_url ? (
                    <img
                      src={line.image_url}
                      alt=""
                      className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--surface-muted)' }}>
                      <Utensils className="w-5 h-5" style={{ color: 'var(--text-tertiary)' }} />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                      {pickName(line, lang)}
                    </h3>
                    <p className="font-extrabold text-sm mt-0.5" style={{ color: 'var(--brand-color-text, var(--text-primary))' }}>
                      {formatPrice(Number(line.price) * line.qty)} so'm
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => cart.dec(line.menu_item_id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90"
                        style={{ background: 'var(--surface-muted)', color: 'var(--text-primary)' }}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-bold text-sm min-w-[20px] text-center" style={{ color: 'var(--text-primary)' }}>
                        {line.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => cart.inc(line.menu_item_id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition active:scale-90"
                        style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => cart.remove(line.menu_item_id)}
                        className="ml-auto w-8 h-8 rounded-full text-red-500 flex items-center justify-center transition active:scale-90"
                        style={{ background: 'var(--surface-muted)' }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div
              className="mt-6 flex items-center justify-between surface-card rounded-2xl p-4 shadow-sm"
              style={{ border: '1px solid var(--border-color)' }}
            >
              <span className="font-medium text-sm" style={{ color: 'var(--text-secondary)' }}>{t('cart_subtotal')}</span>
              <span className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>
                {formatPrice(cart.total)} so'm
              </span>
            </div>

            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={cart.clear}
                className="px-4 py-3.5 rounded-xl text-sm font-semibold transition active:scale-95"
                style={{ border: '1px solid var(--border-color)', color: 'var(--text-secondary)', background: 'var(--surface-card)' }}
              >
                {t('cart_clear')}
              </button>
              <button
                type="button"
                onClick={goCheckout}
                className="flex-1 py-3.5 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95"
                style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
              >
                {t('checkout')}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
