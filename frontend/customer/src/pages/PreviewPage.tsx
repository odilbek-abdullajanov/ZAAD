import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'

import RestaurantHero from '../components/RestaurantHero'
import MenuItemCard from '../components/MenuItemCard'
import Spinner from '../components/Spinner'
import { fetchGallery, fetchMenu, fetchRestaurantInfo } from '../lib/api'
import { pickName, useLang } from '../lib/i18n'
import { useRestaurantTheme } from '../lib/theme'

export default function PreviewPage() {
  const params = useParams()
  const { lang, t } = useLang()
  const rid = params.rid as string

  const { theme, layout } = useRestaurantTheme(rid)

  const infoQuery = useQuery({
    queryKey: ['info', rid],
    queryFn: () => fetchRestaurantInfo(rid),
    enabled: !!rid,
  })
  const menuQuery = useQuery({
    queryKey: ['menu', rid],
    queryFn: () => fetchMenu(rid),
    enabled: !!rid,
  })
  const galleryQuery = useQuery({
    queryKey: ['gallery', rid],
    queryFn: () => fetchGallery(rid),
    enabled: !!rid,
  })

  if (!infoQuery.data || !menuQuery.data) {
    return <Spinner label={t('loading')} />
  }

  const info = infoQuery.data
  const menu = menuQuery.data

  return (
    <div className="min-h-screen pb-12" style={{ background: 'var(--page-bg, #fafafa)' }}>
      <div className="bg-amber-100/80 text-amber-900 text-xs text-center py-1 font-semibold">
        <Sparkles className="w-3 h-3 inline mr-1" />
        Preview rejimi — o'zgartirishlar saqlanmaguncha vaqtinchalik
      </div>

      <RestaurantHero
        info={info}
        gallery={galleryQuery.data ?? []}
        lang={lang}
        placeLabel="Preview"
        theme={theme}
        layout={layout}
      />

      <main className="mx-auto max-w-2xl px-4 py-4">
        {menu.categories.map((cat) => (
          <section key={cat.id} className="mb-6">
            <h2 className="text-lg font-bold mb-3 px-1">{pickName(cat, lang)}</h2>
            <div className={`grid ${layout.cardStyle === 'horizontal' ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
              {cat.items.slice(0, 4).map((item, i) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  lang={lang}
                  qty={0}
                  onAdd={() => {}}
                  onInc={() => {}}
                  onDec={() => {}}
                  layout={layout}
                  index={i}
                />
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  )
}
