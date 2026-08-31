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
    <div className="space-y-6 max-w-4xl mx-auto font-outfit pb-24">
      {/* Title Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>Mijozlar Baholari</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Mijozlar Fikr-Mulohazalari (Otzivlar)
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Mijozlar qoldirgan baholar va izohlarni boshqarish
          </p>
        </div>
      </div>

      {summary && summary.count > 0 && (
        <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
          <CardContent className="p-6 flex items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-[#FFE4E1] dark:bg-stone-800 flex items-center justify-center text-amber-500 font-bold shrink-0">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <div className="text-3xl font-bold flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8]">
                {summary.avg.toFixed(1)}
                <Star className="w-7 h-7 fill-amber-400 text-amber-400" />
              </div>
              <p className="text-xs sm:text-sm text-[#78716C] dark:text-[#A8A29E] mt-0.5 font-medium">
                Jami {summary.count} ta fikr asosida o'rtacha reyting
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {reviews.length === 0 ? (
        <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
          <CardContent className="py-16 text-center text-[#78716C] dark:text-[#A8A29E] space-y-2">
            <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-30 text-[#FFB7B2]" />
            <p className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">Hozircha otzivlar yo'q</p>
            <p className="text-xs max-w-sm mx-auto font-medium">
              Mijozlar buyurtmani olgach baholash oynasi orqali o'z fikrlarini qoldirishlari mumkin.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <Card
              key={r.id}
              className={`border transition-all duration-300 rounded-[2rem] ${
                r.is_hidden ? 'opacity-60 bg-stone-50 dark:bg-stone-900/40 border-stone-200/80 dark:border-stone-800' : 'bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm hover:shadow-soft-md'
              }`}
            >
              <CardContent className="p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= r.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-stone-300 dark:text-stone-700'
                          }`}
                        />
                      ))}
                    </div>
                    <Badge variant={r.is_hidden ? 'outline' : 'default'} className="text-[10px]">
                      {r.is_hidden ? "Mijozlarga ko'rinmaydi (Yashirilgan)" : "Ko'rinmoqda"}
                    </Badge>
                  </div>

                  <span className="text-xs text-[#78716C] dark:text-stone-400 font-semibold">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>

                {r.body && (
                  <p className="text-sm font-medium text-[#292524] dark:text-stone-200 leading-relaxed bg-stone-50 dark:bg-stone-900 p-3.5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
                    "{r.body}"
                  </p>
                )}

                <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#78716C] dark:text-stone-400 font-semibold">
                    <span className="text-[#292524] dark:text-[#FDFCF8] font-bold">{r.customer_name || 'Anonim mijoz'}</span>
                    {r.menu_item_name && (
                      <span className="text-[#292524] dark:text-[#FFB7B2]">• Taom: {r.menu_item_name}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs font-semibold rounded-xl border-stone-200 dark:border-stone-700"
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
                      className="h-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50/20 px-2.5 rounded-xl"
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
