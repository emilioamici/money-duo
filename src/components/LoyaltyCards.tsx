import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Keyboard, Pencil, ScanBarcode, Trash2 } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { nowIso, uid } from '../lib/ids'
import { CARD_COLORS, FORMATS, FORMAT_LABEL, codeProblem, findCardByCode, guessFormat, inkOn, sortedCards } from '../lib/loyalty'
import { deleteLoyaltyCard, saveLoyaltyCard } from '../lib/mutations'
import type { LoyaltyCard, LoyaltyFormat } from '../types'
import { Barcode } from './Barcode'
import { CardScanner } from './CardScanner'
import { ask } from './dialogs'
import { MascotImg } from './Mascots'
import { Field, Sheet } from './ui'
import { t } from '../i18n'

type View = { k: 'list' } | { k: 'scan' } | { k: 'form'; card?: LoyaltyCard; code?: string; format?: LoyaltyFormat } | { k: 'card'; id: string }

/** Carte fedeltà della famiglia: elenco, codice a barre da mostrare alla cassa, aggiunta con la fotocamera o a mano. */
export function LoyaltySheet({ onClose }: { onClose: () => void }) {
  const { db } = useApp()
  const [view, setView] = useState<View>({ k: 'list' })
  const open = view.k === 'card' ? db.loyaltyCards.find((c) => c.id === view.id) : undefined
  const title = view.k === 'card' && open ? open.name : view.k === 'scan' ? t('Aggiungi una carta') : view.k === 'form' ? (view.card ? t('Modifica carta') : t('Nuova carta')) : t('Carte fedeltà')
  return (
    <Sheet open onClose={onClose} title={title}>
      {view.k === 'list' && <List onOpen={(id) => setView({ k: 'card', id })} onScan={() => setView({ k: 'scan' })} onManual={() => setView({ k: 'form' })} />}
      {view.k === 'scan' && (
        <>
          <button className="btn-ghost mb-3 !px-2" onClick={() => setView({ k: 'list' })}><ArrowLeft size={18} />{t('Carte fedeltà')}</button>
          <CardScanner onResult={(code, format) => setView({ k: 'form', code, format })} />
          <button className="btn-soft mt-4 w-full" data-testid="manual-entry" onClick={() => setView({ k: 'form' })}><Keyboard size={18} />{t('Inserisci il codice a mano')}</button>
        </>
      )}
      {view.k === 'form' && <Form {...view} onBack={() => setView(view.card ? { k: 'card', id: view.card.id } : { k: 'list' })} onSaved={(id) => setView({ k: 'card', id })} />}
      {view.k === 'card' && (open
        ? <CardView card={open} onBack={() => setView({ k: 'list' })} onEdit={() => setView({ k: 'form', card: open })} onDeleted={() => setView({ k: 'list' })} />
        : <button className="btn-ghost" onClick={() => setView({ k: 'list' })}><ArrowLeft size={18} />{t('Carte fedeltà')}</button>)}
    </Sheet>
  )
}

