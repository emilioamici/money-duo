import { useMemo, useState, useSyncExternalStore } from 'react'
import { CircleCheck, Handshake, Wallet } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { debtTone, headlineDebt, familyBalances, sortedAccounts, splitAccountOf, type Debt } from '../lib/calc'
import { formatMoney } from '../lib/format'
import { paypalPageUrl } from '../lib/paypal'
import { familyGroupRows, totalsWithFamily, type GroupDebtRow } from '../groups/model'
import { getGroups, subscribeGroups } from '../groups/registry'
import { Panel } from './Panel'
import { SettleSplit } from './SettleSplit'
import { MascotImg } from './Mascots'
import { t } from '../i18n'
import { tb } from '../i18n/rich'

const TONE = { credit: 'text-inc', debit: 'text-exp', neutral: 'text-ink' } as const

/** Saldi tra i membri della famiglia (chi deve cosa a chi), con Rimborsa, Pareggia Split e PayPal. Sta in cima alla scheda Gruppi. */
export function MemberBalances() {
  const { db, nameOf, openTx, me } = useApp()
  const [pareggia, setPareggia] = useState<{ debt: Debt; groups: GroupDebtRow[] } | null>(null)
  const totalDebts = useMemo(() => familyBalances(db, db.transactions), [db])
  const groups = useSyncExternalStore(subscribeGroups, getGroups)
  const groupRows = useMemo(() => familyGroupRows(groups, db.members, me?.id), [groups, db.members, me?.id])
  // il riepilogo in alto è il totale con la persona: saldo di famiglia + tutti i gruppi
  const totals = useMemo(() => totalsWithFamily(totalDebts, groupRows, me?.id), [totalDebts, groupRows, me?.id])
  const head = groupRows.length && totals.length ? { debt: totals[0], tone: debtTone(totals[0], me?.id) } : headlineDebt(totalDebts, me?.id)
  const others = Math.max(totalDebts.length, totals.length) - 1

  /**
   * Il pareggio è un trasferimento dal conto che sceglie chi paga (proposto il suo primo conto personale) verso il Conto Split
   * di chi riceve: chi paga non sa su quale conto arrivano i soldi, sarà chi riceve a cambiarlo con quello effettivo.
   * Se chi riceve non ha un Conto Split si propone il suo primo conto personale.
   */
  const settle = (d: Debt) => {
    const accs = sortedAccounts(db).filter((a) => !a.hidden && !a.splitAccount)
    const personal = (id: string) => accs.find((a) => a.members.length === 1 && a.members[0] === id) ?? accs.find((a) => a.members.includes(id))
    const to = splitAccountOf(db, d.creditor) ?? personal(d.creditor)
    openTx({ initial: { type: 'transfer', amount: d.amount, title: t('Rimborso spese'), accountId: personal(d.debtor)?.id, toAccountId: to?.id ?? null }, payeeAccountId: to?.id, payerId: d.debtor })
  }

  const payTo = (id: string) => db.members.find((m) => m.id === id)?.paypal ?? null
  /** apre PayPal.Me con l'importo e, qui nell'app, il rimborso già compilato da salvare */
  const payPaypal = (d: Debt) => {
    const handle = payTo(d.creditor)
    if (!handle) return
    window.open(paypalPageUrl(handle, d.amount), '_blank', 'noopener')
    settle(d)
  }

  /** i gruppi in cui devo soldi a questa persona (si pareggiano insieme al saldo di famiglia) */
  const owedInGroups = (creditor: string) => groupRows.filter((r) => r.member.id === creditor && r.amount < 0)
  const DebtList = ({ list, actions }: { list: Debt[]; actions?: boolean }) =>
    list.length === 0 ? <p className="flex items-center gap-1.5 py-2 text-sm text-muted"><CircleCheck size={16} aria-hidden />{t('Siete in pari')}</p> : (
      <ul className="space-y-2">
        {[...list].sort((a, b) => Number(b.debtor === me?.id || b.creditor === me?.id) - Number(a.debtor === me?.id || a.creditor === me?.id)).map((d) => (
          <li key={d.debtor + d.creditor} className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2 text-sm">
            <span>{tb('<b>{a}</b> deve a <b>{b}</b>', { a: nameOf(d.debtor), b: nameOf(d.creditor) })}</span>
            <span className="flex items-center gap-2">
              <b className={`tabular-nums ${TONE[debtTone(d, me?.id)]}`}>{formatMoney(d.amount)}</b>
              {actions && d.debtor === me?.id && <button className="btn-soft !px-2.5 !py-1 !text-xs" data-testid="pareggia-split" onClick={() => setPareggia({ debt: d, groups: owedInGroups(d.creditor) })}>{t('Pareggia Split')}</button>}
              {actions && <button className="btn-soft !px-2.5 !py-1 !text-xs" onClick={() => settle(d)}>{t('Rimborsa')}</button>}
              {actions && d.debtor === me?.id && payTo(d.creditor) && <button className="btn-soft !px-2.5 !py-1 !text-xs !text-trf" onClick={() => payPaypal(d)} aria-label={t('Paga {name} con PayPal', { name: nameOf(d.creditor) })}>{t('PayPal')}</button>}
            </span>
          </li>
        ))}
      </ul>
    )

  return (
    <>
      <Panel id="debts" label={t('Saldi tra i membri')} icon={<Handshake size={22} />}
        headline={head
          ? <>{tb('<b>{a}</b> deve a <b>{b}</b>', { a: nameOf(head.debt.debtor), b: nameOf(head.debt.creditor) })} · <span className={TONE[head.tone]} data-tone={head.tone}>{formatMoney(head.debt.amount)}</span></>
          : <span className="inline-flex items-center gap-1.5 text-ink" data-tone="ok"><CircleCheck size={20} aria-hidden />{t('Tutti i saldi tra i membri sono in ordine')}</span>}
        quick={head && head.tone === 'debit' && payTo(head.debt.creditor)
          ? <button className="btn-soft w-full" onClick={() => payPaypal(head.debt)} aria-label={t('Paga {name} con PayPal', { name: nameOf(head.debt.creditor) })}><Wallet size={18} />{t('Paga {name} con PayPal', { name: nameOf(head.debt.creditor) })} · {formatMoney(head.debt.amount)}</button>
          // conti saldati: è il momento in cui festeggiano i due gattini (HIG Branding: il marchio solo dove aggiunge qualcosa)
          : !head ? <div className="flex justify-center" data-testid="debts-settled-mascot"><MascotImg kind="party" className="h-24 w-auto" /></div> : undefined}
        sub={others > 0 ? <span className="text-muted">{others === 1 ? t('+ 1 altro saldo') : t('+ {n} altri saldi', { n: others })}</span> : undefined}>
        <DebtList list={totalDebts} actions />
        {groupRows.length > 0 && (
          <ul className="mt-2 space-y-2" data-testid="debts-groups">
            {groupRows.map((r) => {
              const mine = r.amount < 0
              const d: Debt = { debtor: mine ? me!.id : r.member.id, creditor: mine ? r.member.id : me!.id, amount: Math.abs(r.amount) }
              return (
                <li key={r.groupId + r.member.id} className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2 text-sm" data-testid="debts-group-row">
                  <span className="min-w-0">
                    <span className="block">{tb('<b>{a}</b> deve a <b>{b}</b>', { a: nameOf(d.debtor), b: nameOf(d.creditor) })}</span>
                    <span className="block truncate text-xs text-muted">{r.group}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <b className={`tabular-nums ${TONE[debtTone(d, me?.id)]}`}>{formatMoney(d.amount)}</b>
                    {mine && !totalDebts.some((x) => x.debtor === me!.id && x.creditor === d.creditor) && groupRows.find((x) => x.member.id === d.creditor && x.amount < 0) === r && <button className="btn-soft !px-2.5 !py-1 !text-xs" data-testid="pareggia-split-groups" onClick={() => setPareggia({ debt: { debtor: me!.id, creditor: d.creditor, amount: 0 }, groups: owedInGroups(d.creditor) })}>{t('Pareggia Split')}</button>}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">{t('Calcolato sulle spese pagate da un membro e divise con altri; i trasferimenti tra conti personali di membri diversi contano come rimborsi. Le spese pagate dal «conto condiviso» non generano debiti.')}</p>
      </Panel>
      {pareggia && <SettleSplit debt={pareggia.debt} groups={pareggia.groups} onClose={() => setPareggia(null)} />}
    </>
  )
}
