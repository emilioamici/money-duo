import { useMemo, useState } from 'react'
import { Link2, Trash2 } from 'lucide-react'
import type { Db, Member, Transaction } from '../../types'
import { useApp } from '../../store/AppProvider'
import { payableAccounts, sortedAccounts, visibleTo } from '../../lib/calc'
import { centsToInput, formatMoney, fromLocalInput, parseAmount, toLocalInput } from '../../lib/format'
import { dateTimeLabel } from '../../lib/format'
import { nowIso, uid } from '../../lib/ids'
import { saveTransaction } from '../../lib/mutations'
import { buildExpense, type ExpenseInput } from '../../groups/model'
import { SplitEditor, resolveSplit, equalPrefill, type SplitState } from '../SplitEditor'
import { Field, Sheet } from '../ui'
import { SelectField, accountLabel } from '../formParts'
import { ask } from '../dialogs'
import { t } from '../../i18n'

/**
 * Nuova spesa (o modifica) in un gruppo. Chi ha anche una famiglia in Money Duo può registrarla sul proprio conto
 * oppure partire da una spesa già presente sui suoi conti: nel gruppo la spesa si divide, sul conto resta l'importo che ha pagato.
 */
export function GroupExpenseForm({ groupId, groupName, db, me, tx, onSave, onDelete, onClose }: {
  groupId: string; groupName: string; db: Db; me: Member; tx?: Transaction
  onSave: (t: Transaction) => void
  onDelete?: () => void
  onClose: () => void
}) {
  const family = useApp()
  const hasFamily = !!family.sync.fileId && !!family.me
  const people = useMemo(() => db.members.filter((m) => m.active || (tx && (tx.participants.includes(m.id) || tx.paidBy === m.id))), [db.members, tx])
  const [title, setTitle] = useState(tx?.title ?? '')
  const [amount, setAmount] = useState(tx ? centsToInput(tx.amount) : '')
  const [date, setDate] = useState(toLocalInput(tx?.date ?? nowIso()))
  const [payer, setPayer] = useState(tx?.paidBy ?? me.id)
  const [split, setSplit] = useState<SplitState>(() => {
    if (tx) {
      const mode = tx.splitMode ?? 'equal'
      return { mode, participants: tx.participants, vals: mode === 'equal' || !tx.splitValues ? {} : Object.fromEntries(Object.entries(tx.splitValues).map(([k, v]) => [k, mode === 'percent' ? String(v / 100) : centsToInput(v)])) }
    }
    return { mode: 'equal', participants: db.members.filter((m) => m.active).map((m) => m.id), vals: {} }
  })
  const [error, setError] = useState('')
  // spesa sul mio conto (solo con la famiglia): nuova, oppure una già presente che porto nel gruppo
  const myAccounts = useMemo(() => payableAccounts(sortedAccounts(family.db).filter((a) => !a.hidden && !a.splitAccount && visibleTo(family.db, a, family.me?.id ?? null))), [family.db, family.me])
  const [onMyAccount, setOnMyAccount] = useState(false)
  const [accountId, setAccountId] = useState(myAccounts[0]?.id ?? '')
  const [linked, setLinked] = useState<Transaction | null>(null)
  const [picking, setPicking] = useState(false)
  const cents = parseAmount(amount)
  const canLink = hasFamily && !tx && payer === me.id

  const recent = useMemo(() => family.db.transactions
    .filter((x) => x.type === 'expense' && !x.group && !x.pending && visibleTo(family.db, family.db.accounts.find((a) => a.id === x.accountId) ?? ({ members: [] } as never), family.me?.id ?? null))
    .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 40), [family.db, family.me])

  const pick = (x: Transaction) => {
    setLinked(x); setPicking(false); setOnMyAccount(false); setTitle(x.title || ''); setAmount(centsToInput(x.amount)); setDate(toLocalInput(x.date)); setPayer(me.id)
    setSplit((s) => ({ ...s, vals: equalPrefill(s.mode, s.participants, x.amount) }))
  }

  const save = () => {
    if (!title.trim()) return setError(t('Dai un titolo alla spesa.'))
    if (!cents || cents <= 0) return setError(t('Inserisci un importo maggiore di zero.'))
    const sp = resolveSplit(split, cents, people.map((m) => m.id))
    if (typeof sp === 'string') return setError(sp)
    const id = tx?.id ?? uid()
    const input: ExpenseInput = { id, title, amount: cents, date: fromLocalInput(date), payers: [{ member: payer, amount: cents }], participants: sp.participants, splitMode: sp.splitMode, splitValues: sp.splitValues, by: me.id }
    const built = buildExpense(input)
    onSave(tx ? { ...built, createdAt: tx.createdAt, note: tx.note } : built)
    // sul conto di chi ha anche la famiglia: spesa nuova, oppure quella scelta viene collegata al gruppo
    if (canLink && payer === me.id && family.me) {
      const link = { id: groupId, name: groupName, tx: id }
      if (linked) family.commit((d) => ({ ...d, transactions: d.transactions.map((x) => (x.id === linked.id ? { ...x, group: link, updatedAt: nowIso() } : x)) }))
      else if (onMyAccount && accountId) {
        const acc = family.db.accounts.find((a) => a.id === accountId)
        const now = nowIso()
        family.commit((d) => saveTransaction(d, {
          id: uid(), type: 'expense', amount: cents, date: fromLocalInput(date), accountId, toAccountId: null, categoryId: null, title: title.trim(), note: '',
          paidBy: acc && acc.members.length === 1 ? acc.members[0] : null, participants: [], splitMode: 'equal', splitValues: null, payments: null, tags: [], group: link, by: family.me!.id, createdAt: now, updatedAt: now,
        }))
      }
    }
    onClose()
  }

  const remove = async () => { if (onDelete && (await ask({ title: t('Eliminare la spesa?'), message: t('Sparisce per tutte le persone del gruppo.'), ok: t('Elimina'), danger: true }))) { onDelete(); onClose() } }

  return (
    <Sheet open onClose={onClose} title={tx ? t('Modifica spesa') : t('Nuova spesa')} footer={
      <div className="flex gap-2">
        {tx && onDelete && <button className="btn-danger" aria-label={t('Elimina')} onClick={() => void remove()}><Trash2 size={18} /></button>}
        <button className="btn-primary flex-1" data-testid="gx-save" onClick={save}>{t('Salva')}</button>
      </div>}>
      <div className="relative my-3 rounded-2xl bg-bg p-4 text-center">
        <input inputMode="decimal" autoFocus={!tx} placeholder={t('0,00')} value={amount} data-testid="gx-amount" onChange={(e) => { setAmount(e.target.value); setError('') }} className="w-full bg-transparent text-center text-4xl font-bold text-exp outline-none placeholder:text-line" />
        <span className="text-xs text-muted">{t('Importo in euro')}</span>
      </div>
      <Field label={t('Titolo')}><input className="input" data-testid="gx-title" placeholder={t('Es. Cena al ristorante')} value={title} onChange={(e) => { setTitle(e.target.value); setError('') }} /></Field>
      <Field label={t('Data')}><input type="datetime-local" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Field label={t('Pagata da')}>
        <div className="flex flex-wrap gap-2" data-testid="gx-payer">
          {people.map((m) => <button key={m.id} type="button" aria-pressed={payer === m.id} onClick={() => setPayer(m.id)} className={`chip ${payer === m.id ? 'chip-on' : ''}`}>{m.id === me.id ? t('Io') : m.name}</button>)}
        </div>
      </Field>
      <div className="mb-4"><SplitEditor state={split} onChange={(s) => { setSplit(s); setError('') }} members={people} chipMembers={people} cents={cents} payerIds={[payer]} /></div>

      {canLink && (
        <div className="mb-4 space-y-2 rounded-2xl border border-line p-3" data-testid="gx-family">
          <p className="flex items-center gap-2 text-sm font-semibold"><Link2 size={16} className="text-brand" />{t('Dai tuoi conti')}</p>
          {linked ? (
            <p className="text-sm" data-testid="gx-linked">{t('Collegata alla tua spesa «{title}» ({amount}): resta sul tuo conto e la dividi qui con gli altri.', { title: linked.title || t('Uscita'), amount: formatMoney(linked.amount) })}</p>
          ) : (
            <>
              <button type="button" role="switch" aria-checked={onMyAccount} data-testid="gx-on-account" className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setOnMyAccount((v) => !v)}>
                <span className="text-sm">{t('Registrala anche sul mio conto')}</span>
                <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${onMyAccount ? 'bg-brand' : 'bg-line'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all ${onMyAccount ? 'left-[22px]' : 'left-0.5'}`} /></span>
              </button>
              {onMyAccount && <SelectField ariaLabel={t('Conto da cui hai pagato')} value={accountId} onChange={setAccountId} className="input" options={myAccounts.map((a) => ({ value: a.id, label: accountLabel(a, family.nameOf) }))} />}
              <button type="button" className="btn-soft w-full !text-sm" data-testid="gx-pick" onClick={() => setPicking(true)}>{t('Scegli da una spesa dei miei conti')}</button>
            </>
          )}
          {linked && <button type="button" className="btn-ghost w-full !text-xs" onClick={() => setLinked(null)}>{t('Scollega')}</button>}
        </div>
      )}
      {error && <p className="mb-2 text-sm font-medium text-exp" data-testid="gx-error">{error}</p>}

      {picking && (
        <Sheet open onClose={() => setPicking(false)} title={t('Scegli una tua spesa')}>
          {recent.length === 0 ? <p className="py-6 text-center text-sm text-muted">{t('Non ci sono spese recenti sui tuoi conti.')}</p> : (
            <ul className="divide-y divide-line/60" data-testid="gx-recent">
              {recent.map((x) => (
                <li key={x.id}>
                  <button className="flex w-full items-center gap-3 py-3 text-left" data-testid="gx-recent-row" onClick={() => pick(x)}>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{x.title || t('Uscita')}</span><span className="block text-xs text-muted">{dateTimeLabel(x.date)}</span></span>
                    <span className="font-bold tabular-nums text-exp">−{formatMoney(x.amount)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}
    </Sheet>
  )
}
