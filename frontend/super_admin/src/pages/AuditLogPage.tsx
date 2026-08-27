import { useQuery } from '@tanstack/react-query'
import { Activity, User, Clock, Shield } from 'lucide-react'
import { api, type AuditLogItem } from '../lib/api'

const ACTION_STYLES: Record<string, string> = {
  create: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  update: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  delete: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  login: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 shadow-lg dark:shadow-none backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Activity className="w-3.5 h-3.5" />
            <span>TIZIM AMALLARI LOGI ({logs.length})</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            Audit Jurnali
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-light">
            Platformada sodir bo'lgan barcha muhim ma'muriy o'zgarishlar va amallar
          </p>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 py-16 text-center shadow-sm">
          <Activity className="w-12 h-12 mx-auto text-slate-300 dark:text-zinc-700 mb-2" />
          <p className="text-slate-500 dark:text-zinc-400 text-sm font-medium">Hozircha amallar tarixi yo'q</p>
        </div>
      ) : (
        <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 overflow-hidden shadow-sm divide-y divide-slate-100 dark:divide-white/5">
          {logs.map((log) => (
            <div
              key={log.id}
              className="p-4 sm:p-5 flex items-start gap-4 hover:bg-slate-50/80 dark:hover:bg-zinc-900/50 transition-colors"
            >
              <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200/60 dark:border-white/5 flex items-center justify-center shrink-0 text-slate-600 dark:text-zinc-400">
                <User className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold font-manrope text-sm text-slate-900 dark:text-white">
                    {log.actor_username ?? 'sistema'}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border uppercase ${
                      ACTION_STYLES[log.action] ?? 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                    {log.resource_type}
                    {log.resource_id ? ` #${log.resource_id.slice(0, 8)}` : ''}
                  </span>
                </div>

                {log.summary && (
                  <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1.5 leading-relaxed">
                    {log.summary}
                  </p>
                )}
              </div>

              <span className="text-xs font-mono text-slate-400 dark:text-zinc-500 whitespace-nowrap shrink-0 flex items-center gap-1">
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
