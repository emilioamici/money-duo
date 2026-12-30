import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Plus, X } from 'lucide-react'
import type { Account } from '../types'
import type { KnownGroup } from '../groups/registry'
import { useApp } from '../store/AppProvider'
import { allTags, childCategories, normalizeTag, titleSuggestions, topCategories } from '../lib/calc'
import { CatBubble, GroupAvatar, Sheet } from './ui'
import { AccountBadge } from './AccountBadge'
import { lang, t } from '../i18n'

/** Riga del form in stile elenco iOS (dentro un `.form-list`): etichetta a sinistra, valore a destra, separatore sottile tra le righe. */
export function Row({ label, children, onClick }: { label: string; children: ReactNode; onClick?: () => void }) {
  const inner = (
    <>
      <span className="w-[5.5rem] shrink-0 pt-2 text-[15px] text-muted">{label}</span>
      <div className="min-w-0 flex-1 py-1">{children}</div>
    </>
  )
  const cls = 'form-row'
  return onClick ? <button type="button" className={cls} onClick={onClick}>{inner}</button> : <div className={cls}>{inner}</div>
}
export const plain = 'w-full bg-transparent py-1.5 text-[15px] outline-none placeholder:text-muted/70'

export const pctToInput = (bp: number) => (bp % 100 === 0 ? String(bp / 100) : (bp / 100).toFixed(2).replace('.', lang() === 'en' ? '.' : ','))
/** "33,33" -> 3333 (centesimi di punto); null se non valido */
export const parsePercent = (s: string): number | null => {
  const t = s.trim().replace('%', '').replace(',', '.')
  if (!t) return 0
  if (!/^\d*\.?\d+$/.test(t)) return null
  const bp = Math.round(parseFloat(t) * 100)
  return bp >= 0 && bp <= 10000 ? bp : null
}

/**
 * Scelta della categoria a griglia, a tre colonne: toccando una categoria principale con sottocategorie si aprono, subito sotto la sua riga,
 * le sottocategorie (con «Tutta la categoria» per sceglierla senza sottocategoria); le altre si scelgono con un tocco.
 * `onChange` scatta solo a scelta fatta, e la finestra si chiude.
 */
export function CategoryPicker({ type, value, onChange }: { type: 'expense' | 'income'; value: string | null; onChange: (id: string | null) => void }) {
  const { db } = useApp()
  const cur = db.categories.find((c) => c.id === value)
  const curParent = cur ? cur.parentId ?? cur.id : null
  const [exp, setExp] = useState<string | null>(curParent && childCategories(db, curParent).length > 0 ? curParent : null)
  const tops = topCategories(db, type)
  // se la categoria corrente è nascosta la mostriamo comunque, così la modifica non la perde
  const list = cur && !tops.some((t) => t.id === curParent) ? [...tops, db.categories.find((c) => c.id === curParent)!].filter(Boolean) : tops
  const cell = 'flex min-h-[3rem] items-center justify-center gap-1.5 px-1.5 py-2 text-center text-sm transition state-layer'
  const nodes: ReactNode[] = []
  list.forEach((c, i) => {
    const subs = childCategories(db, c.id).concat(cur && cur.parentId === c.id && cur.hidden ? [cur] : [])
    const on = curParent === c.id
    nodes.push(
      <button key={c.id} type="button" data-testid="cat-top" aria-expanded={subs.length ? exp === c.id : undefined}
        onClick={() => (subs.length ? setExp(exp === c.id ? null : c.id) : onChange(c.id))}
        className={`${cell} rounded-xl ${exp === c.id ? 'bg-line/40' : 'bg-[var(--md-sys-color-surface-container-highest)]'} ${on ? 'font-semibold text-brand' : ''}`}>
        <span aria-hidden>{c.icon}</span><span className="truncate">{c.name}</span>
        {subs.length > 0 && <ChevronDown size={14} className={`shrink-0 text-muted transition ${exp === c.id ? 'rotate-180' : ''}`} />}
      </button>,
    )
    // le sottocategorie si aprono sotto la riga che contiene la categoria toccata
    const rowEnd = i % 3 === 2 || i === list.length - 1
    if (rowEnd) {
      const open = list.slice(Math.floor(i / 3) * 3, i + 1).find((x) => x.id === exp)
      if (open) {
        const osubs = childCategories(db, open.id).concat(cur && cur.parentId === open.id && cur.hidden ? [cur] : [])
        nodes.push(
          <div key={'sub-' + open.id} data-testid="cat-subs" className="col-span-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-line/60">
            <button type="button" onClick={() => onChange(open.id)} className={`${cell} bg-line/30 ${value === open.id ? 'font-semibold text-brand' : 'text-muted'}`}>{t('Tutta «{name}»', { name: open.name })}</button>
            {osubs.map((x) => (
              <button key={x.id} type="button" data-testid="cat-sub" onClick={() => onChange(x.id)} className={`${cell} bg-line/30 ${value === x.id ? 'font-semibold text-brand' : ''}`}>
                <span aria-hidden>{x.icon}</span><span className="truncate">{x.name}</span>
              </button>
            ))}
          </div>,
        )
      }
    }
  })
  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5">{nodes}</div>
      {value && <button type="button" className="btn-ghost mt-3 w-full !text-xs" onClick={() => onChange(null)}>{t('Senza categoria')}</button>}
    </div>
  )
}

