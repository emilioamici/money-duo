import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Archive, ArchiveRestore, Keyboard, Loader2, LogOut, Pin, PinOff, Plus, RefreshCw } from 'lucide-react'
import { engine } from '../../sync/engine'
import { parseFamilyCode } from '../../sync/invite'
import { getGroups, subscribeGroups, updateGroup } from '../../groups/registry'
import { createGroup } from '../../groups/sync'
import { joinGroup } from '../../groups/join'
import { acceptPendingGroup, discoverGroups, dismissPendingGroup, getPendingGroups, subscribePendingGroups } from '../../groups/discover'
import { GroupScreen } from './GroupScreen'
import { SwipeRow } from '../SwipeRow'
import { MascotImg } from '../Mascots'
import { Field, GroupAvatar, Sheet } from '../ui'
import { combinePeople, dateRangeLabel } from '../../groups/model'
import { formatMoney } from '../../lib/format'
import { locale, t } from '../../i18n'

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e))

/**
 * Elenco dei gruppi: crea un gruppo, entra con un codice, apri un gruppo. Chi ha la famiglia lo trova come scheda della barra in basso (`embedded`);
 * un ospite (solo gruppi) lo vede come unica schermata dell'app.
 */
export function GroupsHome({ guest = false, embedded = false, onFamily, top, hideKeys }: { /** persone già nei saldi tra i membri (email): non si ripetono nel riquadro in cima */ hideKeys?: string[]; guest?: boolean; /** dentro l'app con la barra delle schede in basso */ embedded?: boolean; onFamily?: () => void; /** una sezione in cima, prima dei gruppi (in famiglia: i saldi tra i membri) */ top?: ReactNode }) {
  const groups = useSyncExternalStore(subscribeGroups, getGroups)
  const pendingGroups = useSyncExternalStore(subscribePendingGroups, getPendingGroups)
  const signedIn = useSyncExternalStore(engine.subscribe, () => !!engine.getSnapshot().signedIn)
  const email = useSyncExternalStore(engine.subscribe, () => engine.getSnapshot().email)
  const [openId, setOpenId] = useState<string | null>(null)
  const [mode, setMode] = useState<'new' | 'join' | null>(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState<string | null>(null)
  // i gruppi condivisi con me che mancano da questo dispositivo vengono proposti qui sopra per conferma esplicita
  const token = useSyncExternalStore(engine.subscribe, () => engine.currentToken())
  useEffect(() => { if (signedIn && token) void discoverGroups() }, [signedIn, !!token]) // eslint-disable-line react-hooks/exhaustive-deps
  const searchNow = async () => {
    setSearching(true); setFound(null)
    const n = await discoverGroups(true)
    setSearching(false)
    setFound(n ? t('Trovati {n} nuovi gruppi condivisi: scegli qui sopra se aggiungerli.', { n }) : t('Nessun altro gruppo condiviso con te. Se manca un gruppo, chiedi il link d\'invito a chi l\'ha creato.'))
  }

  if (openId && groups.some((g) => g.id === openId)) return <GroupScreen id={openId} embedded={embedded} onBack={() => setOpenId(null)} />
  // in cima i gruppi fissati, poi quelli con l'attività più recente (chi non l'ha ancora è in fondo, nell'ordine di creazione)
  const sorted = [...groups].sort((x, y) => (+!!y.pinned - +!!x.pinned) || (y.lastAt ?? '').localeCompare(x.lastAt ?? ''))
  const active = sorted.filter((g) => !g.archived)
  // chi mi deve e a chi devo, sommando i gruppi attivi
  const people = combinePeople(active.map((g) => g.people?.filter((p) => !hideKeys?.includes(p.key))))
  const owedToMe = people.filter((p) => p.amount > 0)
  const iOwe = people.filter((p) => p.amount < 0)
  const old = sorted.filter((g) => g.archived)
  const item = (g: (typeof groups)[number]) => (
    <li key={g.id} className="card overflow-hidden" data-testid="group-item" data-pinned={g.pinned ? '1' : undefined}>
      <SwipeRow testId="group-open" onTap={() => setOpenId(g.id)} buttonClass="flex w-full min-w-0 items-center gap-3 p-4 text-left active:bg-line/30" actionWidth={76}
        actions={[
          { label: g.pinned ? 'Stacca' : 'Fissa', ariaLabel: g.pinned ? 'Togli dai fissati' : 'Fissa in alto', icon: g.pinned ? <PinOff size={18} /> : <Pin size={18} />, className: 'bg-brand', onClick: () => updateGroup(g.id, { pinned: !g.pinned }) },
          { label: g.archived ? 'Ripristina' : 'Archivia', ariaLabel: g.archived ? 'Togli dall\'archivio' : 'Archivia il gruppo', icon: g.archived ? <ArchiveRestore size={18} /> : <Archive size={18} />, className: 'bg-trf', onClick: () => updateGroup(g.id, { archived: !g.archived }) },
        ]}>
        <GroupAvatar name={g.name} icon={g.icon} size={40} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5"><span className="block truncate font-bold">{g.name}</span>{g.pinned && <Pin size={13} className="shrink-0 text-brand" aria-label={t('Fissato in alto')} data-testid="group-pinned" />}</span>
          <span className="block truncate text-xs text-muted">{[dateRangeLabel(g.startsAt, g.endsAt, locale()), g.owner ? t('Creato da te') : t('Invitato'), g.closed ? t('chiuso') : ''].filter(Boolean).join(' · ')}</span>
          {g.net !== undefined && g.net !== 0 && <span className={`block text-xs font-semibold ${g.net > 0 ? 'text-inc' : 'text-exp'}`} data-testid="group-net">{g.net > 0 ? t('Ti devono {amount}', { amount: formatMoney(g.net) }) : t('Devi {amount}', { amount: formatMoney(-g.net) })}</span>}
        </span>
      </SwipeRow>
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
    <div className={`mx-auto flex max-w-lg flex-col px-4 pt-safe ${embedded ? 'pb-4' : 'min-h-dvh pb-10'}`}>
      <div className="flex items-center gap-2 pt-3">
        <h1 className="min-w-0 flex-1 text-3xl font-extrabold tracking-tight" data-testid="groups-title">{t('Gruppi')}</h1>
      </div>
      {top && <div className="mt-3" data-testid="groups-top">{top}</div>}
      {people.length > 0 && (
        <div className="card mt-3 space-y-3 p-4" data-testid="groups-people">
          {([[owedToMe, 'Ti devono', 'text-inc'], [iOwe, 'Devi a', 'text-exp']] as const).map(([list, title, tone]) => list.length > 0 && (
            <div key={title}>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{title === 'Ti devono' ? t('Ti devono') : t('Devi a')}</p>
              <ul className="mt-1 space-y-1">{list.map((p) => <li key={p.key} className="flex items-center justify-between gap-2 text-sm" data-testid="groups-person"><span className="truncate font-semibold">{p.name}</span><b className={`tabular-nums ${tone}`}>{formatMoney(Math.abs(p.amount))}</b></li>)}</ul>
            </div>
          ))}
        </div>
      )}
      {top && <h2 className="mt-6 text-xl font-extrabold tracking-tight" data-testid="groups-section">{t('I tuoi gruppi')}</h2>}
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

      {pendingGroups.length > 0 && (
        <div className="card mb-4 space-y-2 p-4" data-testid="groups-pending">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">{t('Gruppi condivisi trovati')}</p>
          <p className="text-xs text-muted">{t('Scegli se aggiungere questi gruppi condivisi con te.')}</p>
          <ul className="space-y-2">
            {pendingGroups.map((pg) => (
              <li key={pg.id} className="flex items-center gap-3 rounded-xl bg-bg p-2.5" data-testid="groups-pending-item">
                <GroupAvatar name={pg.name} icon={pg.icon} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{pg.name}</span>
                  {dateRangeLabel(pg.startsAt, pg.endsAt, locale()) && <span className="block truncate text-xs text-muted">{dateRangeLabel(pg.startsAt, pg.endsAt, locale())}</span>}
                </span>
                <div className="flex shrink-0 gap-1.5">
                  <button type="button" className="btn-soft !px-2.5 !py-1 !text-xs" data-testid="groups-pending-dismiss" onClick={() => dismissPendingGroup(pg.id)}>{t('Ignora')}</button>
                  <button type="button" className="btn-primary !px-2.5 !py-1 !text-xs" data-testid="groups-pending-accept" onClick={() => acceptPendingGroup(pg.id)}>{t('Aggiungi')}</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {active.length === 0 ? (
        <div className="py-8 text-center" data-testid="groups-empty">
          <MascotImg kind="pair" className="mx-auto mb-3 w-36" />
          <p className="font-bold">{old.length ? t('Nessun gruppo attivo') : t('Nessun gruppo')}</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{old.length ? t('I tuoi gruppi vecchi sono tra gli archiviati, qui sotto.') : t('Crea un gruppo per il prossimo viaggio, oppure entra con il codice che ti ha mandato un amico.')}</p>
        </div>
      ) : (
        <ul className="space-y-2" data-testid="groups-list">{active.map(item)}</ul>
      )}
      {signedIn && (
        <div className="mt-4 text-center">
          <button className="btn-ghost !text-xs" data-testid="groups-discover" disabled={searching} onClick={() => void searchNow()}>{searching ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}{t('Cerca i gruppi condivisi con me')}</button>
          {found && <p className="mt-1 text-xs text-muted" data-testid="groups-discover-msg">{found}</p>}
        </div>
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
          <Field label={t('Codice o link d\'invito')}><input className="input font-mono" autoFocus data-testid="group-code" autoCapitalize="none" autoCorrect="off" placeholder={t('Incolla qui')} value={code} onChange={(e) => setCode(e.target.value)} /></Field>
          {err && <p className="mt-2 text-sm font-medium text-exp" data-testid="group-err">{err}</p>}
        </Sheet>
      )}
      {err && !mode && <p className="mt-3 text-sm font-medium text-exp">{err}</p>}
    </div>
  )
}
