import type { Transaction } from '../types'
import { useApp } from '../store/AppProvider'
import { accountById, categoryById, involvedAccountIds, isSplit, settlementSide, txPayerIds, visibleTo } from '../lib/calc'
import { formatMoney, timeLabel } from '../lib/format'
import { useMemo } from 'react'
import { t } from '../i18n'
import { AlertTriangle, ArrowLeftRight, Check, Copy, Handshake, Pencil, Trash2 } from 'lucide-react'
import { deleteTransaction, saveTransaction } from '../lib/mutations'
import { approveTransaction } from '../lib/wallet'
import { nowIso } from '../lib/ids'
import { useTxActions } from './txActions'
import { SwipeRow } from './SwipeRow'
import { WalletMark } from './WalletBadge'
import { showUndo } from './UndoToast'
import { AccountBadge } from './AccountBadge'
import { hasAccountIcon } from '../lib/accountIcon'

/**
 * Riga della lista: scorrendola verso sinistra compaiono «Modifica», «Copia» ed «Elimina».
 * Con `onPick` è una riga da scegliere (per esempio per associarla a un esercente): un tocco la sceglie e non ha azioni.
 */
export function TransactionRow({ tx, onPick, pickDisabled }: { tx: Transaction; onPick?: (tx: Transaction) => void; pickDisabled?: boolean }) {
  const { db, nameOf, openTx, me, commit } = useApp()
  const { copy } = useTxActions()
  const remove = () => {
    const prev = tx
    commit((d) => deleteTransaction(d, tx.id))
    showUndo(t('Transazione eliminata'), () => commit((d) => saveTransaction(d, prev)))
  }
  const approve = () => {
    const prev = tx
    commit((d) => approveTransaction(d, tx.id, nowIso()))
    showUndo(t('Transazione approvata'), () => commit((d) => saveTransaction(d, prev)))
  }
  const accs = useMemo(() => accountById(db), [db])
  const cats = useMemo(() => categoryById(db), [db])
  const cat = tx.categoryId ? cats.get(tx.categoryId) : undefined
  const parent = cat?.parentId ? cats.get(cat.parentId) : undefined
  const from = accs.get(tx.accountId)
  const payerIds = txPayerIds(tx)
  const extraAccounts = tx.type === 'expense' ? involvedAccountIds(tx).length - 1 : 0
  const to = tx.toAccountId ? accs.get(tx.toAccountId) : undefined

  const title = tx.title || (tx.type === 'transfer' ? t('Trasferimento') : cat?.name ?? (tx.type === 'income' ? t('Entrata') : t('Uscita')))
  const accName = (a?: typeof from) => (!a ? '?' : visibleTo(db, a, me?.id ?? null) ? a.name : t('Conto privato'))
  // con un logo o un'icona scelti, al posto del nome del conto c'è il suo badge (il nome resta come etichetta per chi legge lo schermo)
  const accLabel = (a?: typeof from) => (a && visibleTo(db, a, me?.id ?? null) && hasAccountIcon(a) ? <AccountBadge account={a} size={18} /> : accName(a))
  const badge = isSplit(tx)
    ? `${t('Split')} · ${tx.participants.length}${payerIds.length ? ` · ${payerIds.map(nameOf).join(' + ')}` : ''}`
    : tx.type !== 'transfer' && tx.paidBy && !(from?.members.length === 1 && from.members[0] === tx.paidBy) ? t('Pagato da {name}', { name: nameOf(tx.paidBy) }) : ''
  // un pareggio tra membri: per chi paga è un'uscita, per chi riceve un'entrata
  const side = settlementSide(accs, tx, me?.id ?? null)
  const shownType = side === 'out' ? 'expense' : side === 'in' ? 'income' : tx.type
  const color = shownType === 'income' ? 'text-inc' : shownType === 'expense' ? 'text-exp' : 'text-trf'

  const content = (
    <>
      {/* colonna sinistra: categoria principale e sottocategoria su due righe, come nei registri dei conti */}
      <span className="w-[5.5rem] shrink-0 text-[13px] leading-tight text-muted" data-testid="tx-cat">
        {side
          ? <span className={`flex items-center gap-1 ${color}`} data-testid="tx-settle-side"><Handshake size={14} />{t('Pareggio')}</span>
          : tx.type === 'transfer'
          ? <span className="flex items-center gap-1 text-trf"><ArrowLeftRight size={14} />{t('Giroconto')}</span>
          : cat
            ? <><span className="block truncate">{parent?.name ?? cat.name}</span>{parent && <span className="block truncate">{cat.name}</span>}</>
            : <span className="block">{t('Senza categoria')}</span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[15px] font-semibold leading-tight">
          {tx.pending && <AlertTriangle size={15} className="shrink-0 text-warn" aria-label={t(tx.pending === 'complete' ? 'Da completare' : 'Da approvare')} />}
          <span className="truncate">{title}</span>
        </span>
        <span className="block truncate text-xs text-muted">{timeLabel(tx.date)} · {tx.type === 'transfer'
          ? <span className="inline-flex items-center gap-1 align-middle">{accLabel(from)} → {accLabel(to)}</span>
          : <span className="inline-flex items-center gap-1 align-middle">{accLabel(from)}{extraAccounts > 0 && ` +${extraAccounts}`}</span>}</span>
        {tx.pending && <span data-testid="pending-chip" className="mt-0.5 inline-block rounded-lg bg-warn/20 px-2 py-0.5 text-[11px] font-bold leading-tight text-warn">{t(tx.pending === 'complete' ? 'Da completare' : 'Da approvare')}</span>}
      </span>
      <span className="flex max-w-[52%] shrink-0 flex-col items-end gap-1">
        {/* in alto a destra, sopra l'importo: badge dello split, tag e simbolo di Wallet (se c'è) */}
        <span className="flex items-start justify-end gap-1 empty:hidden" data-testid="tx-badges">
          <span className="flex min-w-0 flex-wrap items-center justify-end gap-1 empty:hidden">
            {tx.group && <span data-testid="group-chip" className="inline-block rounded-lg bg-trf/15 px-2 py-0.5 text-[10px] font-semibold leading-tight text-trf">{tx.group.name}</span>}
          {badge && <span className="inline-block rounded-lg bg-brand/10 px-2 py-0.5 text-[10px] font-semibold leading-tight text-brand">{badge}</span>}
            {(tx.tags ?? []).map((g) => <span key={g} className="inline-block rounded-full bg-line/70 px-2 py-0.5 text-[10px] font-medium text-muted">#{g}</span>)}
          </span>
          {/* il simbolo di Wallet sta sempre all'estrema destra */}
          <WalletMark tx={tx} />
        </span>
        <span className={`text-[15px] font-semibold tabular-nums ${color}`}>{shownType === 'expense' ? '−' : shownType === 'income' ? '+' : ''}{formatMoney(tx.amount)}</span>
      </span>
    </>
  )
  if (onPick) {
    return (
      <button type="button" data-testid="pick-row" disabled={pickDisabled} onClick={() => onPick(tx)}
        className={`flex w-full items-center gap-3 px-4 py-2 text-left transition state-layer disabled:opacity-40 ${tx.pending ? 'bg-warn/10' : ''}`}>
        {content}
      </button>
    )
  }
  return (
    <SwipeRow testId="tx-row" onTap={() => openTx({ tx })} buttonClass={`flex w-full items-center gap-3 px-4 py-2 text-left transition state-layer ${tx.pending ? 'bg-warn/10' : ''}`}
      actions={[
        ...(tx.pending ? [{ label: 'Approva', icon: <Check size={18} />, className: 'bg-inc', onClick: approve }] : []),
        { label: 'Modifica', icon: <Pencil size={18} />, className: 'bg-brand', onClick: () => openTx({ tx }) },
        { label: 'Copia', icon: <Copy size={18} />, className: 'bg-trf', onClick: () => copy(tx) },
        { label: 'Elimina', icon: <Trash2 size={18} />, className: 'bg-exp', onClick: remove },
      ]}>
      {content}
    </SwipeRow>
  )
}