/** Finestra di scelta della categoria: si chiude da sola appena si sceglie. */
function CategorySheet({ type, value, onChange, onClose }: { type: 'expense' | 'income'; value: string | null; onChange: (id: string | null) => void; onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title={t('Categoria')}>
      <CategoryPicker type={type} value={value} onChange={(id) => { onChange(id); onClose() }} />
    </Sheet>
  )
}

/** Riga "Categoria": mostra la scelta corrente e apre la finestra di selezione. */
export function CategoryRow({ type, value, onChange }: { type: 'expense' | 'income'; value: string | null; onChange: (id: string | null) => void }) {
  const { db } = useApp()
  const [open, setOpen] = useState(false)
  const cat = db.categories.find((c) => c.id === value)
  const parent = cat?.parentId ? db.categories.find((c) => c.id === cat.parentId) : undefined
  return (
    <>
      <Row label={t('Categoria')} onClick={() => setOpen(true)}>
        <span className="flex items-center gap-2 py-1.5 text-[15px]">
          {cat ? <><CatBubble icon={cat.icon} color={cat.color} size={24} /><span className="min-w-0 flex-1 truncate">{parent ? `${parent.name} › ${cat.name}` : cat.name}</span></> : <span className="flex-1 text-muted/70">{t('Seleziona')}</span>}
          <ChevronRight size={16} className="shrink-0 text-muted" />
        </span>
      </Row>
      {open && <CategorySheet type={type} value={value} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  )
}

/** Riga "Tag": etichette libere; si aggiungono con Invio o virgola e si suggeriscono quelle già usate. */
export function TagsRow({ value, onChange }: { value: string[]; onChange: (tags: string[]) => void }) {
  const { db } = useApp()
  const [text, setText] = useState('')
  const has = (g: string) => value.some((x) => x.toLowerCase() === g.toLowerCase())
  const add = (raw: string) => {
    const g = normalizeTag(raw)
    if (g && !has(g)) onChange([...value, g])
    setText('')
  }
  const suggestions = allTags(db).filter((g) => !has(g) && (!text || g.toLowerCase().includes(text.toLowerCase().replace(/^#/, '')))).slice(0, 8)
  return (
    <Row label={t('Tag')}>
      <div className="flex flex-wrap items-center gap-1.5 py-1">
        {value.map((g) => (
          <span key={g} className="inline-flex items-center gap-1 rounded-full bg-brand/15 py-1 pl-2.5 pr-1.5 text-sm font-medium text-brand">
            #{g}
            <button type="button" aria-label={t('Rimuovi il tag {g}', { g })} className="rounded-full p-0.5 hover:bg-brand/20" onClick={() => onChange(value.filter((x) => x !== g))}><X size={13} /></button>
          </span>
        ))}
        <span className="flex min-w-[7rem] flex-1 items-center gap-1">
          <Plus size={14} className="shrink-0 text-muted" />
          <input className={plain} placeholder={t('Aggiungi un tag')} aria-label={t('Aggiungi un tag')} value={text} enterKeyHint="done"
            onChange={(e) => { const v = e.target.value; if (v.includes(',')) { v.split(',').forEach((p, i, a) => i < a.length - 1 && add(p)); setText(v.split(',').pop() ?? '') } else setText(v) }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(text) } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1)) }}
            onBlur={() => text.trim() && add(text)} />
        </span>
      </div>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {suggestions.map((g) => <button key={g} type="button" className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted state-layer" onMouseDown={(e) => e.preventDefault()} onClick={() => add(g)}>#{g}</button>)}
        </div>
      )}
    </Row>
  )
}

export const accountLabel = (a: Account, nameOf: (id: string | null) => string) =>
  `${a.name}${a.members.length === 1 ? ` · ${nameOf(a.members[0])}` : a.members.length === 0 ? ' · ' + t('Famiglia') : ' · ' + t('condiviso')}${a.hidden ? ' ' + t('(nascosto)') : ''}`

const accountOwner = (a: Account, nameOf: (id: string | null) => string) =>
  a.members.length === 1 ? nameOf(a.members[0]) : a.members.length === 0 ? t('Famiglia') : t('condiviso')

/**
 * Scelta del conto a griglia a tre colonne, con lo stesso stile di `CategoryPicker`:
 * badge/logo del conto, nome e proprietario; toccando un conto si sceglie e la finestra si chiude.
 */
export function AccountPicker({ accounts, value, onChange, nameOf, emptyLabel }: {
  accounts: Account[]
  value: string
  onChange: (id: string) => void
  nameOf: (id: string | null) => string
  /** etichetta per la scelta vuota (es. «Nessuno», «Da associare») */
  emptyLabel?: string
}) {
  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5" role="listbox" aria-label={t('Conto')}>
        {accounts.map((a) => {
          const on = a.id === value
          return (
            <button key={a.id} type="button" role="option" aria-selected={on} data-testid="acc-option" onClick={() => onChange(a.id)}
              className={`flex min-h-[4.25rem] flex-col items-center justify-center gap-1 rounded-xl bg-[var(--md-sys-color-surface-container-highest)] px-1.5 py-2 text-center transition state-layer ${on ? 'font-semibold text-brand ring-1 ring-brand/40' : ''}`}>
              <AccountBadge account={a} size={28} />
              <span className="max-w-full truncate text-xs leading-tight">{a.name}</span>
              <span className="max-w-full truncate text-[10px] font-normal leading-tight text-muted">
                {accountOwner(a, nameOf)}{a.hidden ? ' ' + t('(nascosto)') : ''}
              </span>
            </button>
          )
        })}
      </div>
      {emptyLabel && (
        <button type="button" data-testid="acc-option-empty" className="btn-ghost mt-3 w-full !text-xs" onClick={() => onChange('')}>
          {emptyLabel}
        </button>
      )}
    </div>
  )
}

