import { useMemo, useState, useSyncExternalStore } from 'react'
import { AlertTriangle, Trash2, Users } from 'lucide-react'
import type { Transaction, TxType } from '../types'
import { useApp, type TxFormState } from '../store/AppProvider'
import { accountById, accountMemberIds, payableAccounts, sortedAccounts, visibleTo } from '../lib/calc'
import { centsToInput, fromLocalInput, toLocalInput } from '../lib/format'
import { nowIso, uid } from '../lib/ids'
import { deleteTransaction, saveTransaction } from '../lib/mutations'
import { Segmented, Sheet } from './ui'
import { ask } from './dialogs'
import { WalletTag } from './WalletBadge'
import { TxFooterActions } from './txActions'
import { AccountRow, CategoryRow, Row, TagsRow, TitleRow, plain } from './formParts'
import { t } from '../i18n'
import { AmountField } from './AmountField'
import { evalAmount } from '../lib/calcExpr'
import { voucherError, voucherUnit } from '../lib/vouchers'
import { getGroups, subscribeGroups } from '../groups/registry'
import { groupSync } from '../groups/sync'
import { buildExpense, memberByEmail, withLog } from '../groups/model'
import { engine } from '../sync/engine'

/** Nuova transazione "normale": uscita, entrata o trasferimento. Le spese condivise hanno un form dedicato (Nuovo split). */
export function TransactionForm({ state, onClose }: { state: TxFormState; onClose: () => void }) {
  const { db, commit, prefs, setPrefs, me, nameOf, openSplit } = useApp()
  const { tx, initial, payeeAccountId, payerId } = state
  const accs = useMemo(() => accountById(db), [db])
  // se si registra un rimborso per un altro membro (`payerId`), in «Da» servono i conti di chi ha pagato
  const payerAccounts = useMemo(
    () => (payerId && payerId !== me?.id
      ? sortedAccounts(db).filter((a) => a.id !== payeeAccountId && (a.id === tx?.accountId || a.id === initial?.accountId || (!a.hidden && !a.splitAccount && accountMemberIds(db, a).includes(payerId))))
      : []),
    [db, payerId, me, payeeAccountId, tx, initial],
  )
  const accounts = useMemo(
    () => sortedAccounts(db).filter((a) => a.id === tx?.accountId || a.id === tx?.toAccountId || a.id === payeeAccountId || payerAccounts.some((p) => p.id === a.id) || (!a.hidden && visibleTo(db, a, me?.id ?? null))),
    [db, tx, me, payeeAccountId, payerAccounts],
  )
  /** i conti da cui si può partire: per un rimborso altrui quelli del pagatore (se ne ha); il conto di chi riceve il pareggio va solo in «A» */
  const fromAccounts = useMemo(
    () => (payerAccounts.length > 0 ? payerAccounts : accounts.filter((a) => a.id !== payeeAccountId)),
    [accounts, payeeAccountId, payerAccounts],
  )
  const seed = { ...initial, ...tx }

  // nelle nuove uscite si propongono solo i conti «disponibili per i pagamenti» (se ce ne sono)
  const spendable = payableAccounts(fromAccounts)
  const startsAsExpense = (seed.type ?? 'expense') === 'expense'
  const defaultList = startsAsExpense ? spendable : fromAccounts
  const defaultAcc = defaultList.find((a) => a.id === prefs.lastAccountId)?.id ?? defaultList[0]?.id ?? ''
  /** conto personale -> quel membro; conto condiviso -> nessun pagatore in particolare */
  const payerFor = (accountId: string) => {
    const a = accs.get(accountId)
    return a && a.members.length === 1 ? a.members[0] : null
  }
  const [type, setType] = useState<TxType>(seed.type ?? 'expense')
  const [amount, setAmount] = useState(seed.amount ? centsToInput(seed.amount) : '')
  const [date, setDate] = useState(toLocalInput(seed.date ?? nowIso()))
  // per una copia o un preferito il conto salvato può non essere più selezionabile (nascosto, non visibile): si usa quello predefinito
  const usable = (id: string | null | undefined) => (id && (tx || accounts.some((a) => a.id === id)) ? id : undefined)
  const startAcc = usable(seed.accountId) ?? defaultAcc
  const [accountId, setAccountId] = useState(startAcc)
  const [toAccountId, setToAccountId] = useState(usable(seed.toAccountId) && usable(seed.toAccountId) !== startAcc ? usable(seed.toAccountId)! : accounts.find((a) => a.id !== startAcc)?.id ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(seed.categoryId ?? null)
  const [title, setTitle] = useState(seed.title ?? '')
  const [note, setNote] = useState(seed.note ?? '')
  const [tags, setTags] = useState<string[]>(seed.tags ?? [])
  const allGroups = useSyncExternalStore(subscribeGroups, getGroups)
  const eligibleGroups = useMemo(
    () => allGroups.filter((g) => !g.pending && !g.archived && !g.closed && !groupSync(g.id).getSnapshot().readOnly),
    [allGroups],
  )
  const [groupId, setGroupId] = useState('')
  const [saving, setSaving] = useState(false)
  const selectedGroup = eligibleGroups.find((g) => g.id === groupId)
  // chi ha pagato non si sceglie qui: segue il conto (personale = il suo proprietario); si conserva se la transazione ne aveva uno
  const keepPayer = seed.paidBy !== undefined && (!!tx || usable(seed.accountId) === seed.accountId)
  const [paidBy, setPaidBy] = useState<string | null>(keepPayer ? seed.paidBy! : payerFor(startAcc))
  const [paidTouched] = useState(keepPayer)
  const [error, setError] = useState('')

  const cents = evalAmount(amount)

  // conti «Buoni pasto» coinvolti (in un trasferimento anche quello di arrivo): l'importo è un multiplo del loro taglio
  const units = [accountId, ...(type === 'transfer' ? [toAccountId] : [])].map((id) => voucherUnit(accs.get(id))).filter((u) => u !== null)
  /** errore sui buoni; una transazione già salvata resta valida se importo e conti non cambiano (il taglio può essere cambiato nel tempo) */
  const checkVouchers = (): string | null => {
    if (!cents || (tx && tx.amount === cents && tx.accountId === accountId && (type !== 'transfer' || tx.toAccountId === toAccountId))) return null
    return units.map((u) => voucherError(cents, u)).find((e) => e) ?? null
  }

  const pickAccount = (id: string) => {
    setAccountId(id)
    if (!paidTouched) setPaidBy(payerFor(id))
    if (id === toAccountId) setToAccountId(accounts.find((a) => a.id !== id)?.id ?? '')
  }
  const changeType = (t: TxType) => {
    setType(t)
    if (t !== 'expense') setGroupId('')
    // passando a «Uscita» in una nuova transazione, un conto non disponibile per i pagamenti cede il posto al primo che lo è
    if (t === 'expense' && !tx && !spendable.some((a) => a.id === accountId) && spendable[0]) pickAccount(spendable[0].id)
    if (t === 'transfer' || (categoryId && db.categories.find((c) => c.id === categoryId)?.type !== t)) setCategoryId(null)
  }

  const save = async () => {
    if (!cents || cents <= 0) return setError(t('Inserisci un importo maggiore di zero.'))
    if (!accountId) return setError(t('Seleziona un conto.'))
    if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) return setError(t('Scegli due conti diversi per il trasferimento.'))
    const voucherErr = checkVouchers()
    if (voucherErr) return setError(voucherErr)
    const txDate = fromLocalInput(date || toLocalInput(nowIso()))
    let groupLink = tx?.group
    if (type === 'expense' && !groupLink && selectedGroup) {
      const gs = groupSync(selectedGroup.id)
      if (!gs.getSnapshot().db) {
        setSaving(true)
        try { await gs.syncNow() } finally { setSaving(false) }
      }
      const snap = gs.getSnapshot()
      if (!snap.db) return setError(t('Impossibile aprire il gruppo selezionato. Riprova quando sei online.'))
      if (snap.readOnly) return setError(t('Questo gruppo è in sola lettura.'))
      const email = engine.getSnapshot().email
      const gMe = (email ? memberByEmail(snap.db, email) : null) ?? snap.db.members.find((m) => m.active)
      const participants = snap.db.members.filter((m) => m.active).map((m) => m.id)
      if (!gMe || participants.length === 0) return setError(t('Nessun membro attivo nel gruppo selezionato.'))
      const groupTxId = uid()
      const txTitle = title.trim() || db.categories.find((c) => c.id === categoryId)?.name || t('Transazione')
      const gTx = buildExpense({
        id: groupTxId,
        title: txTitle,
        amount: cents,
        date: txDate,
        payers: [{ member: gMe.id, amount: cents }],
        participants,
        splitMode: 'equal',
        splitValues: null,
        by: gMe.id,
      })
      gs.commit((d) => withLog(d, { ...d, transactions: [...d.transactions, gTx] }, gMe.id))
      groupLink = { id: selectedGroup.id, name: snap.db.family.name || selectedGroup.name, tx: groupTxId }
    }
    const next: Transaction = {
      id: tx?.id ?? uid(), type, amount: cents, date: txDate, accountId,
      toAccountId: type === 'transfer' ? toAccountId : null, categoryId: type === 'transfer' ? null : categoryId,
      title: title.trim(), note: note.trim(), paidBy: type === 'transfer' ? payerFor(accountId) : paidBy,
      participants: [], splitMode: 'equal', splitValues: null, payments: null, tags,
      ...(groupLink ? { group: groupLink } : {}),
      by: me?.id ?? null, createdAt: tx?.createdAt ?? nowIso(), updatedAt: nowIso(),
    }
    commit((d) => saveTransaction(d, next))
    setPrefs({ lastAccountId: accountId })
    onClose()
  }

  const remove = async () => {
    if (!tx) return
    if (await ask({ title: t('Eliminare la transazione?'), message: t('I saldi verranno ricalcolati.'), ok: t('Elimina'), danger: true })) {
      commit((d) => deleteTransaction(d, tx.id))
      onClose()
    }
  }

  /** Trasforma la spesa in uno split portando con sé quello che hai già modificato (senza salvare nulla). */
  const toSplit = () => {
    if (!tx) return
    const voucherErr = checkVouchers()
    if (voucherErr) return setError(voucherErr)
    openSplit({ tx: {
      ...tx, amount: cents && cents > 0 ? cents : tx.amount, date: fromLocalInput(date || toLocalInput(tx.date)), accountId, categoryId,
      title: title.trim(), note: note.trim(), tags, paidBy,
    } })
  }

  const available = (skip?: string, list = fromAccounts) => (type === 'expense' ? payableAccounts(list, accountId) : list).filter((a) => a.id !== skip)

  return (
    <Sheet open onClose={onClose} title={tx ? t('Modifica transazione') : t('Nuova transazione')} onSave={save}
      footer={tx ? (
        <div className="flex gap-2">
          <button className="btn-danger" onClick={remove} aria-label={t('Elimina')}><Trash2 size={18} /></button>
          <TxFooterActions tx={tx} />
        </div>
      ) : undefined}>
      {tx?.pending && (
        <p className="mb-3 flex gap-2 rounded-xl bg-warn/15 p-3 text-sm text-warn" data-testid="pending-banner">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          {tx.pending === 'complete' ? t('Importata da Apple Wallet: la carta non è ancora associata a un conto. Scegli il conto e la categoria e salva (oppure associa la carta da Impostazioni → Apple Wallet).') : t('Importata da Apple Wallet: controlla i dati, scegli la categoria e salva per approvarla.')}
        </p>
      )}
      <Segmented<TxType> value={type} onChange={changeType} options={[
        { value: 'expense', label: t('Uscita'), color: 'text-exp' }, { value: 'income', label: t('Entrata'), color: 'text-inc' }, { value: 'transfer', label: t('Trasferimento'), color: 'text-trf' },
      ]} />

      {/* con le frecce dei buoni si lascia spazio all'etichetta di Wallet */}
      <div className={`relative my-4 form-group p-4 text-center ${units.length ? 'has-[[data-testid=wallet-tag]]:pt-11' : ''}`}>
        <WalletTag tx={tx} />
        <AmountField value={amount} onChange={(v) => { setAmount(v); setError('') }} autoFocus={!tx} hint={t('Importo in euro')} voucher={units[0] ?? null}
          className={type === 'expense' ? 'text-exp' : type === 'income' ? 'text-inc' : 'text-trf'} />
      </div>

      <div className="form-list">
        <Row label={t('Data')}><input type="datetime-local" className={plain} value={date} onChange={(e) => setDate(e.target.value)} /></Row>
        {type !== 'transfer' && <CategoryRow type={type} value={categoryId} onChange={setCategoryId} />}
        {accounts.length === 0 ? (
          <p className="my-3 rounded-xl bg-exp/10 p-3 text-sm text-exp">{t('Nessun conto visibile: crea o mostra un conto dalla sezione Conti.')}</p>
        ) : type === 'transfer' ? (
          <>
            <AccountRow label={t('Da')} testId="tx-account-from" accounts={available()} value={accountId} onChange={pickAccount} nameOf={nameOf} />
            <AccountRow label="A" testId="tx-account-to" accounts={available(accountId, accounts)} value={toAccountId} onChange={setToAccountId} nameOf={nameOf} />
          </>
        ) : (
          <AccountRow label={t('Conto')} testId="tx-account" accounts={available()} value={accountId} onChange={pickAccount} nameOf={nameOf} />
        )}
        <TitleRow value={title} onChange={setTitle} placeholder={type === 'transfer' ? t('Es. Quota mensile') : t('Es. Spesa settimanale')} />
        <Row label={t('Note')}><textarea className={`${plain} resize-none`} rows={1} value={note} onChange={(e) => setNote(e.target.value)} /></Row>
        <TagsRow value={tags} onChange={setTags} />
        {type === 'expense' && (tx?.group || eligibleGroups.length > 0) && (
          <Row label={t('Gruppo')}>
            {tx?.group ? (
              <span className="flex items-center gap-1.5 text-sm font-medium text-ink" data-testid="tx-group-linked">
                <Users size={15} className="shrink-0 text-brand" />
                <span className="truncate">{tx.group.name}</span>
              </span>
            ) : (
              <select className={plain} data-testid="tx-group" value={groupId} disabled={saving} onChange={(e) => { setGroupId(e.target.value); setError('') }}>
                <option value="">{t('Nessuno')}</option>
                {eligibleGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            )}
          </Row>
        )}
      </div>

      {type === 'expense' && !tx?.group && selectedGroup && (
        <p className="mt-2 text-xs text-muted" data-testid="tx-group-hint">
          {t('Verrà riportata automaticamente anche in «{name}» (divisa in parti uguali).', { name: selectedGroup.name })}
        </p>
      )}

      {tx && type === 'expense' && (
        <button type="button" className="btn-soft mt-4 w-full" onClick={toSplit}><Users size={18} />{t('Dividi questa spesa')}</button>
      )}

      {error && <p className="mt-3 text-sm font-medium text-exp">{error}</p>}
    </Sheet>
  )
}
