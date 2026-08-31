import { useQuery } from '@tanstack/react-query'
import { Activity, User, Clock, Shield } from 'lucide-react'
import { api, type AuditLogItem } from '../lib/api'

const ACTION_STYLES: Record<string, string> = {
  create: 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:border-stone-700',
  update: 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40',
  delete: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900/40',
  login: 'bg-[#EFEDF4] text-[#292524] border-stone-200 dark:border-stone-700',
}

export default function AuditLogPage() {
  const { data: logs = [] } = useQuery({
    queryKey: ['audit-log'],
    queryFn: async () =>
      (await api.get<AuditLogItem[]>('/super/audit-log', {
        params: { limit: 200 },
      })).data,
    refetchInterval: 10000,
  })

  return (
    <div className="space-y-6 font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Activity className="w-3.5 h-3.5" />
            <span>Tizim Amallari Logi ({logs.length})</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Audit Jurnali
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Platformada sodir bo'lgan barcha muhim ma'muriy o'zgarishlar va amallar
          </p>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="bg-white/90 dark:bg-[#24211E]/90 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 py-16 text-center shadow-soft-sm">
          <Activity className="w-12 h-12 mx-auto text-stone-300 dark:text-stone-700 mb-2" />
          <p className="text-stone-500 dark:text-stone-400 text-sm font-medium">Hozircha amallar tarixi yo'q</p>
        </div>
      ) : (
        <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 overflow-hidden shadow-soft-sm divide-y divide-stone-100 dark:divide-stone-800">
          {logs.map((log) => (
            <div
              key={log.id}
              className="p-4 sm:p-5 flex items-start gap-4 hover:bg-stone-50/80 dark:hover:bg-stone-900/50 transition-colors"
            >
              <div className="w-10 h-10 rounded-2xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex items-center justify-center shrink-0 text-[#78716C] dark:text-[#A8A29E]">
                <User className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-[#292524] dark:text-white">
                    {log.actor_username ?? 'sistema'}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border uppercase ${
                      ACTION_STYLES[log.action] ?? 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                    {log.resource_type}
                    {log.resource_id ? ` #${log.resource_id.slice(0, 8)}` : ''}
                  </span>
                </div>

                {log.summary && (
                  <p className="text-xs text-[#78716C] dark:text-stone-300 mt-1.5 leading-relaxed font-normal">
                    {log.summary}
                  </p>
                )}
              </div>

              <span className="text-xs text-[#78716C] dark:text-stone-400 whitespace-nowrap shrink-0 flex items-center gap-1 font-medium">
                <Clock className="w-3 h-3" />
                {new Date(log.created_at).toLocaleString('uz-UZ')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