/** Finestra di scelta del conto: si chiude da sola appena si sceglie. */
export function AccountSheet({ title, accounts, value, onChange, onClose, nameOf, emptyLabel }: {
  title: string
  accounts: Account[]
  value: string
  onChange: (id: string) => void
  onClose: () => void
  nameOf: (id: string | null) => string
  emptyLabel?: string
}) {
  return (
    <Sheet open onClose={onClose} title={title}>
      <AccountPicker accounts={accounts} value={value} nameOf={nameOf} emptyLabel={emptyLabel} onChange={(id) => { onChange(id); onClose() }} />
    </Sheet>
  )
}

/** Pulsante di selezione conto con icona che apre `AccountSheet` (per form fuori da `.form-list` o dentro `.form-group`). */
export function AccountField({ accounts, value, onChange, nameOf, title, ariaLabel, placeholder, emptyLabel, testId, className = plain, disabled }: {
  accounts: Account[]
  value: string
  onChange: (id: string) => void
  nameOf: (id: string | null) => string
  title?: string
  ariaLabel?: string
  placeholder?: string
  emptyLabel?: string
  testId?: string
  className?: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const acc = accounts.find((a) => a.id === value)
  return (
    <>
      <button type="button" disabled={disabled} data-testid={testId} aria-label={ariaLabel} onClick={() => setOpen(true)}
        className={`flex w-full items-center gap-2 text-left disabled:opacity-50 ${className}`}>
        {acc ? (
          <>
            <AccountBadge account={acc} size={22} />
            <span className="min-w-0 flex-1 truncate">{accountLabel(acc, nameOf)}</span>
          </>
        ) : (
          <span className="min-w-0 flex-1 truncate text-muted/70">{placeholder ?? emptyLabel ?? t('Seleziona')}</span>
        )}
        <ChevronDown size={16} className="shrink-0 text-muted" />
      </button>
      {open && (
        <AccountSheet title={title ?? ariaLabel ?? t('Conto')} accounts={accounts} value={value} nameOf={nameOf} emptyLabel={emptyLabel}
          onChange={onChange} onClose={() => setOpen(false)} />
      )}
    </>
  )
}

/** Riga «Conto» dentro `.form-list`: mostra icona e nome del conto scelto e apre `AccountSheet`. */
export function AccountRow({ label, accounts, value, onChange, nameOf, title, emptyLabel, testId }: {
  label: string
  accounts: Account[]
  value: string
  onChange: (id: string) => void
  nameOf: (id: string | null) => string
  title?: string
  emptyLabel?: string
  testId?: string
}) {
  const [open, setOpen] = useState(false)
  const acc = accounts.find((a) => a.id === value)
  return (
    <>
      <Row label={label} onClick={() => setOpen(true)}>
        <span className="flex items-center gap-2 py-1.5 text-[15px]" data-testid={testId}>
          {acc ? (
            <>
              <AccountBadge account={acc} size={24} />
              <span className="min-w-0 flex-1 truncate">{accountLabel(acc, nameOf)}</span>
            </>
          ) : (
            <span className="flex-1 text-muted/70">{emptyLabel ?? t('Seleziona')}</span>
          )}
          <ChevronRight size={16} className="shrink-0 text-muted" />
        </span>
      </Row>
      {open && (
        <AccountSheet title={title ?? label} accounts={accounts} value={value} nameOf={nameOf} emptyLabel={emptyLabel}
          onChange={onChange} onClose={() => setOpen(false)} />
      )}
    </>
  )
}

/** Griglia di scelta del gruppo con icona/avatar (stesso stile di `AccountPicker` e `CategoryPicker`). */
export function GroupPicker({ groups, value, onChange, emptyLabel }: {
  groups: KnownGroup[]
  value: string
  onChange: (id: string) => void
  emptyLabel?: string
}) {
  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5" role="listbox" aria-label={t('Gruppo')}>
        {groups.map((g) => {
          const on = g.id === value
          return (
            <button key={g.id} type="button" role="option" aria-selected={on} data-testid="group-option" onClick={() => onChange(g.id)}
              className={`flex min-h-[4.25rem] flex-col items-center justify-center gap-1 rounded-xl bg-[var(--md-sys-color-surface-container-highest)] px-1.5 py-2 text-center transition state-layer ${on ? 'font-semibold text-brand ring-1 ring-brand/40' : ''}`}>
              <GroupAvatar name={g.name} icon={g.icon} size={28} />
              <span className="max-w-full truncate text-xs leading-tight">{g.name}</span>
            </button>
          )
        })}
      </div>
      {emptyLabel && value && (
        <button type="button" data-testid="group-option-empty" className="btn-ghost mt-3 w-full !text-xs" onClick={() => onChange('')}>
          {emptyLabel}
        </button>
      )}
    </div>
  )
}