function List({ onOpen, onScan, onManual }: { onOpen: (id: string) => void; onScan: () => void; onManual: () => void }) {
  const { db } = useApp()
  const cards = useMemo(() => sortedCards(db.loyaltyCards), [db.loyaltyCards])
  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-2">
        <button className="btn-primary" data-testid="add-scan" onClick={onScan}><ScanBarcode size={18} />{t('Scansiona una carta')}</button>
        <button className="btn-soft" data-testid="add-manual" onClick={onManual}><Keyboard size={18} />{t('A mano')}</button>
      </div>
      {cards.length === 0 ? (
        <div className="py-6 text-center" data-testid="loyalty-empty">
          <MascotImg kind="pair" className="mx-auto mb-3 w-36" />
          <p className="font-bold">{t('Nessuna carta fedeltà')}</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{t('Inquadra una carta con la fotocamera e la tieni qui, per tutta la famiglia: alla cassa basta aprirla e mostrare il codice.')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {cards.map((c) => (
            <button key={c.id} data-testid="loyalty-tile" onClick={() => onOpen(c.id)} className="flex aspect-[3/2] flex-col justify-between rounded-2xl p-3 text-left shadow-sm transition active:scale-[0.97]"
              style={{ background: c.color, color: inkOn(c.color) }}>
              <span className="line-clamp-2 text-base font-bold leading-tight">{c.name}</span>
              <span className="truncate text-[11px] font-medium opacity-80">{FORMAT_LABEL[c.format]} · {c.code.slice(-6)}</span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-4 text-center text-xs text-muted">{t('Le carte sono di tutta la famiglia: le può aggiungere, modificare ed eliminare chiunque.')}</p>
    </div>
  )
}

function CardView({ card, onBack, onEdit, onDeleted }: { card: LoyaltyCard; onBack: () => void; onEdit: () => void; onDeleted: () => void }) {
  const { commit } = useApp()
  // schermo acceso mentre si mostra il codice alla cassa (dove il browser lo permette)
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    void nav.wakeLock?.request('screen').then((l) => { lock = l }).catch(() => undefined)
    return () => { void lock?.release().catch(() => undefined) }
  }, [])
  const remove = async () => {
    if (await ask({ title: t('Eliminare la carta?'), message: t('«{name}» sparisce per tutta la famiglia.', { name: card.name }), ok: t('Elimina'), danger: true })) { commit((d) => deleteLoyaltyCard(d, card.id)); onDeleted() }
  }
  return (
    <div>
      <button className="btn-ghost mb-3 !px-2" onClick={onBack}><ArrowLeft size={18} />{t('Carte fedeltà')}</button>
      <div className="rounded-2xl p-3" style={{ background: card.color }}>
        <Barcode code={card.code} format={card.format} />
      </div>
      <p className="mt-3 break-all text-center font-mono text-lg font-semibold tracking-wider" data-testid="card-code">{card.code}</p>
      <p className="text-center text-xs text-muted">{FORMAT_LABEL[card.format]}</p>
      <div className="mt-4 flex gap-2">
        <button className="btn-soft flex-1" onClick={onEdit}><Pencil size={16} />{t('Modifica')}</button>
        <button className="btn-danger" aria-label={t('Elimina')} onClick={() => void remove()}><Trash2 size={18} /></button>
      </div>
    </div>
  )
}

function Form({ card, code: codeIn, format: formatIn, onBack, onSaved }: { card?: LoyaltyCard; code?: string; format?: LoyaltyFormat; onBack: () => void; onSaved: (id: string) => void }) {
  const { db, commit, me } = useApp()
  const [name, setName] = useState(card?.name ?? '')
  const [code, setCode] = useState(card?.code ?? codeIn ?? '')
  const [format, setFormat] = useState<LoyaltyFormat>(card?.format ?? formatIn ?? 'code128')
  const [formatTouched, setFormatTouched] = useState(!!card || !!formatIn)
  const [color, setColor] = useState(card?.color ?? CARD_COLORS[(db.loyaltyCards.length) % CARD_COLORS.length])
  const [error, setError] = useState('')
  const [invalid, setInvalid] = useState(false)
  const problem = code.trim() ? codeProblem(format, code) : null
  const dup = !card ? findCardByCode(db.loyaltyCards, code, format) : undefined

  const changeCode = (v: string) => {
    setCode(v); setError('')
    if (!formatTouched) setFormat(guessFormat(v))   // a mano il formato si propone da solo, finché non lo scegli tu
  }

  const save = () => {
    if (!name.trim()) return setError(t('Dai un nome alla carta.'))
    const p = codeProblem(format, code)
    if (p) return setError(p === 'vuoto' ? t('Inserisci il codice.') : t('Il codice non è valido per il formato {f}: controlla le cifre o scegli un altro formato.', { f: FORMAT_LABEL[format] }))
    if (invalid) return setError(t('Questo codice non si può scrivere nel formato scelto.'))
    if (dup) return onSaved(dup.id)
    const now = nowIso()
    const next: LoyaltyCard = { id: card?.id ?? uid(), name: name.trim(), code: code.trim(), format, color, by: card?.by ?? me?.id ?? null, createdAt: card?.createdAt ?? now, updatedAt: now }
    commit((d) => saveLoyaltyCard(d, next))
    onSaved(next.id)
  }

  return (
    <div>
      <button className="btn-ghost mb-3 !px-2" onClick={onBack}><ArrowLeft size={18} />{card ? card.name : t('Carte fedeltà')}</button>
      {codeIn && !card && <p className="mb-3 rounded-xl bg-inc/10 p-3 text-sm text-inc" data-testid="scan-ok">{t('Codice letto: {code}. Dai un nome alla carta e salva.', { code: codeIn })}</p>}
      <Field label={t('Nome della carta')}><input className="input" data-testid="card-name" autoFocus placeholder={t('Es. Supermercato')} value={name} onChange={(e) => { setName(e.target.value); setError('') }} /></Field>
      <Field label={t('Codice')}><input className="input font-mono" data-testid="card-code-input" inputMode="text" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="8001234567890" value={code} onChange={(e) => changeCode(e.target.value)} /></Field>
      <Field label={t('Formato')}>
        <select className="input" data-testid="card-format" value={format} onChange={(e) => { setFormat(e.target.value as LoyaltyFormat); setFormatTouched(true); setError('') }}>
          {FORMATS.map((f) => <option key={f} value={f}>{FORMAT_LABEL[f]}</option>)}
        </select>
      </Field>
      {code.trim() && !problem && <div className="mb-4"><Barcode code={code.trim()} format={format} onInvalid={setInvalid} /></div>}
      {problem && problem !== 'vuoto' && <p className="mb-3 text-sm font-medium text-exp" data-testid="card-problem">{t('Il codice non è valido per il formato {f}: controlla le cifre o scegli un altro formato.', { f: FORMAT_LABEL[format] })}</p>}
      <Field label={t('Colore')}>
        <div className="flex flex-wrap gap-2">
          {CARD_COLORS.map((c) => (
            <button key={c} type="button" aria-label={c} aria-pressed={color === c} onClick={() => setColor(c)} className={`h-9 w-9 rounded-full border-2 ${color === c ? 'border-ink' : 'border-transparent'}`} style={{ background: c }} />
          ))}
        </div>
      </Field>
      {dup && <p className="mb-3 rounded-xl bg-warn/15 p-3 text-sm text-warn" data-testid="card-dup">{t('Questa carta c\'è già: «{name}». Salvando ti apro quella.', { name: dup.name })}</p>}
      {error && <p className="mb-3 text-sm font-medium text-exp" data-testid="card-error">{error}</p>}
      <button className="btn-primary w-full" data-testid="card-save" onClick={save}>{t('Salva')}</button>
    </div>
  )
}
