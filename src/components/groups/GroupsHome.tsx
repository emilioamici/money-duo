import { useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Keyboard, Loader2, LogOut, Plus, Users, X } from 'lucide-react'
import { engine } from '../../sync/engine'
import { parseFamilyCode } from '../../sync/invite'
import { getGroups, subscribeGroups } from '../../groups/registry'
import { createGroup } from '../../groups/sync'
import { joinGroup } from '../../groups/join'
import { GroupScreen } from './GroupScreen'
import { MascotImg } from '../Mascots'
import { Field, Sheet } from '../ui'
import { dateRangeLabel } from '../../groups/model'
import { locale, t } from '../../i18n'

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e))

/**
 * Elenco dei gruppi: crea un gruppo, entra con un codice, apri un gruppo. Chi ha la famiglia lo apre da un pulsante sopra le Transazioni;
 * un ospite (solo gruppi) lo vede come unica schermata dell'app.
 */
export function GroupsHome({ guest = false, onClose, onFamily }: { guest?: boolean; onClose?: () => void; onFamily?: () => void }) {
  const groups = useSyncExternalStore(subscribeGroups, getGroups)
  const signedIn = useSyncExternalStore(engine.subscribe, () => !!engine.getSnapshot().signedIn)
  const email = useSyncExternalStore(engine.subscribe, () => engine.getSnapshot().email)
  const [openId, setOpenId] = useState<string | null>(null)
  const [mode, setMode] = useState<'new' | 'join' | null>(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  if (openId && groups.some((g) => g.id === openId)) return <GroupScreen id={openId} onBack={() => setOpenId(null)} />
  const active = groups.filter((g) => !g.archived)
  const old = groups.filter((g) => g.archived)
  const item = (g: (typeof groups)[number]) => (
    <li key={g.id}>
      <button className="card flex w-full items-center gap-3 p-4 text-left active:bg-line/30" data-testid="group-item" onClick={() => setOpenId(g.id)}>
        <Users className="shrink-0 text-brand" />
        <span className="min-w-0 flex-1"><span className="block truncate font-bold">{g.name}</span><span className="text-xs text-muted">{[dateRangeLabel(g.startsAt, g.endsAt, locale()), g.owner ? t('Creato da te') : t('Invitato'), g.closed ? t('chiuso') : ''].filter(Boolean).join(' · ')}</span></span>
      </button>
    </li>
  )

  const guard = async (fn: () => Promise<void>) => { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(msg(e)) } finally { setBusy(false) } }
  const create = () => guard(async () => { const id = await createGroup(name); setMode(null); setName(''); setOpenId(id) })
  const join = () => guard(async () => {
    const id = parseFamilyCode(code)
    if (!id) throw new Error(t('Il codice non è valido: incolla il codice o il link d\'invito che ti ha mandato chi ha creato il gruppo.'))
    const gid = await joinGroup(id); setMode(null); setCode(''); setOpenId(gid)
  })

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pb-10 pt-safe">
      <div className="flex items-center gap-2 pt-3">
        <h1 className="min-w-0 flex-1 text-3xl font-extrabold tracking-tight" data-testid="groups-title">{t('Gruppi')}</h1>
        {onClose && <button className="icon-btn" aria-label={t('Chiudi')} data-testid="groups-close" onClick={onClose}><X size={22} /></button>}
      </div>
      <p className="mb-4 mt-1 text-sm text-muted">{t('Dividi le spese di un viaggio o di un evento con altre persone, anche senza che abbiano Money Duo: entrano con il loro account Google.')}</p>

      {!signedIn && (
        <div className="mb-4 rounded-xl bg-warn/15 p-3 text-sm text-warn" data-testid="groups-login">
          <p>{t('Accedi con Google per aprire, creare o sincronizzare i gruppi.')}</p>
          <button className="btn-soft mt-2 !text-xs" onClick={() => void engine.signIn()}>{t('Accedi con Google')}</button>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2">
        <button className="btn-primary" data-testid="group-new" disabled={!signedIn} onClick={() => setMode('new')}><Plus size={18} />{t('Nuovo gruppo')}</button>
        <button className="btn-soft" data-testid="group-join" disabled={!signedIn} onClick={() => setMode('join')}><Keyboard size={18} />{t('Ho un codice')}</button>
      </div>

      {active.length === 0 ? (
        <div className="py-8 text-center" data-testid="groups-empty">
          <MascotImg kind="pair" className="mx-auto mb-3 w-36" />
          <p className="font-bold">{old.length ? t('Nessun gruppo attivo') : t('Nessun gruppo')}</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{old.length ? t('I tuoi gruppi vecchi sono tra gli archiviati, qui sotto.') : t('Crea un gruppo per il prossimo viaggio, oppure entra con il codice che ti ha mandato un amico.')}</p>
        </div>
      ) : (
        <ul className="space-y-2" data-testid="groups-list">{active.map(item)}</ul>
      )}
      {old.length > 0 && (
        <details className="mt-6" data-testid="groups-archived">
          <summary className="cursor-pointer text-sm font-semibold text-muted">{t('Archiviati ({n})', { n: old.length })}</summary>
          <ul className="mt-2 space-y-2" data-testid="groups-archived-list">{old.map(item)}</ul>
        </details>
      )}

      {guest && (
        <div className="mt-8 space-y-2 border-t border-line pt-4 text-center text-xs text-muted">
          <p>{email ? t('Sei dentro come {email}.', { email }) : ''}</p>
          {onFamily && <button className="btn-soft w-full" data-testid="guest-family" onClick={onFamily}>{t('Usa Money Duo anche per le mie spese')}</button>}
          <button className="btn-ghost w-full !text-xs" data-testid="guest-signout" onClick={() => void engine.signOut()}><LogOut size={14} />{t('Esci')}</button>
        </div>
      )}

      {mode === 'new' && (
        <Sheet open onClose={() => setMode(null)} title={t('Nuovo gruppo')} footer={<button className="btn-primary w-full" data-testid="group-create" disabled={busy || !name.trim()} onClick={() => void create()}>{busy ? <Loader2 size={18} className="animate-spin" /> : null}{t('Crea il gruppo')}</button>}>
          <Field label={t('Nome del gruppo')} hint={t('Per esempio il viaggio o l\'evento. Poi inviti le persone dal gruppo.')}><input className="input" autoFocus data-testid="group-name" placeholder={t('Es. Viaggio in Grecia')} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <p className="text-xs text-muted">{t('Il gruppo è un file nel tuo Google Drive: lo vedono solo le persone che inviti.')}</p>
          {err && <p className="mt-2 text-sm font-medium text-exp" data-testid="group-err">{err}</p>}
        </Sheet>
      )}
      {mode === 'join' && (
        <Sheet open onClose={() => setMode(null)} title={t('Entra in un gruppo')} footer={<button className="btn-primary w-full" data-testid="group-join-go" disabled={busy || !code.trim()} onClick={() => void join()}>{busy ? <Loader2 size={18} className="animate-spin" /> : null}{t('Entra')}</button>}>
          <Field label={t('Codice o link d\'invito')}><input className="input font-mono !text-xs" autoFocus data-testid="group-code" autoCapitalize="none" autoCorrect="off" placeholder={t('Incolla qui')} value={code} onChange={(e) => setCode(e.target.value)} /></Field>
          {err && <p className="mt-2 text-sm font-medium text-exp" data-testid="group-err">{err}</p>}
        </Sheet>
      )}
      {err && !mode && <p className="mt-3 text-sm font-medium text-exp">{err}</p>}
    </div>
  )
}

/** L'elenco dei gruppi a tutto schermo, sopra la barra di navigazione (si monta direttamente nella pagina, fuori dalle schede animate). */
export function GroupsOverlay({ onClose }: { onClose: () => void }) {
  return createPortal(<div className="fixed inset-0 z-40 overflow-y-auto bg-bg" data-testid="groups-overlay"><GroupsHome onClose={onClose} /></div>, document.body)
}
