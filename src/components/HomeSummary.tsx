import { useMemo } from 'react'
import { AlertTriangle, ChevronRight, Handshake, TrendingDown, TrendingUp } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { countsInTotals, familyBalances, filterTransactions, periodRange, summarize, totalsViewer, ALL_TIME } from '../lib/calc'
import { formatMoney } from '../lib/format'
import { MascotPeek } from './Mascots'
import { locale, t } from '../i18n'

const monthName = (d: Date): string => new Intl.DateTimeFormat(locale(), { month: 'long' }).format(d)

/**
 * Parte alta della home: il bilancio del periodo in grande, entrate e uscite, il confronto delle uscite con il mese prima
 * (alla stessa data, se si guarda il mese in corso) e, sotto, le cose da fare: spese di Wallet da sistemare e chi deve cosa.
 */
export function HomeSummary({ sum }: { sum: { income: number; expense: number; balance: number } }) {
  const { db, view, me, openTx, nameOf } = useApp()
  const viewer = totalsViewer(view.scope, me?.id ?? null)

  // uscite del mese precedente, fino allo stesso giorno se si guarda il mese in corso
  const compare = useMemo(() => {
    if (view.period !== 'month') return null
    const now = new Date()
    const cur = new Date(view.month.getFullYear(), view.month.getMonth(), 1)
    const prev = new Date(cur.getFullYear(), cur.getMonth() - 1, 1)
    const isCurrent = cur.getFullYear() === now.getFullYear() && cur.getMonth() === now.getMonth()
    const { from, to: fullTo } = periodRange(prev, 'month')
    const to = isCurrent ? new Date(prev.getFullYear(), prev.getMonth(), Math.min(now.getDate(), new Date(prev.getFullYear(), prev.getMonth() + 1, 0).getDate()) + 1) : fullTo
    const txs = filterTransactions(db, { from, to, scope: view.scope, accountId: view.accountId, q: '', me: me?.id ?? null, adv: view.filters, hideSettlements: true })
    const before = summarize(txs.filter((x) => countsInTotals(db, x, viewer))).expense
    if (!before) return null
    return { pct: Math.round(((sum.expense - before) / before) * 100), prev, isCurrent, day: now.getDate() }
  }, [db, view, me, viewer, sum.expense])

  const pending = useMemo(() => filterTransactions(db, { ...ALL_TIME, scope: 'all', accountId: 'all', q: '', me: me?.id ?? null, hideSettlements: true }).filter((x) => x.pending), [db, me])

  const debt = useMemo(() => {
    if (!me) return null
    return familyBalances(db, db.transactions).find((d) => d.debtor === me.id || d.creditor === me.id) ?? null
  }, [db, me])

  const label = view.period === 'year' ? t('Bilancio del {y}', { y: view.month.getFullYear() }) : t('Bilancio di {m}', { m: monthName(view.month) })

  return (
    <div className="space-y-2">
      <MascotPeek kind="mochi">
        <div className="card px-4 pb-3 pt-4" data-testid="home-summary">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
          <p className={`mt-0.5 text-[34px] font-extrabold leading-tight tracking-tight tabular-nums ${sum.balance < 0 ? 'text-exp' : ''}`}>{formatMoney(sum.balance)}</p>
          {compare && (
            <p className={`mt-1 flex items-center gap-1 text-xs font-semibold ${compare.pct > 0 ? 'text-exp' : 'text-inc'}`} data-testid="home-compare">
              {compare.pct > 0 ? <TrendingUp size={14} aria-hidden /> : <TrendingDown size={14} aria-hidden />}
              {compare.pct === 0
                ? t('Uscite come a {m}', { m: monthName(compare.prev) })
                : t(compare.pct > 0 ? 'Uscite +{p}% rispetto a {m}' : 'Uscite −{p}% rispetto a {m}', { p: Math.abs(compare.pct), m: monthName(compare.prev) })}
              {compare.isCurrent && <span className="font-normal text-muted">{t('· fino al {d}', { d: compare.day })}</span>}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-inc/10 px-3 py-2"><p className="text-[11px] font-semibold uppercase text-muted">{t('Entrate')}</p><p className="font-bold text-inc tabular-nums">{formatMoney(sum.income)}</p></div>
            <div className="rounded-xl bg-exp/10 px-3 py-2"><p className="text-[11px] font-semibold uppercase text-muted">{t('Uscite')}</p><p className="font-bold text-exp tabular-nums">{formatMoney(sum.expense)}</p></div>
          </div>
        </div>
      </MascotPeek>

      {pending.length > 0 && (
        <button className="flex w-full items-center gap-3 rounded-2xl bg-warn/15 px-3.5 py-2.5 text-left text-sm" data-testid="home-pending" onClick={() => openTx({ tx: pending[0] })}>
          <AlertTriangle size={18} className="shrink-0 text-warn" aria-hidden />
          <span className="flex-1"><b className="text-warn">{pending.length === 1 ? t('1 spesa da sistemare') : t('{n} spese da sistemare', { n: pending.length })}</b><span className="block text-xs text-muted">{t('Da Apple Wallet, tocca per approvarle')}</span></span>
          <ChevronRight size={18} className="text-muted" aria-hidden />
        </button>
      )}

      {debt && (
        <button className="card flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm" data-testid="home-debt" onClick={() => window.dispatchEvent(new Event('moneyduo:open-groups'))}>
          <Handshake size={18} className="shrink-0 text-brand" aria-hidden />
          <span className="flex-1">{debt.debtor === me?.id
            ? <>{t('Devi a {name}', { name: nameOf(debt.creditor) })} <b className="text-exp tabular-nums">{formatMoney(debt.amount)}</b></>
            : <>{t('{name} ti deve', { name: nameOf(debt.debtor) })} <b className="text-inc tabular-nums">{formatMoney(debt.amount)}</b></>}</span>
          <span className="text-xs font-bold text-brand">{debt.debtor === me?.id ? t('Rimborsa') : t('Vedi')}</span>
          <ChevronRight size={18} className="text-muted" aria-hidden />
        </button>
      )}
    </div>
  )
}
