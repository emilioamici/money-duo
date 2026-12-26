import { useMemo } from 'react'
import { MoreHorizontal } from 'lucide-react'
import type { Db } from '../../types'
import { GROUP_CATEGORIES } from '../../groups/categories'
import { computeGroupStats } from '../../groups/stats'
import { formatMoney } from '../../lib/format'
import { Donut } from '../Donut'
import { MemberAvatar } from '../ui'
import { t } from '../../i18n'

/** Scheda «Statistiche» di un gruppo: totale/media, grafico per categoria e confronto per persona. */
export function GroupStats({ db }: { db: Db }) {
  const stats = useMemo(
    () =>
      computeGroupStats(db, (id) => {
        const c = GROUP_CATEGORIES.find((x) => x.id === id)
        return c ? c.label() : t('Senza categoria')
      }),
    [db],
  )
  const maxPaidOrShare = Math.max(1, ...stats.people.map((p) => Math.max(p.paid, p.share)))

  if (stats.count === 0) {
    return (
      <div className="card p-6 text-center" data-testid="gx-stats-empty">
        <p className="font-bold">{t('Nessun dato')}</p>
        <p className="mt-1 text-sm text-muted">{t('Aggiungi delle spese al gruppo per vedere le statistiche.')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3" data-testid="gx-stats">
      <div className="card grid grid-cols-3 gap-2 p-4 text-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t('Totale')}</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums" data-testid="gx-stats-total">{formatMoney(stats.total)}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t('Spese')}</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums" data-testid="gx-stats-count">{stats.count}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t('Media')}</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums" data-testid="gx-stats-avg">{formatMoney(stats.average)}</p>
        </div>
      </div>

      <div className="card p-4">
        <h2 className="mb-2 text-sm font-bold">{t('Per categoria')}</h2>
        <div className="py-2">
          <Donut
            slices={stats.categories.map((c) => ({ color: c.color, value: c.total }))}
            center={formatMoney(stats.total)}
            sub={t('Totale')}
          />
        </div>
        <ul className="divide-y divide-line/60" data-testid="gx-stats-cats">
          {stats.categories.map((c) => {
            const catDef = GROUP_CATEGORIES.find((x) => x.id === c.id)
            const Icon = catDef?.icon ?? MoreHorizontal
            const pct = stats.total > 0 ? Math.round((c.total / stats.total) * 100) : 0
            return (
              <li key={c.id} className="flex items-center gap-3 py-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: `${c.color}20`, color: c.color }}>
                  <Icon size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-2 text-sm font-semibold">
                    <span className="truncate">{c.name} <span className="text-xs font-normal text-muted">({c.count})</span></span>
                    <span className="tabular-nums">{formatMoney(c.total)}</span>
                  </span>
                  <span className="mt-1 flex items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full" style={{ width: `${(c.total / stats.total) * 100}%`, background: c.color }} />
                    </span>
                    <span className="w-10 text-right text-xs text-muted">{pct}%</span>
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="card p-4">
        <h2 className="mb-3 text-sm font-bold">{t('Pagato vs quota')}</h2>
        <ul className="space-y-3" data-testid="gx-stats-people">
          {stats.people.map((p) => (
            <li key={p.member} className="space-y-1">
              <div className="flex items-center gap-2 text-sm">
                <MemberAvatar name={p.name} color={p.color} size={24} />
                <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                <span className={`text-xs font-bold tabular-nums ${p.net > 0 ? 'text-inc' : p.net < 0 ? 'text-exp' : 'text-muted'}`}>
                  {p.net > 0 ? '+' : p.net < 0 ? '−' : ''}{formatMoney(Math.abs(p.net))}
                </span>
              </div>
              <div className="space-y-1 pl-8 text-[11px] text-muted">
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0">{t('Pagato')}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-brand" style={{ width: `${(p.paid / maxPaidOrShare) * 100}%` }} />
                  </span>
                  <span className="w-16 text-right tabular-nums">{formatMoney(p.paid)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0">{t('Quota')}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-exp/70" style={{ width: `${(p.share / maxPaidOrShare) * 100}%` }} />
                  </span>
                  <span className="w-16 text-right tabular-nums">{formatMoney(p.share)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
