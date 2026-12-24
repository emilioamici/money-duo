import { Children, cloneElement, isValidElement, useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { animate, m, useMotionValue } from 'framer-motion'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, X } from 'lucide-react'
import type { Member } from '../types'
import { useApp } from '../store/AppProvider'
import { MascotImg, type Mascot } from './Mascots'
import { t } from '../i18n'
import { isGroupIcon } from '../lib/groupIcon'

/** Finestre aperte, dalla più vecchia alla più recente: Esc chiude solo l'ultima. */
const sheetStack: symbol[] = []

export function Sheet({ open, onClose, title, children, footer, onSave, full = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; /** nei moduli: mostra «Annulla» (✕) a sinistra e «Salva» (✓) a destra in alto, come nelle altre app */ onSave?: () => void; /** a tutta altezza (su telefono), per esempio per mostrare un codice a barre */ full?: boolean }) {
  const [closing, setClosing] = useState(false)
  const closingRef = useRef(false)
  // chiusura con l'uscita verso il basso; a fine animazione il genitore smonta il foglio
  const close = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true; setClosing(true)
  }, [])
  useEffect(() => {
    if (!open) return
    closingRef.current = false; setClosing(false)
    const id = Symbol('sheet')
    sheetStack.push(id)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && sheetStack[sheetStack.length - 1] === id && close()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      sheetStack.splice(sheetStack.indexOf(id), 1)
      document.body.style.overflow = prev
    }
  }, [open, close])

  // si trascina verso il basso solo dalla maniglia, per non litigare con lo scorrimento del contenuto: oltre 120 px, o veloce, chiude; altrimenti torna su a molla
  const dragY = useMotionValue(0)
  const grab = useRef<{ y: number; t: number } | null>(null)
  const onDown = (e: React.PointerEvent) => { grab.current = { y: e.clientY, t: performance.now() }; e.currentTarget.setPointerCapture(e.pointerId) }
  const onMove = (e: React.PointerEvent) => { if (grab.current) { const dy = e.clientY - grab.current.y; dragY.set(dy > 0 ? dy : 0) } }
  const onUp = (e: React.PointerEvent) => {
    const g = grab.current; grab.current = null
    if (!g) return
    const dy = e.clientY - g.y, v = (dy / Math.max(1, performance.now() - g.t)) * 1000
    if (dy > 120 || v > 600) close(); else animate(dragY, 0, { type: 'spring', stiffness: 380, damping: 38 })
  }
  if (!open) return null
  // M3: bottom sheet modale sul telefono (entra con «emphasized decelerate», esce con «emphasized accelerate»); dialog centrato da tablet in su
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <m.div className="md-scrim absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: closing ? 0 : 1 }} transition={{ duration: closing ? 0.2 : 0.3, ease: closing ? [0.3, 0, 0.8, 0.15] : [0.05, 0.7, 0.1, 1] }} onClick={close} />
      <m.div style={{ y: dragY }} className="relative flex w-full justify-center md:max-w-[560px]">
        <m.div role="dialog" aria-modal="true" aria-label={title} className={`md-sheet relative flex w-full flex-col md:max-h-[90dvh] md:!rounded-extra-large md:shadow-lg ${full ? 'h-[100dvh] max-h-[100dvh] !rounded-none md:h-auto' : 'max-h-[92dvh]'}`}
          style={{ transformOrigin: '50% 100%' }} initial={{ y: '100%' }} animate={closing ? { y: '100%', opacity: 0.6 } : { y: 0, opacity: 1 }}
          transition={closing ? { duration: 0.2, ease: [0.3, 0, 0.8, 0.15] } : { duration: 0.5, ease: [0.05, 0.7, 0.1, 1] }}
          onAnimationComplete={() => { if (closingRef.current) onClose() }}>
          <div className={`flex cursor-grab touch-none justify-center pb-2 md:hidden ${full ? 'pt-safe' : 'pt-4'}`} data-testid="sheet-handle" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <div className="md-drag-handle" />
          </div>
          {onSave ? (
            <div className="flex min-h-[56px] items-center gap-1 px-2 pb-1 md:pt-3">
              <button onClick={close} aria-label={t('Annulla')} data-testid="sheet-cancel" className="tool-btn"><X size={24} /></button>
              <h2 className="min-w-0 flex-1 truncate px-2 text-title-large">{title}</h2>
              <button onClick={onSave} aria-label={t('Salva')} data-testid="sheet-save" className="btn-primary mr-2"><Check size={18} />{t('Salva')}</button>
            </div>
          ) : (
            <div className="flex min-h-[56px] items-center gap-1 pb-1 pl-6 pr-2 md:pt-3">
              <h2 className="min-w-0 flex-1 truncate text-title-large">{title}</h2>
              <button onClick={close} aria-label={t('Chiudi')} className="tool-btn"><X size={24} /></button>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-2">{children}</div>
          {footer && <div className={`border-t border-outline-variant px-6 py-4 ${full ? 'pb-safe' : 'pb-[max(1rem,env(safe-area-inset-bottom))]'}`}>{footer}</div>}
        </m.div>
      </m.div>
    </div>,
    document.body,
  )
}

/** Campo di un modulo. Con un solo `.input` dentro diventa un outlined text field M3 con la floating label;
    altrimenti l'etichetta resta sopra il contenuto (scelte a chip, selettori…). `hint` è il supporting text, `error` il testo d'errore. */