/** Finestra di scelta del gruppo: si chiude da sola appena si sceglie. */
export function GroupSheet({ title, groups, value, onChange, onClose, emptyLabel }: {
  title: string
  groups: KnownGroup[]
  value: string
  onChange: (id: string) => void
  onClose: () => void
  emptyLabel?: string
}) {
  return (
    <Sheet open onClose={onClose} title={title}>
      <GroupPicker groups={groups} value={value} emptyLabel={emptyLabel} onChange={(id) => { onChange(id); onClose() }} />
    </Sheet>
  )
}

/** Riga «Gruppo» dentro `.form-list`: mostra icona e nome del gruppo scelto e apre `GroupSheet`. */
export function GroupRow({ label = t('Gruppo'), groups, value, onChange, emptyLabel = t('Nessuno'), testId = 'tx-group', disabled }: {
  label?: string
  groups: KnownGroup[]
  value: string
  onChange: (id: string) => void
  emptyLabel?: string
  testId?: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const grp = groups.find((g) => g.id === value)
  return (
    <>
      <Row label={label} onClick={() => { if (!disabled) setOpen(true) }}>
        <span className={`flex items-center gap-2 py-1.5 text-[15px] ${disabled ? 'opacity-50' : ''}`} data-testid={testId}>
          {grp ? (
            <>
              <GroupAvatar name={grp.name} icon={grp.icon} size={24} />
              <span className="min-w-0 flex-1 truncate">{grp.name}</span>
            </>
          ) : (
            <span className="flex-1 text-muted/70">{emptyLabel}</span>
          )}
          <ChevronRight size={16} className="shrink-0 text-muted" />
        </span>
      </Row>
      {open && (
        <GroupSheet title={label} groups={groups} value={value} emptyLabel={emptyLabel}
          onChange={onChange} onClose={() => setOpen(false)} />
      )}
    </>
  )
}

/** Menu a tendina nativo (comodo su mobile) con la freccia, in stile "valore a destra". */
export function SelectField({ value, onChange, options, ariaLabel, className = plain }: {
  value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string; disabled?: boolean }>; ariaLabel?: string; className?: string
}) {
  return (
    <div className="relative">
      <select aria-label={ariaLabel} className={`${className} appearance-none pr-6`} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-muted" />
    </div>
  )
}

