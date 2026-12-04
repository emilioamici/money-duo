import { useMemo, useState } from 'react'
import { Camera, Link2, MessageCircle, Send, Trash2, X } from 'lucide-react'
import type { Db, GroupComment, Member, Transaction } from '../../types'
import { useApp } from '../../store/AppProvider'
import { payableAccounts, sortedAccounts, visibleTo } from '../../lib/calc'
import { centsToInput, formatMoney, fromLocalInput, parseAmount, toLocalInput } from '../../lib/format'
import { dateTimeLabel } from '../../lib/format'
import { nowIso, uid } from '../../lib/ids'
import { saveTransaction } from '../../lib/mutations'
import { buildExpense, type ExpenseInput } from '../../groups/model'
import { GROUP_CATEGORIES } from '../../groups/categories'
import { shrinkToReceipt } from '../../lib/groupIcon'
import { SplitEditor, resolveSplit, equalPrefill, type SplitState } from '../SplitEditor'
import { Field, Sheet } from '../ui'
import { SelectField, accountLabel } from '../formParts'
import { ask } from '../dialogs'
import { t } from '../../i18n'

/**
 * Nuova spesa (o modifica) in un gruppo. Chi ha anche una famiglia in Money Duo può registrarla sul proprio conto
 * oppure partire da una spesa già presente sui suoi conti: nel gruppo la spesa si divide, sul conto resta l'importo che ha pagato.
 */
export function GroupExpenseForm({ groupId, groupName, db, me, tx, onSave, onDelete, onClose, onComment, onDeleteComment }: {
  groupId: string; groupName: string; db: Db; me: Member; tx?: Transaction
  /** commenti sulla spesa (solo in modifica) */
  onComment?: (text: string) => void
  onDeleteComment?: (id: string) => void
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
  const [categoryId, setCategoryId] = useState<string | null>(tx?.categoryId ?? null)
  const [receipt, setReceipt] = useState<string | null>(tx?.receipt ?? null)
  const [viewing, setViewing] = useState(false)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const pickReceipt = async (f: File | undefined) => {
    if (!f) return
    const d = await shrinkToReceipt(f)
    if (d) { setReceipt(d); setError('') } else setError(t('Non riesco a usare questa foto: prova con un\'altra.'))
  }
  const comments: GroupComment[] = tx ? (db.group?.comments ?? []).filter((c) => c.tx === tx.id) : []
  const sendComment = () => { const x = comment.trim(); if (x && onComment) { onComment(x.slice(0, 500)); setComment('') } }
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
    const input: ExpenseInput = { id, title, amount: cents, date: fromLocalInput(date), payers: [{ member: payer, amount: cents }], participants: sp.participants, splitMode: sp.splitMode, splitValues: sp.splitValues, by: me.id, categoryId, receipt }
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
      <Field label={t('Categoria')}>
        <div className="flex flex-wrap gap-2" data-testid="gx-category">
          {GROUP_CATEGORIES.map((c) => <button key={c.id} type="button" aria-pressed={categoryId === c.id} data-testid={'gx-cat-' + c.id} onClick={() => setCategoryId(categoryId === c.id ? null : c.id)} className={`chip ${categoryId === c.id ? 'chip-on' : ''}`}><c.icon size={14} />{c.label()}</button>)}
        </div>
      </Field>
      <Field label={t('Scontrino')} hint={t('Una foto dello scontrino, visibile a tutte le persone del gruppo.')}>
        <div className="flex items-center gap-3">
          {receipt && <button type="button" aria-label={t('Vedi lo scontrino')} data-testid="gx-receipt-thumb" onClick={() => setViewing(true)}><img src={receipt} alt="" className="h-14 w-14 rounded-xl object-cover" /></button>}
          <label className="btn-soft cursor-pointer text-sm"><Camera size={16} />{receipt ? t('Cambia foto') : t('Aggiungi una foto')}
            <input type="file" accept="image/*" className="sr-only" data-testid="gx-receipt-input" onChange={(e) => { void pickReceipt(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {receipt && <button type="button" className="btn-soft text-sm" data-testid="gx-receipt-remove" onClick={() => setReceipt(null)}>{t('Togli la foto')}</button>}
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
      {tx && onComment && (
        <section className="mb-4 rounded-2xl border border-line p-3" data-testid="gx-comments">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><MessageCircle size={16} className="text-brand" />{t('Commenti')}</p>
          {comments.length === 0 ? <p className="mb-2 text-xs text-muted">{t('Nessun commento: usali per ricordare a chi serve o a cosa si riferisce questa spesa.')}</p> : (
            <ul className="mb-2 space-y-2">
              {comments.map((c) => (
                <li key={c.id} className="rounded-xl bg-bg px-3 py-2 text-sm" data-testid="gx-comment">
                  <p className="flex items-center justify-between gap-2 text-xs text-muted"><span>{db.members.find((m) => m.id === c.by)?.name ?? '?'} · {dateTimeLabel(c.at)}</span>{c.by === me.id && onDeleteComment && <button type="button" aria-label={t('Elimina il commento')} data-testid="gx-comment-del" onClick={() => onDeleteComment(c.id)}><X size={14} /></button>}</p>
                  <p className="whitespace-pre-wrap break-words">{c.text}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <input className="input flex-1" data-testid="gx-comment-input" maxLength={500} placeholder={t('Scrivi un commento')} value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); sendComment() } }} />
            <button type="button" className="btn-soft" aria-label={t('Invia')} data-testid="gx-comment-send" disabled={!comment.trim()} onClick={sendComment}><Send size={16} /></button>
          </div>
        </section>
      )}
      {error && <p className="mb-2 text-sm font-medium text-exp" data-testid="gx-error">{error}</p>}

      {viewing && receipt && (
        <Sheet open onClose={() => setViewing(false)} title={t('Scontrino')}><img src={receipt} alt={t('Scontrino')} className="mx-auto max-h-[70dvh] w-full rounded-xl object-contain" data-testid="gx-receipt-full" /></Sheet>
      )}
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
