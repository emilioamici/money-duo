import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ImageUp, Keyboard, Loader2, Pencil, ScanBarcode, Search, Trash2 } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { nowIso, uid } from '../lib/ids'
import { CARD_COLORS, FORMATS, FORMAT_LABEL, codeProblem, findCardByCode, guessFormat, inkOn, sortedCards } from '../lib/loyalty'
import { deleteLoyaltyCard, saveLoyaltyCard } from '../lib/mutations'
import type { LoyaltyCard, LoyaltyFormat } from '../types'
import { searchLogos, type LogoCandidate } from '../lib/logoSearch'
import { readCodeFromPhoto } from '../lib/photoScan'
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
    <Sheet open onClose={onClose} title={title} full={view.k === 'card'}>
      {view.k === 'list' && <List onOpen={(id) => setView({ k: 'card', id })} onScan={() => setView({ k: 'scan' })} onManual={() => setView({ k: 'form' })} onFound={(code, format) => setView({ k: 'form', code, format })} />}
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

function List({ onOpen, onScan, onManual, onFound }: { onOpen: (id: string) => void; onScan: () => void; onManual: () => void; onFound: (code: string, format: LoyaltyFormat) => void }) {
  const { db } = useApp()
  const cards = useMemo(() => sortedCards(db.loyaltyCards), [db.loyaltyCards])
  const file = useRef<HTMLInputElement>(null)
  const [reading, setReading] = useState(false)
  const [photoError, setPhotoError] = useState('')
  // terza via: una foto dalla galleria (per esempio lo screenshot di una carta digitale) da cui leggere il codice
  const fromPhoto = async (f: File) => {
    setPhotoError(''); setReading(true)
    try {
      const r = await readCodeFromPhoto(f)
      if (r) onFound(r.code, r.format); else setPhotoError(t('Non trovo nessun codice a barre o QR in questa foto. Prova con una foto più nitida e ben inquadrata, oppure scrivi il codice a mano.'))
    } catch { setPhotoError(t('Non riesco a leggere questa foto: scegline un\'altra o scrivi il codice a mano.')) } finally { setReading(false) }
  }
  return (
    <div>
      <div className="mb-4 space-y-2">
        <button className="btn-primary w-full" data-testid="add-scan" onClick={onScan}><ScanBarcode size={18} />{t('Scansiona una carta')}</button>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-soft" data-testid="add-photo" disabled={reading} onClick={() => file.current?.click()}>{reading ? <Loader2 size={18} className="animate-spin" /> : <ImageUp size={18} />}{t('Da una foto')}</button>
          <button className="btn-soft" data-testid="add-manual" onClick={onManual}><Keyboard size={18} />{t('A mano')}</button>
        </div>
        <input ref={file} type="file" accept="image/*" hidden data-testid="photo-input" onChange={(e) => { const f = e.target.files?.[0]; if (f) void fromPhoto(f); e.target.value = '' }} />
        {photoError && <p className="rounded-xl bg-warn/15 p-3 text-sm text-warn" data-testid="photo-error">{photoError}</p>}
      </div>
      {cards.length === 0 ? (
        <div className="py-6 text-center" data-testid="loyalty-empty">
          <MascotImg kind="sleep" className="mx-auto mb-3 w-40" />
          <p className="font-bold">{t('Nessuna carta fedeltà')}</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{t('Inquadra una carta con la fotocamera e la tieni qui, per tutta la famiglia: alla cassa basta aprirla e mostrare il codice.')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {cards.map((c) => (
            <button key={c.id} data-testid="loyalty-tile" onClick={() => onOpen(c.id)} className="flex aspect-[3/2] flex-col justify-between rounded-2xl p-3 text-left shadow-sm transition active:scale-[0.97]"
              style={{ background: c.color, color: inkOn(c.color) }}>
              <span className="flex items-start gap-2">
                {c.logo && <img src={c.logo} alt="" data-testid="tile-logo" className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-0.5" />}
                <span className="line-clamp-2 text-base font-bold leading-tight">{c.name}</span>
              </span>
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
    <div className="flex min-h-full flex-col">
      {/* il codice sta in alto, grande e al centro, su fondo bianco */}
      <div className="rounded-2xl p-3" style={{ background: card.color }}>
        {card.logo && <img src={card.logo} alt="" data-testid="card-logo" className="mx-auto mb-2 h-14 w-auto max-w-[70%] rounded-lg bg-white object-contain p-1" />}
        <Barcode code={card.code} format={card.format} />
      </div>
      <p className="mt-4 break-all text-center font-mono text-2xl font-semibold tracking-wider" data-testid="card-code">{card.code}</p>
      <p className="text-center text-xs text-muted">{FORMAT_LABEL[card.format]}</p>
      <div className="mt-auto flex gap-2 pt-6">
        <button className="btn-ghost" aria-label={t('Carte fedeltà')} data-testid="card-back" onClick={onBack}><ArrowLeft size={18} />{t('Carte')}</button>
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
  const [logo, setLogo] = useState<string | undefined>(card?.logo)
  const [searching, setSearching] = useState(false)
  const [cands, setCands] = useState<{ list: LogoCandidate[]; save: boolean } | null>(null)
  const [logoMsg, setLogoMsg] = useState('')
  const declined = useRef('')   // il nome per cui hai già detto «senza logo»: non si ripropone
  const problem = code.trim() ? codeProblem(format, code) : null
  const dup = !card ? findCardByCode(db.loyaltyCards, code, format) : undefined

  const changeCode = (v: string) => {
    setCode(v); setError('')
    if (!formatTouched) setFormat(guessFormat(v))   // a mano il formato si propone da solo, finché non lo scegli tu
  }

  const persist = (logoValue: string | undefined) => {
    const now = nowIso()
    const next: LoyaltyCard = { id: card?.id ?? uid(), name: name.trim(), code: code.trim(), format, color, ...(logoValue ? { logo: logoValue } : {}), by: card?.by ?? me?.id ?? null, createdAt: card?.createdAt ?? now, updatedAt: now }
    commit((d) => saveLoyaltyCard(d, next))
    onSaved(next.id)
  }

  /** Cerca il logo online per il nome scritto. `save`: dopo la scelta si salva anche la carta (ricerca automatica al salvataggio). */
  const findLogo = async (save: boolean) => {
    setLogoMsg(''); setSearching(true)
    let list: LogoCandidate[] = []
    let failed = false
    try { list = await searchLogos(name) } catch { failed = true }
    setSearching(false)
    if (list.length) { setCands({ list, save }); return }
    if (save) persist(undefined)
    else setLogoMsg(failed ? t('Non riesco a contattare il servizio dei loghi (rete assente o servizio occupato): riprova più tardi, oppure salva la carta senza.') : t('Non trovo il logo di «{name}»: puoi salvare la carta senza.', { name: name.trim() }))
  }

  const save = () => {
    if (!name.trim()) return setError(t('Dai un nome alla carta.'))
    const p = codeProblem(format, code)
    if (p) return setError(p === 'vuoto' ? t('Inserisci il codice.') : t('Il codice non è valido per il formato {f}: controlla le cifre o scegli un altro formato.', { f: FORMAT_LABEL[format] }))
    if (invalid) return setError(t('Questo codice non si può scrivere nel formato scelto.'))
    if (dup) return onSaved(dup.id)
    // una carta nuova senza logo: lo cerco io, e te lo propongo da accettare
    if (!card && !logo && name.trim().length >= 2 && declined.current !== name.trim()) { void findLogo(true); return }
    persist(logo)
  }

  const pick = (c: LogoCandidate | null) => {
    const wasSave = cands?.save ?? false
    setCands(null)
    if (c) setLogo(c.dataUrl); else declined.current = name.trim()
    if (wasSave) persist(c?.dataUrl ?? logo)
  }

  return (
    <div>
      <button className="btn-ghost mb-3 !px-2" onClick={onBack}><ArrowLeft size={18} />{card ? card.name : t('Carte fedeltà')}</button>
      {codeIn && !card && <p className="mb-3 rounded-xl bg-inc/10 p-3 text-sm text-inc" data-testid="scan-ok">{t('Codice letto: {code}. Dai un nome alla carta e salva.', { code: codeIn })}</p>}
      <Field label={t('Nome della carta')}><input className="input" data-testid="card-name" autoFocus placeholder={t('Es. Supermercato')} value={name} onChange={(e) => { setName(e.target.value); setError('') }} /></Field>
      <div className="-mt-2 mb-4" data-testid="logo-row">
        <div className="flex items-center gap-2">
          {logo && <img src={logo} alt="" data-testid="form-logo" className="h-10 w-10 shrink-0 rounded-lg border border-line bg-white object-contain p-0.5" />}
          <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" data-testid="find-logo" disabled={searching || name.trim().length < 2} onClick={() => void findLogo(false)}>
            {searching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}{logo ? t('Cambia logo') : t('Cerca il logo online')}
          </button>
          {logo && <button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" data-testid="remove-logo" onClick={() => { setLogo(undefined); setLogoMsg('') }}>{t('Togli logo')}</button>}
        </div>
        {logoMsg && <p className="mt-1.5 text-xs text-muted" data-testid="logo-msg">{logoMsg}</p>}
      </div>
      <Field label={t('Codice')}><input className="input font-mono" data-testid="card-code-input" inputMode="text" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="8001234567890" value={code} onChange={(e) => changeCode(e.target.value)} /></Field>
      <Field label={t('Formato')}>
        <select className="input" data-testid="card-format" value={format} onChange={(e) => { setFormat(e.target.value as LoyaltyFormat); setFormatTouched(true); setError('') }}>
          {FORMATS.map((f) => <option key={f} value={f}>{FORMAT_LABEL[f]}</option>)}
        </select>
      </Field>
      {code.trim() && !problem && <div className="mb-4"><Barcode code={code.trim()} format={format} onInvalid={setInvalid} /></div>}
      {problem && problem !== 'vuoto' && <p className="mb-3 text-sm font-medium text-exp" data-testid="card-problem">{t('Il codice non è valido per il formato {f}: controlla le cifre o scegli un altro formato.', { f: FORMAT_LABEL[format] })}</p>}
      <Field label={t('Colore')}>
        <div className="flex flex-wrap items-center gap-2" data-testid="color-picker">
          {CARD_COLORS.map((c) => (
            <button key={c} type="button" aria-label={c} aria-pressed={color.toLowerCase() === c.toLowerCase()} onClick={() => setColor(c)} className={`h-9 w-9 rounded-full border-2 ${color.toLowerCase() === c.toLowerCase() ? 'border-ink' : 'border-transparent'}`} style={{ background: c }} />
          ))}
          {/* un colore a piacere, con il selettore del dispositivo */}
          <label className={`relative flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 text-xs font-bold ${CARD_COLORS.some((c) => c.toLowerCase() === color.toLowerCase()) ? 'border-line text-muted' : 'border-ink'}`}
            style={{ background: CARD_COLORS.some((c) => c.toLowerCase() === color.toLowerCase()) ? undefined : color, color: CARD_COLORS.some((c) => c.toLowerCase() === color.toLowerCase()) ? undefined : inkOn(color) }} title={t('Altro colore')}>
            +<input type="color" data-testid="color-custom" aria-label={t('Altro colore')} value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </label>
        </div>
      </Field>
      {dup && <p className="mb-3 rounded-xl bg-warn/15 p-3 text-sm text-warn" data-testid="card-dup">{t('Questa carta c\'è già: «{name}». Salvando ti apro quella.', { name: dup.name })}</p>}
      {error && <p className="mb-3 text-sm font-medium text-exp" data-testid="card-error">{error}</p>}
      <button className="btn-primary w-full" data-testid="card-save" disabled={searching} onClick={save}>{searching ? <><Loader2 size={18} className="animate-spin" />{t('Cerco il logo…')}</> : t('Salva')}</button>
      {cands && <LogoPicker name={name.trim()} list={cands.list} onPick={pick} />}
    </div>
  )
}

/** Popup: il logo (o i loghi) trovato online per il nome della carta, da accettare oppure no. */
function LogoPicker({ name, list, onPick }: { name: string; list: LogoCandidate[]; onPick: (c: LogoCandidate | null) => void }) {
  const [i, setI] = useState(0)
  return (
    <Sheet open onClose={() => onPick(null)} title={t('Logo di «{name}»', { name })}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" data-testid="logo-no" onClick={() => onPick(null)}>{t('Senza logo')}</button><button className="btn-primary flex-1" data-testid="logo-yes" onClick={() => onPick(list[i])}>{t('Usa questo logo')}</button></div>}>
      <p className="mb-3 text-sm text-muted">{list.length === 1 ? t('Ho trovato questo logo online. Lo uso per la carta?') : t('Ho trovato questi loghi online. Scegli quello giusto, oppure salva senza.')}</p>
      <div className="grid grid-cols-2 gap-2" data-testid="logo-candidates">
        {list.map((c, k) => (
          <button key={c.id} type="button" data-testid="logo-candidate" aria-pressed={i === k} onClick={() => setI(k)} className={`rounded-2xl border-2 p-2 text-center transition ${i === k ? 'border-brand bg-brand/10' : 'border-line'}`}>
            <img src={c.dataUrl} alt="" className="mx-auto h-20 w-full rounded-lg bg-white object-contain p-1" />
            <span className="mt-1 block truncate text-sm font-semibold">{c.label}</span>
            {c.description && <span className="line-clamp-2 block text-[11px] leading-tight text-muted">{c.description}</span>}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-muted">{t('Trovato su Wikidata / Wikimedia Commons.')}</p>
    </Sheet>
  )
}
