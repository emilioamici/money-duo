import { useMemo } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import type { Transaction } from '../types'
import { accountById, countsInTotals, summarize, totalsViewer } from '../lib/calc'
import { useApp } from '../store/AppProvider'
import { dayKey, dayParts, formatMoney } from '../lib/format'
import { TransactionRow } from './TransactionRow'

/** Transazioni raggruppate per giorno, con il totale di ogni giorno. */
export function TxGroups({ txs, countSplit, onPick, canPick, stickyTop = 'calc(max(env(safe-area-inset-top), 0px) + 72px)' }: {
  txs: Transaction[]
  /** true nel dettaglio di un conto: lì i totali del giorno contano tutto */
  countSplit?: boolean
  /** righe da scegliere invece che da aprire (vedi TransactionRow) */
  onPick?: (tx: Transaction) => void
  canPick?: (tx: Transaction) => boolean
  /** distanza dall'alto a cui fissare l'intestazione del giorno (sotto la top app bar) */
  stickyTop?: string
}) {
  const { db, view, me } = useApp()
  const viewer = totalsViewer(view.scope, me?.id ?? null)
  const accs = useMemo(() => accountById(db), [db])
  const groups = useMemo(() => {
    const m = new Map<string, Transaction[]>()
    for (const t of txs) { const k = dayKey(t.date); const l = m.get(k); if (l) l.push(t); else m.set(k, [t]) }
    return [...m.entries()]
  }, [txs])
  return (
    <>
      {groups.map(([k, list], gi) => {
        // i Conti Split e le spese divise pagate da altri non entrano nel totale del giorno
        const p = dayParts(k)
        const day = summarize(countSplit ? list : list.filter((x) => countsInTotals(db, x, viewer)), { accs, viewer: countSplit ? (me?.id ?? null) : viewer })
        return (
          <m.section key={k} className="-mx-4 overflow-x-clip border-y border-line bg-surface" initial={gi < 8 ? { opacity: 0, y: 12 } : false} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 34, delay: Math.min(gi, 6) * 0.04 }}>
            {/* intestazione del giorno fissa mentre si scorre quel giorno: numero grande, giorno della settimana e i due totali (entrate e uscite) */}
            <header className="sticky z-10 flex items-center gap-2 border-b border-line/60 bg-surface-container-low px-4 py-1.5" style={{ top: stickyTop }} data-testid="day-header">
              <span className="text-xl font-bold leading-none tabular-nums">{p.day}</span>
              <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none ${p.sunday ? 'bg-exp/15 text-exp' : 'bg-line text-muted'}`}>{p.weekday}</span>
              <span className="text-[11px] text-muted">{p.monthYear}</span>
              <span className="ml-auto flex gap-4 text-sm font-semibold tabular-nums">
                <span className={day.income > 0 ? 'text-inc' : 'text-muted/60'}>{formatMoney(day.income)}</span>
                <span className={`min-w-[5rem] text-right ${day.expense > 0 ? 'text-exp' : 'text-muted/60'}`}>{formatMoney(day.expense)}</span>
              </span>
            </header>
            <div className="divide-y divide-line/50">
              {/* una riga eliminata esce scorrendo di lato; una nuova entra dal basso */}
              <AnimatePresence initial={false}>
                {list.map((t) => (
                  <m.div key={t.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 90, scale: 0.92 }} transition={{ type: 'spring', stiffness: 400, damping: 34 }}>
                    <TransactionRow tx={t} onPick={onPick} pickDisabled={!!onPick && !!canPick && !canPick(t)} />
                  </m.div>
                ))}
              </AnimatePresence>
            </div>
          </m.section>
        )
      })}
    </>
  )
}
