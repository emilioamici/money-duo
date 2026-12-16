import { useEffect, useMemo, useState } from 'react'
import { Receipt, ScanBarcode, Search, SlidersHorizontal, X } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { ALL_TIME, countFilters, emptyFilters, filterTransactions, periodRange, summarize, countsInTotals, totalsViewer } from '../lib/calc'
import { MonthNav, ScopeChips, SyncChip } from '../components/Nav'
import { TxGroups } from '../components/TxGroups'
import { FilterSheet } from '../components/FilterSheet'
import { MascotImg } from '../components/Mascots'
import { HomeSummary } from '../components/HomeSummary'
import { EmptyState } from '../components/ui'
import { NotificationBell } from '../components/Notifications'
import { LoyaltySheet } from '../components/LoyaltyCards'
import { t } from '../i18n'

const PAGE = 100

export function HomePage({ onOpenSync }: { onOpenSync: () => void }) {
  const { db, view, setView, openTx, me } = useApp()
  const [filtering, setFiltering] = useState(false)
  const [loyalty, setLoyalty] = useState(false)
  // un invito a un gruppo aperto mentre l'app è già in uso: si apre l'elenco dei gruppi
  // il testo digitato resta subito reattivo; la ricerca vera parte 250 ms dopo l'ultimo tasto
  const [text, setText] = useState(view.q)
  useEffect(() => { if (view.q === '' && text !== '') setText('') }, [view.q]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (text === view.q) return
    const id = setTimeout(() => setView({ q: text }), 250)
    return () => clearTimeout(id)
  }, [text]) // eslint-disable-line react-hooks/exhaustive-deps
  // a schermo si disegnano al massimo `shown` movimenti per volta: migliaia di righe insieme bloccherebbero il telefono
  const [shown, setShown] = useState(PAGE)
  useEffect(() => { setShown(PAGE) }, [view.q, view.month, view.period, view.scope, view.accountId, view.filters])
  const nFilters = countFilters(view.filters)
  const searching = view.q.trim() !== ''
  // con un testo di ricerca si cerca in tutte le transazioni, non solo nel periodo visualizzato
  const { from, to } = searching ? ALL_TIME : periodRange(view.month, view.period)
  const txs = useMemo(() => filterTransactions(db, { from, to, scope: view.scope, accountId: view.accountId, q: view.q, me: me?.id ?? null, adv: view.filters, hideSettlements: true }), [db, view, me, from.getTime(), to.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  // i Conti Split e le spese divise pagate da altri restano in elenco ma non entrano nei totali
  const sum = useMemo(() => summarize(txs.filter((x) => countsInTotals(db, x, totalsViewer(view.scope, me?.id ?? null)))), [db, txs, view.scope, me])
  return (
    <div>
      <div className="space-y-3 px-4 pb-3 pt-safe">
        <div className="flex items-center justify-between pt-3">
          <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight"><MascotImg kind="pair" className="h-14 w-auto" /><span className="sr-only sm:not-sr-only">Money <span className="text-brand">Duo</span></span></h1>
          <div className="flex items-center gap-2">
            <SyncChip onClick={onOpenSync} />
            <NotificationBell />
            <button className="tool-btn" aria-label={t('Carte fedeltà')} data-testid="loyalty-btn" onClick={() => setLoyalty(true)}><ScanBarcode size={20} /></button>
          </div>
        </div>
        {searching ? <p className="rounded-xl bg-brand/10 px-3 py-2 text-center text-sm font-semibold text-brand" data-testid="search-all">{t('Ricerca in tutte le transazioni, di ogni periodo')}</p> : <MonthNav />}
        <div className="glass flex items-center gap-2 rounded-full py-1 pl-3.5 pr-1">
          <Search size={18} className="shrink-0 text-muted" aria-hidden />
          <input className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] outline-none placeholder:text-muted/80" aria-label={t('Cerca')} placeholder={t('Cerca transazioni…')} value={text} onChange={(e) => setText(e.target.value)} />
          {text && <button className="rounded-full p-1.5 text-muted" aria-label={t('Annulla ricerca')} onClick={() => { setText(''); setView({ q: '' }) }}><X size={18} /></button>}
          <button className="relative rounded-full p-2 text-ink" aria-label={t('Filtri')} onClick={() => setFiltering(true)}>
            <SlidersHorizontal size={18} />
            {nFilters > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-onbrand">{nFilters}</span>}
          </button>
        </div>
        <ScopeChips />
      </div>

      <div className="space-y-3 px-4">
        <HomeSummary sum={sum} />

        {nFilters > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-brand/10 px-3 py-2 text-sm">
            <button className="font-semibold text-brand" onClick={() => setFiltering(true)}>{nFilters === 1 ? t('1 filtro attivo') : t('{n} filtri attivi', { n: nFilters })}</button>
            <button className="font-semibold text-muted" onClick={() => setView({ filters: emptyFilters() })}>{t('Azzera')}</button>
          </div>
        )}

        {txs.length === 0 ? (
          <div className="card"><EmptyState icon={<Receipt size={28} />} title={t('Nessuna transazione')} text={view.q || nFilters ? t('Nessun risultato per questa ricerca o questi filtri.') : t('Non ci sono movimenti in questo periodo.')}
            action={<button className="btn-primary" onClick={() => openTx()}>{t('Aggiungi transazione')}</button>} /></div>
        ) : (
          <>
            {searching && <p className="px-1 text-xs font-semibold text-muted" data-testid="search-count">{txs.length === 1 ? t('1 risultato') : t('{n} risultati', { n: txs.length })}</p>}
            <TxGroups txs={txs.length > shown ? txs.slice(0, shown) : txs} />
            {txs.length > shown && <button className="btn-ghost w-full" data-testid="show-more" onClick={() => setShown((n) => n + PAGE)}>{t('Mostra altre ({n})', { n: txs.length - shown })}</button>}
          </>
        )}
      </div>
      {filtering && <FilterSheet onClose={() => setFiltering(false)} />}
      {loyalty && <LoyaltySheet onClose={() => setLoyalty(false)} />}
    </div>
  )
}
