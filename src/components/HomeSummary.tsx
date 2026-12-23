import { useMemo } from 'react'
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, ChevronRight, Handshake, TrendingDown, TrendingUp } from 'lucide-react'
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
export function HomeSummary({ sum, searching = false }: { sum: { income: number; expense: number; balance: number }; searching?: boolean }) {
  const { db, view, me, openTx, nameOf } = useApp()
  const viewer = totalsViewer(view.scope, me?.id ?? null)

  // uscite del mese precedente, fino allo stesso giorno se si guarda il mese in corso
  const compare = useMemo(() => {
    if (searching || view.period !== 'month') return null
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
  }, [db, view, me, viewer, sum.expense, searching])

  const pending = useMemo(() => filterTransactions(db, { ...ALL_TIME, scope: 'all', accountId: 'all', q: '', me: me?.id ?? null, hideSettlements: true }).filter((x) => x.pending), [db, me])

  const debt = useMemo(() => {
    if (!me) return null
    return familyBalances(db, db.transactions).find((d) => d.debtor === me.id || d.creditor === me.id) ?? null
  }, [db, me])

  const label = searching ? t('Bilancio dei risultati') : view.period === 'year' ? t('Bilancio del {y}', { y: view.month.getFullYear() }) : t('Bilancio di {m}', { m: monthName(view.month) })

  const todo = pending.length > 0 || !!debt
  return (
    <div className="space-y-4">
      {/* contenuto, quindi niente vetro: una sezione piena con angoli ampi, numeri grandi, colore solo dove dice qualcosa */}
      <MascotPeek kind="mochi">
        <section className="section px-5 pb-4 pt-4" data-testid="home-summary">
          <h2 className="text-[15px] font-semibold text-muted">{label}</h2>
          <p className={`mt-0.5 font-rounded text-[40px] font-bold leading-none tracking-tight tabular-nums ${sum.balance < 0 ? 'text-exp' : ''}`}>{formatMoney(sum.balance)}</p>
          {compare && (
            <p className="mt-2 flex items-center gap-1 text-[13px] text-muted" data-testid="home-compare">
              {compare.pct > 0 ? <TrendingUp size={15} className="text-exp" aria-hidden /> : <TrendingDown size={15} className="text-inc" aria-hidden />}
              <span className={`font-semibold ${compare.pct > 0 ? 'text-exp' : 'text-inc'}`}>{compare.pct === 0 ? t('Uscite come a {m}', { m: monthName(compare.prev) }) : t(compare.pct > 0 ? 'Uscite +{p}% rispetto a {m}' : 'Uscite −{p}% rispetto a {m}', { p: Math.abs(compare.pct), m: monthName(compare.prev) })}</span>
              {compare.isCurrent && <span>{t('· fino al {d}', { d: compare.day })}</span>}
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 border-t border-line pt-3">
            <div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-inc/15 text-inc"><ArrowDownLeft size={17} strokeWidth={2.6} /></span><div><p className="text-[13px] text-muted">{t('Entrate')}</p><p className="text-[17px] font-semibold tabular-nums">{formatMoney(sum.income)}</p></div></div>
            <div className="flex items-center gap-2.5 border-l border-line pl-4"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-exp/15 text-exp"><ArrowUpRight size={17} strokeWidth={2.6} /></span><div><p className="text-[13px] text-muted">{t('Uscite')}</p><p className="text-[17px] font-semibold tabular-nums">{formatMoney(sum.expense)}</p></div></div>
          </div>
        </section>
      </MascotPeek>

      {todo && (
        <section className="section">
          {pending.length > 0 && (
            <button className="section-row" data-testid="home-pending" onClick={() => openTx({ tx: pending[0] })}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-warn text-white"><AlertTriangle size={17} strokeWidth={2.4} aria-hidden /></span>
              <span className="min-w-0 flex-1"><span className="block text-[17px]">{pending.length === 1 ? t('1 spesa da sistemare') : t('{n} spese da sistemare', { n: pending.length })}</span><span className="block text-[13px] text-muted">{t('Da Apple Wallet, tocca per approvarle')}</span></span>
              <ChevronRight size={18} className="shrink-0 text-muted/70" aria-hidden />
            </button>
          )}
          {debt && (
            <button className="section-row" data-testid="home-debt" onClick={() => window.dispatchEvent(new Event('moneyduo:open-groups'))}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-brand text-onbrand"><Handshake size={17} strokeWidth={2.4} aria-hidden /></span>
              <span className="min-w-0 flex-1 text-[17px]">{debt.debtor === me?.id ? t('Devi a {name}', { name: nameOf(debt.creditor) }) : t('{name} ti deve', { name: nameOf(debt.debtor) })}</span>
              <span className={`text-[17px] font-semibold tabular-nums ${debt.debtor === me?.id ? 'text-exp' : 'text-inc'}`}>{formatMoney(debt.amount)}</span>
              <ChevronRight size={18} className="shrink-0 text-muted/70" aria-hidden />
            </button>
          )}
        </section>
      )}
    </div>
  )
}
