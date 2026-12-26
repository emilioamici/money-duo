import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, Hash, Target } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { NotificationBell } from '../components/Notifications'
import { budgetProgress, categoryBreakdown, filterTransactions, periodRange, countsInTotals, excludeSplitShares, tagBreakdown, totalsViewer, summarize } from '../lib/calc'
import { formatMoney } from '../lib/format'
import { MonthNav, ScopeChips } from '../components/Nav'
import { Donut } from '../components/Donut'
import { BudgetSheet } from '../components/BudgetSheet'
import { CatBubble, Segmented } from '../components/ui'
import type { CategoryType } from '../types'
import { t } from '../i18n'

export function StatsPage() {
  const { db, view, me } = useApp()
  const [type, setType] = useState<CategoryType>('expense')
  const [open, setOpen] = useState<string | null>(null)
  const [budgetOpen, setBudgetOpen] = useState(false)
  const { from, to } = periodRange(view.month, view.period)
  // le transazioni sui Conti Split servono solo a dividere le spese: non entrano nelle statistiche (i debiti tra i membri restano)
  // di chi sono le statistiche: del membro scelto nei filtri, altrimenti mie. Le spese divise pagate da altri non entrano
  const viewer = totalsViewer(view.scope, me?.id ?? null)
  const txs = useMemo(() => filterTransactions(db, { from, to, scope: view.scope, accountId: view.accountId, q: '', me: me?.id ?? null, hideSettlements: true }).filter((x) => countsInTotals(db, x, viewer)), [db, view.scope, view.accountId, me, viewer, from.getTime(), to.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  const [noSplit, setNoSplit] = useState(false)
  const shown = useMemo(() => (noSplit ? excludeSplitShares(txs, viewer) : txs), [txs, noSplit, viewer])
  const items = useMemo(() => categoryBreakdown(db, shown, type), [db, shown, type])
  const tags = useMemo(() => tagBreakdown(shown, type), [shown, type])
  const budgets = useMemo(() => budgetProgress(db, shown, view.period), [db, shown, view.period])
  const total = items.reduce((s, i) => s + i.total, 0)
  const maxTag = tags[0]?.total ?? 1
  const sum = summarize(shown)

  return (
    <div>
      <div className="top-app-bar px-4 pb-2 pt-safe">
        <div className="flex min-h-[48px] items-center justify-between pt-1"><h1 className="text-headline-medium font-semibold">{t('Statistiche')}</h1><NotificationBell /></div>
      </div>
      <div className="mt-3 space-y-3 px-4 pb-3 pt-2">
        <MonthNav />
        <ScopeChips />
      </div>
      <div className="space-y-3 px-4">
        <div className="card p-4">
          <Segmented<CategoryType> value={type} onChange={(ty) => { setType(ty); setOpen(null) }} options={[{ value: 'expense', label: t('Uscite'), color: 'text-exp' }, { value: 'income', label: t('Entrate'), color: 'text-inc' }]} />
          <label className="mt-3 flex items-center justify-between gap-3 text-sm">
            <span>{t('Escludi importo splittato')}</span>
            <input type="checkbox" checked={noSplit} onChange={(e) => setNoSplit(e.target.checked)} className="h-5 w-5 accent-current" />
          </label>
          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">{t('Nessun dato in questo periodo.')}</p>
          ) : (
            <>
              <div className="py-3"><Donut slices={items.map((i) => ({ color: i.color, value: i.total }))} center={formatMoney(total)} sub={type === 'expense' ? t('Uscite') : t('Entrate')} /></div>
              <ul className="divide-y divide-line/60">
                {items.map((i) => (
                  <li key={i.id}>
                    <button className="flex w-full items-center gap-3 py-2.5 text-left" onClick={() => setOpen(open === i.id ? null : i.id)} disabled={i.children.length === 0}>
                      <CatBubble icon={i.icon} color={i.color} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="flex justify-between gap-2 text-sm font-semibold"><span className="truncate">{i.name}</span><span className="tabular-nums">{formatMoney(i.total)}</span></span>
                        <span className="mt-1 flex items-center gap-2">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full" style={{ width: `${(i.total / total) * 100}%`, background: i.color }} /></span>
                          <span className="w-10 text-right text-xs text-muted">{Math.round((i.total / total) * 100)}%</span>
                        </span>
                      </span>
                      {i.children.length > 0 && <ChevronDown size={16} className={`text-muted transition ${open === i.id ? 'rotate-180' : ''}`} />}
                    </button>
                    {open === i.id && (
                      <ul className="mb-2 ml-12 space-y-1.5 text-sm">
                        {i.children.map((c) => <li key={c.id} className="flex justify-between text-muted"><span>{c.icon} {c.name}</span><span className="tabular-nums">{formatMoney(c.total)}</span></li>)}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-2 text-center text-xs text-muted">{t('Periodo: entrate {inc} · uscite {exp} (trasferimenti esclusi)', { inc: formatMoney(sum.income), exp: formatMoney(sum.expense) })}</p>
        </div>

        <div className="card p-4" data-testid="budgets-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold"><Target size={16} className="text-brand" />{t('Budget mensili')}</h2>
            <button type="button" className="btn-soft !px-2.5 !py-1 !text-xs" data-testid="budgets-manage" onClick={() => setBudgetOpen(true)}>
              {budgets.length > 0 ? t('Gestisci') : t('Imposta')}
            </button>
          </div>
          {budgets.length === 0 ? (
            <p className="mt-2 text-xs text-muted">{t('Imposta un tetto mensile globale o per categoria per tenere sotto controllo le spese.')}</p>
          ) : (
            <ul className="mt-3 space-y-3" data-testid="budgets-list">
              {budgets.map((b) => {
                const pct = Math.round(b.ratio * 100)
                const barCls = b.status === 'over' ? 'bg-exp' : b.status === 'warn' ? 'bg-warn' : 'bg-brand'
                const textCls = b.status === 'over' ? 'text-exp' : b.status === 'warn' ? 'text-warn' : 'text-muted'
                return (
                  <li key={b.id} className="flex items-center gap-3">
                    <CatBubble icon={b.icon} color={b.color} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-1 truncate font-semibold">
                          <span className="truncate">{b.name ?? t('Totale mensile')}</span>
                          {b.status !== 'ok' && <AlertTriangle size={13} className={`shrink-0 ${textCls}`} aria-label={b.status === 'over' ? t('Superato') : t('Quasi al limite')} />}
                        </span>
                        <span className={`shrink-0 text-xs font-semibold tabular-nums ${textCls}`}>
                          {formatMoney(b.spent)} / {formatMoney(b.limit)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                          <span className={`block h-full rounded-full ${barCls}`} style={{ width: `${Math.min(100, b.ratio * 100)}%` }} />
                        </span>
                        <span className={`w-10 text-right text-xs font-semibold tabular-nums ${textCls}`}>{pct}%</span>
                      </div>
                      {b.status !== 'ok' && (
                        <p className={`mt-0.5 text-[11px] font-medium ${textCls}`}>
                          {b.status === 'over'
                            ? t('Superato di {amount}', { amount: formatMoney(b.spent - b.limit) })
                            : t('Quasi al limite: restano {amount}', { amount: formatMoney(b.limit - b.spent) })}
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="card p-4" data-testid="tags-stats-card">
          <h2 className="flex items-center gap-1.5 text-sm font-bold"><Hash size={16} className="text-brand" />{t('Per tag')}</h2>
          {tags.length === 0 ? (
            <p className="mt-2 text-xs text-muted">{t('Nessun tag in questo periodo.')}</p>
          ) : (
            <ul className="mt-3 space-y-2.5" data-testid="tags-stats-list">
              {tags.map((item) => (
                <li key={item.key} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-semibold">
                      #{item.tag} <span className="text-xs font-normal text-muted">({item.count})</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{formatMoney(item.total)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full bg-brand" style={{ width: `${(item.total / maxTag) * 100}%` }} />
                    </span>
                    <span className="w-10 text-right text-xs tabular-nums text-muted">
                      {total > 0 ? `${Math.round((item.total / total) * 100)}%` : '0%'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {budgetOpen && <BudgetSheet onClose={() => setBudgetOpen(false)} />}
    </div>
  )
}
