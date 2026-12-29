import { useEffect, useMemo, useState } from 'react'
import { Link2Off, Receipt, SlidersHorizontal } from 'lucide-react'
import type { Transaction } from '../types'
import { useApp } from '../store/AppProvider'
import { ALL_TIME, countFilters, emptyFilters, filterTransactions, type TxFilters } from '../lib/calc'
import { TxGroups } from './TxGroups'
import { FilterSheet } from './FilterSheet'
import { EmptyState, Sheet } from './ui'
import { t } from '../i18n'

const PAGE = 100

/**
 * Scelta di una transazione, con ricerca e filtri come nella schermata Transazioni (in tutti i periodi).
 * Le righe che `canPick` scarta restano visibili ma non si possono scegliere.
 */
export function TxPickerSheet({ title, intro, canPick, onPick, onClear, clearLabel, onClose }: {
  title: string
  intro?: string
  canPick: (tx: Transaction) => boolean
  onPick: (tx: Transaction) => void
  /** se c'è, compare un pulsante per togliere la scelta attuale */
  onClear?: () => void
  clearLabel?: string
  onClose: () => void
}) {
  const { db, me } = useApp()
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => { const id = setTimeout(() => setQ(text), 250); return () => clearTimeout(id) }, [text])
  const [filters, setFilters] = useState<TxFilters>(emptyFilters)
  const [filtering, setFiltering] = useState(false)
  const [shown, setShown] = useState(PAGE)
  useEffect(() => { setShown(PAGE) }, [q, filters])
  const nFilters = countFilters(filters)
  const txs = useMemo(() => filterTransactions(db, { ...ALL_TIME, scope: 'all', accountId: 'all', q, me: me?.id ?? null, adv: filters, hideSettlements: true }), [db, q, me, filters])

  return (
    <Sheet open onClose={onClose} title={title}>
      <div className="space-y-3" data-testid="tx-picker">
        {intro && <p className="text-sm text-muted">{intro}</p>}
        {onClear && <button type="button" className="btn-soft w-full" onClick={onClear}><Link2Off size={16} />{clearLabel ?? t('Togli associazione')}</button>}
        <div className="flex items-center gap-2">
          <input className="input flex-1" placeholder={t('Cerca per titolo, nota, categoria, conto, importo…')} aria-label={t('Cerca')} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" className="tool-btn relative" aria-label={t('Filtri')} onClick={() => setFiltering(true)}>
            <SlidersHorizontal size={20} />
            {nFilters > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-onbrand">{nFilters}</span>}
          </button>
        </div>
        {nFilters > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-brand/10 px-3 py-2 text-sm">
            <button type="button" className="font-semibold text-brand" onClick={() => setFiltering(true)}>{nFilters === 1 ? t('1 filtro attivo') : t('{n} filtri attivi', { n: nFilters })}</button>
            <button type="button" className="font-semibold text-muted" onClick={() => setFilters(emptyFilters())}>{t('Azzera')}</button>
          </div>
        )}
        {txs.length === 0 ? (
          <EmptyState icon={<Receipt size={28} />} mascot={q || nFilters ? 'search' : 'sleep'} title={t('Nessuna transazione')} text={q || nFilters ? t('Nessun risultato per questa ricerca o questi filtri.') : t('Non ci sono ancora transazioni.')} />
        ) : (
          <>
            <p className="px-1 text-xs font-semibold text-muted">{txs.length === 1 ? t('1 risultato') : t('{n} risultati', { n: txs.length })}</p>
            <TxGroups txs={txs.length > shown ? txs.slice(0, shown) : txs} onPick={onPick} canPick={canPick} stickyTop="0px" />
            {txs.length > shown && <button type="button" className="btn-ghost w-full" onClick={() => setShown((n) => n + PAGE)}>{t('Mostra altre ({n})', { n: txs.length - shown })}</button>}
          </>
        )}
      </div>
      {filtering && <FilterSheet filters={filters} onChange={setFilters} count={txs.length} onClose={() => setFiltering(false)} />}
    </Sheet>
  )
}
