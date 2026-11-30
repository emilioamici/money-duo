import { useMemo, useState } from 'react'
import { ChevronDown, CircleCheck, Handshake, Wallet } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { NotificationBell } from '../components/Notifications'
import { categoryBreakdown, debtTone, headlineDebt, familyBalances, filterTransactions, periodRange, sortedAccounts, countsInTotals, totalsViewer, summarize, type Debt } from '../lib/calc'
import { formatMoney } from '../lib/format'
import { paypalUrl } from '../lib/paypal'
import { MonthNav, ScopeChips } from '../components/Nav'
import { LiquidityPanel } from '../components/LiquidityChart'
import { Panel } from '../components/Panel'
import { MascotPeek } from '../components/Mascots'
import { Donut } from '../components/Donut'
import { CatBubble, Segmented } from '../components/ui'
import { SettleSplit } from '../components/SettleSplit'
import type { CategoryType } from '../types'
import { t } from '../i18n'
import { tb } from '../i18n/rich'

const TONE = { credit: 'text-inc', debit: 'text-exp', neutral: 'text-ink' } as const

export function StatsPage() {
  const { db, view, nameOf, openTx, me } = useApp()
  const [type, setType] = useState<CategoryType>('expense')
  const [open, setOpen] = useState<string | null>(null)
  const [pareggia, setPareggia] = useState<Debt | null>(null)
  const { from, to } = periodRange(view.month, view.period)
  // le transazioni sui Conti Split servono solo a dividere le spese: non entrano nelle statistiche (i debiti tra i membri restano)
  // di chi sono le statistiche: del membro scelto nei filtri, altrimenti mie. Le spese divise pagate da altri non entrano
  const viewer = totalsViewer(view.scope, me?.id ?? null)
  const txs = useMemo(() => filterTransactions(db, { from, to, scope: view.scope, accountId: view.accountId, q: '', me: me?.id ?? null, hideSettlements: true }).filter((x) => countsInTotals(db, x, viewer)), [db, view.scope, view.accountId, me, viewer, from.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  const items = useMemo(() => categoryBreakdown(db, txs, type), [db, txs, type])
  const total = items.reduce((s, i) => s + i.total, 0)
  const sum = summarize(txs)

  const totalDebts = useMemo(() => familyBalances(db, db.transactions), [db])
  const head = headlineDebt(totalDebts, me?.id)

  const settle = (d: Debt) => {
    const accs = sortedAccounts(db).filter((a) => !a.hidden)
    const personal = (id: string) => accs.find((a) => a.members.length === 1 && a.members[0] === id) ?? accs.find((a) => a.members.includes(id))
    openTx({ initial: { type: 'transfer', amount: d.amount, title: t('Rimborso spese'), accountId: personal(d.debtor)?.id, toAccountId: personal(d.creditor)?.id ?? null } })
  }

  const payTo = (id: string) => db.members.find((m) => m.id === id)?.paypal ?? null
  /** apre PayPal.Me con l'importo e, qui nell'app, il rimborso già compilato da salvare */
  const payPaypal = (d: Debt) => {
    const handle = payTo(d.creditor)
    if (!handle) return
    window.open(paypalUrl(handle, d.amount), '_blank', 'noopener')
    settle(d)
  }

  const DebtList = ({ list, actions }: { list: Debt[]; actions?: boolean }) =>
    list.length === 0 ? <p className="flex items-center gap-1.5 py-2 text-sm text-muted"><CircleCheck size={16} aria-hidden />{t('Siete in pari')}</p> : (
      <ul className="space-y-2">
        {[...list].sort((a, b) => Number(b.debtor === me?.id || b.creditor === me?.id) - Number(a.debtor === me?.id || a.creditor === me?.id)).map((d) => (
          <li key={d.debtor + d.creditor} className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2 text-sm">
            <span>{tb('<b>{a}</b> deve a <b>{b}</b>', { a: nameOf(d.debtor), b: nameOf(d.creditor) })}</span>
            <span className="flex items-center gap-2">
              <b className={`tabular-nums ${TONE[debtTone(d, me?.id)]}`}>{formatMoney(d.amount)}</b>
              {actions && d.debtor === me?.id && <button className="btn-soft !px-2.5 !py-1 !text-xs" data-testid="pareggia-split" onClick={() => setPareggia(d)}>{t('Pareggia Split')}</button>}
              {actions && <button className="btn-soft !px-2.5 !py-1 !text-xs" onClick={() => settle(d)}>{t('Rimborsa')}</button>}
              {actions && d.debtor === me?.id && payTo(d.creditor) && <button className="btn-soft !px-2.5 !py-1 !text-xs !text-trf" onClick={() => payPaypal(d)} aria-label={t('Paga {name} con PayPal', { name: nameOf(d.creditor) })}>{t('PayPal')}</button>}
            </span>
          </li>
        ))}
      </ul>
    )

  return (
    <div>
      <div className="space-y-3 px-4 pt-safe">
        <div className="flex items-center justify-between pt-3"><h1 className="text-3xl font-extrabold tracking-tight">{t('Statistiche')}</h1><NotificationBell /></div>
        <MascotPeek kind="zenitsu" side="left">
          <Panel id="debts" label={t('Saldi tra i membri')} icon={<Handshake size={22} />}
            headline={head
              ? <>{tb('<b>{a}</b> deve a <b>{b}</b>', { a: nameOf(head.debt.debtor), b: nameOf(head.debt.creditor) })} · <span className={TONE[head.tone]} data-tone={head.tone}>{formatMoney(head.debt.amount)}</span></>
              : <span className="inline-flex items-center gap-1.5 text-ink" data-tone="ok"><CircleCheck size={20} aria-hidden />{t('Tutti i saldi tra i membri sono in ordine')}</span>}
            quick={head && head.tone === 'debit' && payTo(head.debt.creditor)
              ? <button className="btn-soft w-full" onClick={() => payPaypal(head.debt)} aria-label={t('Paga {name} con PayPal', { name: nameOf(head.debt.creditor) })}><Wallet size={18} />{t('Paga {name} con PayPal', { name: nameOf(head.debt.creditor) })} · {formatMoney(head.debt.amount)}</button>
              : undefined}
            sub={totalDebts.length > 1 ? <span className="text-muted">{totalDebts.length === 2 ? t('+ 1 altro saldo') : t('+ {n} altri saldi', { n: totalDebts.length - 1 })}</span> : undefined}>
            <DebtList list={totalDebts} actions />
            <p className="mt-3 text-xs text-muted">{t('Calcolato sulle spese pagate da un membro e divise con altri; i trasferimenti tra conti personali di membri diversi contano come rimborsi. Le spese pagate dal «conto condiviso» non generano debiti.')}</p>
          </Panel>
        </MascotPeek>
        <LiquidityPanel />
      </div>
      <div className="mt-3 space-y-3 px-4 pb-3 pt-2">
        <MonthNav />
        <ScopeChips />
      </div>
      <div className="space-y-3 px-4">
        <div className="card p-4">
          <Segmented<CategoryType> value={type} onChange={(ty) => { setType(ty); setOpen(null) }} options={[{ value: 'expense', label: t('Uscite'), color: 'text-exp' }, { value: 'income', label: t('Entrate'), color: 'text-inc' }]} />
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

      </div>
      {pareggia && <SettleSplit debt={pareggia} onClose={() => setPareggia(null)} />}
    </div>
  )
}