export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string; error?: string }) {
  const only = Children.count(children) === 1 && isValidElement<{ className?: string; placeholder?: string; id?: string; 'aria-invalid'?: boolean }>(children) ? children : null
  const tf = !!only && typeof only.type === 'string' && ['input', 'textarea', 'select'].includes(only.type) && /(^|\s)input(\s|$)/.test(only.props.className ?? '')
  const autoId = useId()
  const id = only?.props.id ?? autoId
  // la label a riposo dentro il campo usa :placeholder-shown, quindi serve un segnaposto (anche vuoto)
  const control = tf && only ? cloneElement(only, { id, placeholder: only.props.placeholder ?? ' ', ...(error ? { 'aria-invalid': true } : {}) }) : children
  return (
    <div className="mb-4">
      <div className={`field ${tf ? 'tf' : ''}`}>
        <label className="field-label" htmlFor={tf ? id : undefined}>{label}</label>
        {control}
      </div>
      {(error || hint) && <p className={`field-supporting ${error ? 'error' : ''}`}>{error ?? hint}</p>}
    </div>
  )
}

/** Segmented button M3: contorno, segmenti separati, la scelta in secondary-container con la spunta. */
export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: Array<{ value: T; label: string; color?: string }> }) {
  return (
    <div className="md-segmented" role="radiogroup">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} aria-pressed={value === o.value} data-testid={`seg-${o.value}`} onClick={() => onChange(o.value)} className="md-segment">
          <span className={`truncate ${value === o.value && o.color ? o.color : ''}`}>{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/** Switch M3: binario 52×32, maniglia che cresce quando è acceso (con la spunta) e quando lo premi. */
export function Toggle({ checked, onChange, label, hint, testId }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; testId?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} data-testid={testId} onClick={() => onChange(!checked)} className="mb-3 flex min-h-[48px] w-full items-center justify-between gap-4 text-left">
      <span>
        <span className="block text-base">{label}</span>
        {hint && <span className="block text-sm text-on-surface-variant">{hint}</span>}
      </span>
      <span className="md-switch" aria-hidden><span className="md-switch-handle"><Check strokeWidth={3} /></span></span>
    </button>
  )
}

export function MemberAvatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

/** Icona rotonda di un gruppo: la foto scelta (ritagliata a cerchio) o, se manca, un cerchio con l'iniziale. */
export function GroupAvatar({ name, icon, size = 40 }: { name: string; icon?: string; size?: number }) {
  if (icon && isGroupIcon(icon)) return <img src={icon} alt="" data-testid="group-icon" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-brand/15 font-bold text-brand" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

/** Scelta di uno o più membri attivi (+ eventuale opzione "nessuno" per il pagatore). */
export function MemberChips({ value, onChange, multi = false, nullLabel, includeIds = [], members }: {
  value: string | string[] | null
  onChange: (v: any) => void // eslint-disable-line @typescript-eslint/no-explicit-any
  multi?: boolean
  nullLabel?: string
  includeIds?: string[] // membri non attivi da mostrare comunque (storico)
  /** le persone tra cui scegliere, se non sono i membri della famiglia (per esempio quelle di un gruppo) */
  members?: Member[]
}) {
  const { db } = useApp()
  const list = (members ?? db.members).filter((m) => m.active || includeIds.includes(m.id))
  const sel = (id: string) => (multi ? (value as string[]).includes(id) : value === id)
  const toggle = (id: string) => (multi ? onChange(sel(id) ? (value as string[]).filter((x) => x !== id) : [...(value as string[]), id]) : onChange(id))
  return (
    <div className="flex flex-wrap gap-2">
      {nullLabel && (
        <button type="button" onClick={() => onChange(null)} className={`chip ${!multi && value === null ? 'chip-on' : ''}`}>{!multi && value === null && <Check size={14} />}{nullLabel}</button>
      )}
      {list.map((m) => (
        <button key={m.id} type="button" onClick={() => toggle(m.id)} className={`chip ${sel(m.id) ? 'chip-on' : ''}`}>
          {sel(m.id) ? <Check size={14} /> : <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />}{m.name}{!m.active && ' (ex)'}
        </button>
      ))}
    </div>
  )
}

/** Etichetta dei membri di un conto: "Famiglia", il nome se personale, oppure i nomi. */
export function MembersBadge({ ids }: { ids: string[] }) {
  const { db } = useApp()
  const text = ids.length === 0 ? t('Tutta la famiglia') : ids.map((id) => db.members.find((m) => m.id === id)?.name ?? '?').join(', ')
  const shared = ids.length !== 1
  return <span className={`max-w-[12rem] truncate rounded-full px-2 py-0.5 text-[11px] font-semibold ${shared ? 'bg-inc/15 text-inc' : 'bg-trf/15 text-trf'}`}>{text}</span>
}

export function EmptyState({ title, text, action, mascot = 'sleep' }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode; /** posa dei gattini: dormono se non c'è nulla, cercano con la lente se una ricerca non trova nulla */ mascot?: Mascot }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <MascotImg kind={mascot} className="mb-3 w-40" />
      <p className="text-title-medium">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function CatBubble({ icon, color, size = 40 }: { icon: string; color: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: color + '26', fontSize: size * 0.5 }}>
      {icon}
    </span>
  )
}

/** Scheda che si apre e si chiude: titolo, riga di riepilogo quando è chiusa, contenuto quando è aperta. */
export function Accordion({ title, summary, icon, open, onToggle, children }: {
  title: string; summary?: ReactNode; icon: ReactNode; open: boolean; onToggle: () => void; children: ReactNode
}) {
  return (
    <section className="card overflow-hidden" data-open={open || undefined}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="state-layer flex min-h-[56px] w-full items-center gap-4 px-4 py-3 text-left">
        <span className="text-brand">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-title-medium">{title}</span>
          {summary && !open && <span className="block truncate text-xs text-muted">{summary}</span>}
        </span>
        <ChevronDown size={20} className={`shrink-0 text-muted transition-transform duration-300 ease-emphasized ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="border-t border-outline-variant p-4">{children}</div>}
    </section>
  )
}
