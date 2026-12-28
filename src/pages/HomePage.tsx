import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, CircleX, Receipt, ScanBarcode, Search, Settings, SlidersHorizontal, X } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { ALL_TIME, accountById, countFilters, emptyFilters, filterTransactions, periodRange, summarize, countsInTotals, totalsViewer } from '../lib/calc'
import { PeriodPicker, SyncChip } from '../components/Nav'
import { MascotImg } from '../components/Mascots'
import type { Scope } from '../lib/calc'
import { monthLabel } from '../lib/format'
import { TxGroups } from '../components/TxGroups'
import { FilterSheet } from '../components/FilterSheet'
import { HomeSummary } from '../components/HomeSummary'
import { EmptyState } from '../components/ui'
import { NotificationBell } from '../components/Notifications'
import { t } from '../i18n'

const LoyaltySheet = lazy(() => import('../components/LoyaltyCards').then((r) => ({ default: r.LoyaltySheet })))

const PAGE = 100

export function HomePage({ onOpenSync, onOpenSettings }: { onOpenSync: () => void; onOpenSettings: () => void }) {
  const { db, view, setView, openTx, me } = useApp()
  const [search, setSearch] = useState(!!view.q)
  const [filtering, setFiltering] = useState(false)
  const [loyalty, setLoyalty] = useState(false)
  useEffect(() => {
    const open = () => setLoyalty(true)
    window.addEventListener('moneyduo:open-loyalty', open)
    return () => window.removeEventListener('moneyduo:open-loyalty', open)
  }, [])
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
  const txs = useMemo(() => filterTransactions(db, { from, to, scope: view.scope, accountId: view.accountId, q: view.q, me: me?.id ?? null, adv: view.filters }), [db, view, me, from.getTime(), to.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  // i pareggi sui Conti Split e le spese divise pagate da altri restano in elenco ma non entrano nei totali
  const accs = useMemo(() => accountById(db), [db])
  const viewer = totalsViewer(view.scope, me?.id ?? null)
  const sum = useMemo(() => summarize(txs.filter((x) => countsInTotals(db, x, viewer)), { accs, viewer }), [db, accs, txs, viewer])
  return (
    <div>
      {/* strato di navigazione (vetro): gruppi di simboli in alto, titolo grande, ricerca che si apre al posto del titolo */}
      {/* Top app bar M3: resta in alto e passa a surface-container quando il contenuto le scorre sotto */}
      <div className="top-app-bar px-4 pb-2 pt-safe">
        <div className="flex min-h-[48px] items-center justify-between gap-1">
          <MascotImg kind="pair" className="h-11 w-auto" />
          <div className="ml-auto flex items-center gap-0.5">
            <SyncChip onDetails={onOpenSync} />
            <div className="inline-flex items-center">
              <button className="tool-btn" aria-label={t('Cerca')} aria-expanded={search} onClick={() => setSearch(true)}><Search size={20} /></button>
              <button className="tool-btn" aria-label={t('Filtri')} onClick={() => setFiltering(true)}>
                <SlidersHorizontal size={20} />
                {nFilters > 0 && <span className="badge">{nFilters}</span>}
              </button>
            </div>
            <div className="inline-flex items-center">
              <button className="tool-btn" aria-label={t('Carte fedeltà')} data-testid="loyalty-btn" onClick={() => setLoyalty(true)}><ScanBarcode size={20} /></button>
              <NotificationBell />
            </div>
            {/* Impostazioni: primo pulsante a destra (sul computer resta nella barra laterale) */}
            <button className="tool-btn md:hidden" aria-label={t('Impostazioni')} title={t('Impostazioni')} data-tour="tab-settings" data-testid="settings-btn" onClick={onOpenSettings}><Settings size={20} /></button>
          </div>
        </div>
      </div>
      <div className="space-y-3 px-4 pb-4 pt-2">
        {search ? (
          <div className="flex items-center gap-2">
            <div className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 rounded-full bg-surface-container-high py-2 pl-4 pr-2">
              <Search size={24} className="shrink-0 text-on-surface-variant" aria-hidden />
              <input autoFocus className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-on-surface-variant" aria-label={t('Cerca')} placeholder={t('Cerca per titolo, nota, categoria, conto, importo…')} value={text} onChange={(e) => setText(e.target.value)} />
              {text && <button className="icon-btn" aria-label={t('Annulla ricerca')} onClick={() => { setText(''); setView({ q: '' }) }}><CircleX size={18} className="fill-muted/25" /></button>}
            </div>
            <button className="tool-btn" aria-label={t('Chiudi')} onClick={() => { setSearch(false); setText(''); setView({ q: '' }) }}><X size={20} /></button>
          </div>
        ) : <LargeTitle />}
        {searching && <p className="px-1 text-[13px] font-medium text-muted" data-testid="search-all">{t('Ricerca in tutte le transazioni, di ogni periodo')}</p>}
        <ScopeSegmented />
      </div>

      <div className="space-y-3 px-4">
        <HomeSummary sum={sum} searching={searching} />

        {nFilters > 0 && (
          <div className="flex items-center justify-between rounded-medium bg-secondary-container px-4 py-1 text-on-secondary-container">
            <button className="btn-ghost !px-0 !text-on-secondary-container" onClick={() => setFiltering(true)}>{nFilters === 1 ? t('1 filtro attivo') : t('{n} filtri attivi', { n: nFilters })}</button>
            <button className="btn-ghost" onClick={() => setView({ filters: emptyFilters() })}>{t('Azzera')}</button>
          </div>
        )}

        {txs.length === 0 ? (
          <div className="card"><EmptyState icon={<Receipt size={28} />} mascot={view.q || nFilters ? 'search' : 'sleep'} title={t('Nessuna transazione')} text={view.q || nFilters ? t('Nessun risultato per questa ricerca o questi filtri.') : t('Non ci sono movimenti in questo periodo.')}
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
      {loyalty && <Suspense fallback={null}><LoyaltySheet onClose={() => setLoyalty(false)} /></Suspense>}
    </div>
  )
}

/** Titolo grande (HIG: il titolo dice dove sei, non il nome dell'app): il periodo, che si tocca per scegliere mese o anno; accanto, ‹ › raggruppati. */
function LargeTitle() {
  const { view, setView } = useApp()
  const [open, setOpen] = useState(false)
  const year = view.period === 'year'
  const shift = (n: number) => setView({ month: year ? new Date(view.month.getFullYear() + n, view.month.getMonth(), 1) : new Date(view.month.getFullYear(), view.month.getMonth() + n, 1) })
  const label = year ? String(view.month.getFullYear()) : monthLabel(view.month)
  return (
    <div className="relative flex items-center justify-between gap-2">
      <button className="state-layer -ml-2 flex min-w-0 items-center gap-1 rounded-full px-2 text-left text-headline-medium font-medium sm:text-headline-large" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t('Scegli mese o anno')}>
        <span className="truncate">{label}</span><ChevronDown size={24} className="shrink-0 text-on-surface-variant" />
      </button>
      <div className="inline-flex items-center shrink-0">
        <button className="tool-btn" onClick={() => shift(-1)} aria-label={year ? t('Anno precedente') : t('Mese precedente')}><ChevronLeft size={20} /></button>
        <button className="tool-btn" onClick={() => shift(1)} aria-label={year ? t('Anno successivo') : t('Mese successivo')}><ChevronRight size={20} /></button>
      </div>
      {open && <PeriodPicker onClose={() => setOpen(false)} />}
    </div>
  )
}

/** Tutti / Condivisi / persone come controllo segmentato (HIG: al massimo circa 5 segmenti su iPhone; oltre si scorre). */
function ScopeSegmented() {
  const { view, setView, members } = useApp()
  const items: Array<[Scope, string]> = [['all', t('Tutti')], ['shared', t('Condivisi')], ...members.map((m): [Scope, string] => [m.id, m.name])]
  const many = items.length > 5
  return (
    <div role="tablist" aria-label={t('Di chi')} className={`seg ${many ? 'no-scrollbar overflow-x-auto' : ''}`}>
      {items.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={view.scope === k} className={many ? '!flex-none px-3.5' : ''} onClick={() => setView({ scope: k })}>{l}</button>
      ))}
    </div>
  )
}
