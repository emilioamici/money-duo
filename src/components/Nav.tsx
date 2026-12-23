import { useEffect, useRef, useState } from 'react'
import { m } from 'framer-motion'
import { Check, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Cloud, RefreshCw, X } from 'lucide-react'
import { useApp, type View } from '../store/AppProvider'
import { engine } from '../sync/engine'
import { monthShort, periodLabel } from '../lib/format'
import type { Scope } from '../lib/calc'
import { t } from '../i18n'


export function MonthNav() {
  const { view, setView } = useApp()
  const [open, setOpen] = useState(false)
  const year = view.period === 'year'
  const shift = (n: number) => setView({ month: year ? new Date(view.month.getFullYear() + n, view.month.getMonth(), 1) : new Date(view.month.getFullYear(), view.month.getMonth() + n, 1) })
  return (
    <div className="relative flex items-center justify-between">
      <button className="tool-btn" onClick={() => shift(-1)} aria-label={year ? t('Anno precedente') : t('Mese precedente')}><ChevronLeft /></button>
      <button className="flex items-center gap-1 text-lg font-bold" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t('Scegli mese o anno')}>{periodLabel(view.month, view.period)}<ChevronDown size={16} className="text-muted" /></button>
      <button className="tool-btn" onClick={() => shift(1)} aria-label={year ? t('Anno successivo') : t('Mese successivo')}><ChevronRight /></button>
      {open && <PeriodPicker onClose={() => setOpen(false)} />}
    </div>
  )
}

/** Selettore come in Money Manager: griglia dei mesi dell'anno; toccando l'anno si seleziona l'anno intero. */
export function PeriodPicker({ onClose }: { onClose: () => void }) {
  const { view, setView } = useApp()
  const [y, setY] = useState(view.month.getFullYear())
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const away = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [onClose])
  const pick = (patch: Partial<View>) => { setView(patch); onClose() }
  const now = new Date()
  return (
    <div ref={ref} role="group" aria-label={t('Scegli il periodo')} className="popover absolute left-0 right-0 top-full z-30 mt-2">
      <div className="flex items-center justify-between px-4 pb-1 pt-3 text-sm font-semibold">
        <span>{t('Periodo')}</span>
        <span className="flex items-center gap-1">
          <button className="rounded-full px-3 py-1 text-brand hover:bg-ink/[.06]" onClick={() => pick({ month: new Date(now.getFullYear(), now.getMonth(), 1), period: 'month' })}>{t('Questo mese')}</button>
          <button className="rounded-full p-1 hover:bg-ink/[.06]" onClick={onClose} aria-label={t('Chiudi')}><X size={18} /></button>
        </span>
      </div>
      <div className="flex items-center justify-between px-2 py-1">
        <button className="rounded-full p-2 hover:bg-ink/[.06]" onClick={() => setY(y - 1)} aria-label={t('Anno precedente nel selettore')}><ChevronLeft size={18} /></button>
        <button
          className={`rounded-full px-3.5 py-1 text-base font-bold ${view.period === 'year' && view.month.getFullYear() === y ? 'bg-brand text-onbrand' : 'hover:bg-ink/[.06]'}`}
          onClick={() => pick({ month: new Date(y, view.month.getMonth(), 1), period: 'year' })} aria-label={t('Tutto il {y}', { y })} title={t('Seleziona l\'intero anno')}>{y}</button>
        <button className="rounded-full p-2 hover:bg-ink/[.06]" onClick={() => setY(y + 1)} aria-label={t('Anno successivo nel selettore')}><ChevronRight size={18} /></button>
      </div>
      <div className="grid grid-cols-4 gap-1 p-2 pt-0">
        {Array.from({ length: 12 }, (_, i) => monthShort(i)).map((m, i) => {
          const on = view.period === 'month' && view.month.getFullYear() === y && view.month.getMonth() === i
          const cur = now.getFullYear() === y && now.getMonth() === i
          return <button key={m} onClick={() => pick({ month: new Date(y, i, 1), period: 'month' })} aria-pressed={on}
            className={`rounded-inner py-3 text-sm font-medium transition-colors ${on ? 'bg-brand text-onbrand' : cur ? 'text-brand hover:bg-ink/[.06]' : 'hover:bg-ink/[.06]'}`}>{m}</button>
        })}
      </div>
    </div>
  )
}

export function ScopeChips() {
  const { view, setView, members } = useApp()
  const items: Array<[Scope, string]> = [['all', t('Tutti')], ['shared', t('Condivisi')], ...members.map((m): [Scope, string] => [m.id, m.name])]
  return (
    // controllo segmentato: binario leggero e una lente in rilievo che scivola sulla voce scelta (scorre di lato se le persone sono tante)
    <div role="tablist" className="trough no-scrollbar flex gap-0.5 overflow-x-auto rounded-full p-1">
      {items.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={view.scope === k} onClick={() => setView({ scope: k })}
          className={`relative min-w-[4.5rem] flex-1 shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition-[color,transform] duration-300 [transition-timing-function:var(--spring)] active:scale-95 ${view.scope === k ? 'text-ink' : 'text-muted'}`}>
          {view.scope === k && <m.span layoutId="scope-lens" className="lens absolute inset-0 rounded-full" transition={{ type: 'spring', stiffness: 420, damping: 30 }} />}
          <span className="relative">{l}</span>
        </button>
      ))}
    </div>
  )
}

/** Come in FM Coach: bottone tondo con la sola icona. Sincronizzato = nuvola con spunta verde; in corso = frecce che girano, gialle;
    offline, errore o accesso scaduto = cerchio con punto esclamativo rosso; modifiche non ancora inviate = puntino giallo nell'angolo.
    Al tocco: se l'accesso è scaduto si riconnette, altrimenti sincronizza subito (le frecce girano almeno 600 ms). Offline o in errore apre i dettagli in Impostazioni. */
export function SyncChip({ onDetails }: { onDetails: () => void }) {
  const { sync } = useApp()
  const [busy, setBusy] = useState(false)
  if (sync.status === 'off') return null
  const spinning = busy || sync.status === 'syncing'
  const label = {
    synced: t('Sincronizzato'), syncing: t('Sync…'), pending: t('Da inviare'),
    offline: sync.dirty ? t('Offline · da inviare') : t('Offline'), auth: t('Riconnetti'), error: t('Errore'), off: '',
  }[sync.status]
  const alert = !spinning && (sync.status === 'offline' || sync.status === 'auth' || sync.status === 'error')
  const dirty = sync.dirty || sync.status === 'pending'
  const tap = async () => {
    if (sync.status === 'auth') { await engine.signIn().catch(() => undefined); return }
    if (sync.status === 'offline' || sync.status === 'error') { onDetails(); return }
    if (busy) return
    setBusy(true)
    await Promise.all([engine.syncNow().catch(() => undefined), new Promise((r) => setTimeout(r, 600))])
    setBusy(false)
  }
  return (
    <button onClick={() => void tap()} className="tool-btn" aria-label={`${t('Stato sincronizzazione')}: ${label}`} title={label} data-testid="sync-btn" data-status={sync.status}>
      {spinning ? <RefreshCw size={20} className="animate-spin text-warn" />
        : alert ? <CircleAlert size={20} className="text-exp" />
        : <span className="relative inline-flex"><Cloud size={20} /><Check size={11} strokeWidth={3.5} className="absolute -bottom-0.5 -right-1 text-inc" /></span>}
      {dirty && !spinning && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-warn ring-2 ring-[rgb(var(--glass))]" aria-hidden="true" />}
    </button>
  )
}
