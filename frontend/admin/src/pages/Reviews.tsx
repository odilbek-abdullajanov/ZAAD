import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Star, Eye, EyeOff, Trash2, MessageSquare, Sparkles } from 'lucide-react'
import { api } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface ReviewRow {
  id: string
  rating: number
  body: string | null
  customer_name: string | null
  menu_item_name: string | null
  is_hidden: boolean
  created_at: string
}

interface RatingSummary {
  avg: number
  count: number
}

export function ReviewsPage() {
  const qc = useQueryClient()

  const summaryQuery = useQuery({
    queryKey: ['rating-summary'],
    queryFn: async () =>
      (await api.get<RatingSummary>('/admin/reviews/summary')).data,
    retry: false,
  })
  const listQuery = useQuery({
    queryKey: ['reviews'],
    queryFn: async () => (await api.get<ReviewRow[]>('/admin/reviews')).data,
    retry: false,
  })

  const toggleHide = useMutation({
    mutationFn: async (r: ReviewRow) => {
      return (await api.patch(`/admin/reviews/${r.id}`, { is_hidden: !r.is_hidden })).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews'] })
      qc.invalidateQueries({ queryKey: ['rating-summary'] })
    },
  })

  const removeReview = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/reviews/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews'] })
      qc.invalidateQueries({ queryKey: ['rating-summary'] })
    },
  })

  const summary = summaryQuery.data
  const reviews = listQuery.data ?? []

  return (
    <div className="space-y-6 max-w-4xl font-inter">
      {/* Title */}
      <div className="flex items-center justify-between border-b border-border/20 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5 text-slate-900 dark:text-white">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Star className="h-6 w-6 fill-amber-400" />
            </div>
            Mijozlar Fikr-Mulohazalari (Otzivlar)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Mijozlar qoldirgan baholar va izohlarni boshqarish
          </p>
        </div>
      </div>

      {summary && summary.count > 0 && (
        <Card className="border border-border/40 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent">
          <CardContent className="p-6 flex items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-bold">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <div className="text-3xl font-black flex items-center gap-2 text-slate-900 dark:text-white">
                {summary.avg.toFixed(1)}
                <Star className="w-7 h-7 fill-amber-400 text-amber-400" />
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5 font-medium">
                Jami {summary.count} ta fikr asosida o'rtacha reyting
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {reviews.length === 0 ? (
        <Card className="border border-border/40">
          <CardContent className="py-16 text-center text-slate-500 dark:text-zinc-400 space-y-2">
            <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-30 text-amber-500" />
            <p className="font-bold text-base text-slate-800 dark:text-zinc-200">Hozircha otzivlar yo'q</p>
            <p className="text-xs max-w-sm mx-auto">
              Mijozlar buyurtmani olgach baholash oynasi orqali o'z fikrlarini qoldirishlari mumkin.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <Card
              key={r.id}
              className={`border border-border/40 transition-all ${
                r.is_hidden ? 'opacity-60 bg-slate-50 dark:bg-zinc-900/40' : 'bg-white dark:bg-zinc-900 shadow-sm'
              }`}
            >
              <CardContent className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= r.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300 dark:text-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                    <Badge variant={r.is_hidden ? 'outline' : 'default'} className="text-[10px]">
                      {r.is_hidden ? "Mijozlarga ko'rinmaydi (Yashirilgan)" : "Ko'rinmoqda"}
                    </Badge>
                  </div>

                  <span className="text-xs text-slate-400 dark:text-zinc-500 font-medium">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>

                {r.body && (
                  <p className="text-sm font-medium text-slate-800 dark:text-zinc-200 leading-relaxed bg-slate-50 dark:bg-zinc-800/40 p-3 rounded-xl border border-slate-100 dark:border-zinc-800">
                    "{r.body}"
                  </p>
                )}

                <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400 font-semibold">
                    <span>{r.customer_name || 'Anonim mijoz'}</span>
                    {r.menu_item_name && (
                      <span className="text-emerald-600 dark:text-emerald-400">• Taom: {r.menu_item_name}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs font-semibold"
                      onClick={() => toggleHide.mutate(r)}
                      disabled={toggleHide.isPending}
                    >
                      {r.is_hidden ? (
                        <>
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          Ko'rsatish
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 mr-1" />
                          Yashirish
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-red-500 hover:text-red-600 hover:bg-red-50/10 px-2.5"
                      onClick={() => {
                        if (confirm("Ushbu fikrni butunlay o'chirib tashlamoqchimisiz?")) {
                          removeReview.mutate(r.id)
                        }
                      }}
                      disabled={removeReview.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