/** Titolo con proposte: mentre scrivi compaiono i titoli già usati che corrispondono. */
export function TitleRow({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { db } = useApp()
  const [focus, setFocus] = useState(false)
  // su iPhone toccare una proposta toglie prima il fuoco al campo: se la lista sparisse subito, il tocco andrebbe perso. Si chiude con un attimo di ritardo.
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(closeTimer.current), [])
  const list = useMemo(() => (focus ? titleSuggestions(db, value) : []), [db, value, focus])
  return (
    <Row label={t('Titolo')}>
      <input className={plain} placeholder={placeholder} value={value} autoComplete="off" autoCapitalize="sentences" role="combobox" aria-expanded={list.length > 0} aria-autocomplete="list" aria-label={t('Titolo')}
        onChange={(e) => { onChange(e.target.value); setFocus(true) }} onFocus={() => { clearTimeout(closeTimer.current); setFocus(true) }} onBlur={() => { closeTimer.current = setTimeout(() => setFocus(false), 250) }} />
      {list.length > 0 && (
        <ul role="listbox" aria-label={t('Titoli già usati')} className="mt-1 overflow-hidden rounded-medium bg-surface-container-low text-on-surface shadow-sm">
          {list.map((t) => (
            <li key={t} role="option" aria-selected={false}>
              <button type="button" className="block w-full truncate px-3 py-2 text-left text-[15px] state-layer"
                onMouseDown={(e) => e.preventDefault()} onClick={() => { clearTimeout(closeTimer.current); onChange(t); setFocus(false) }}>{t}</button>
            </li>
          ))}
        </ul>
      )}
    </Row>
  )
}
