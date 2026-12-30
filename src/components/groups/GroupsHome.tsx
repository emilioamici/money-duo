import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Archive, ArchiveRestore, Check, Loader2, LogOut, Mail, Pin, PinOff, Plus, RefreshCw, Users, X, Zap } from 'lucide-react'
import { AnimatePresence, m } from 'framer-motion'
import { engine } from '../../sync/engine'
import { clearLeft, getGroups, markLeft, removeGroup, subscribeGroups, updateGroup } from '../../groups/registry'
import { createGroup, forgetGroupSync, groupSync, syncAllGroups } from '../../groups/sync'
import { discoverGroups } from '../../groups/discover'
import { GroupScreen } from './GroupScreen'
import { QuickSplitSheet } from './QuickSplitSheet'
import { SwipeRow } from '../SwipeRow'
import { MascotImg } from '../Mascots'
import { Field, GroupAvatar, Sheet } from '../ui'
import { ask } from '../dialogs'
import { combinePeople, dateRangeLabel } from '../../groups/model'
import { formatMoney } from '../../lib/format'
import { locale, t } from '../../i18n'

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e))

/**
 * Elenco dei gruppi: crea un gruppo (normale o split rapido) dal tasto +, apri un gruppo. Chi ha la famiglia lo trova come scheda della barra in basso (`embedded`);
 * un ospite (solo gruppi) lo vede come unica schermata dell'app.
 */
export function GroupsHome({ guest = false, embedded = false, onFamily, top, hideKeys, onOpenChange }: { /** persone già nei saldi tra i membri (email): non si ripetono nel riquadro in cima */ hideKeys?: string[]; guest?: boolean; /** dentro l'app con la barra delle schede in basso */ embedded?: boolean; onFamily?: () => void; /** una sezione in cima, prima dei gruppi (in famiglia: i saldi tra i membri) */ top?: ReactNode; /** notifica l'app quando un gruppo è aperto (così nasconde il FAB +) */ onOpenChange?: (open: boolean) => void }) {
  const groups = useSyncExternalStore(subscribeGroups, getGroups)
  const signedIn = useSyncExternalStore(engine.subscribe, () => !!engine.getSnapshot().signedIn)
  const email = useSyncExternalStore(engine.subscribe, () => engine.getSnapshot().email)
  const [openId, setOpenId] = useState<string | null>(null)
  const [mode, setMode] = useState<'new' | 'quick' | null>(null)
  const [fabOpen, setFabOpen] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState<string | null>(null)
  const [quickWarn, setQuickWarn] = useState('')
  const isOpen = !!openId && groups.some((g) => g.id === openId)
  useEffect(() => { onOpenChange?.(isOpen); return () => onOpenChange?.(false) }, [isOpen, onOpenChange])
  useEffect(() => {
    const openNew = () => { if (signedIn) setMode('new') }
    const openQuick = () => { if (signedIn) setMode('quick') }
    window.addEventListener('moneyduo:new-group', openNew)
    window.addEventListener('moneyduo:new-quick-group', openQuick)
    return () => {
      window.removeEventListener('moneyduo:new-group', openNew)
      window.removeEventListener('moneyduo:new-quick-group', openQuick)
    }
  }, [signedIn])
  // entrando nella tab: si cercano i gruppi condivisi con me (nuovi inviti, telefono nuovo, uscita da Google, dati del sito cancellati) e si aggiornano tutti, così anche i saldi sono freschi
  const token = useSyncExternalStore(engine.subscribe, () => engine.currentToken())
  useEffect(() => { if (signedIn && token) void discoverGroups().then(() => syncAllGroups()) }, [signedIn, !!token]) // eslint-disable-line react-hooks/exhaustive-deps
  const searchNow = async () => {
    setSearching(true); setFound(null)
    const n = await discoverGroups(true)
    setSearching(false)
    setFound(n ? t('Inviti trovati: {n}.', { n }) : t('Nessun nuovo invito. Se ne manca uno, chiedi a chi ha creato il gruppo di invitarti con la tua email Google.'))
    void syncAllGroups()
  }
  const accept = (id: string) => { clearLeft(id); updateGroup(id, { pending: false }); void groupSync(id).syncNow(); setOpenId(id) }
  const decline = async (id: string, name: string) => {
    if (!(await ask({ title: t('Rifiutare l\'invito a «{name}»?', { name }), message: t('Lo togli da questo elenco: non entri nel gruppo e non ti viene riproposto.'), ok: t('Rifiuta'), danger: true }))) return
    markLeft(id); forgetGroupSync(id); removeGroup(id)
  }

  if (isOpen && openId) return <GroupScreen id={openId} embedded={embedded} initialShareMsg={quickWarn || undefined} onBack={() => { setOpenId(null); setQuickWarn('') }} />
  // in cima i gruppi fissati, poi quelli con l'attività più recente (chi non l'ha ancora è in fondo, nell'ordine di creazione)
  const sorted = [...groups].sort((x, y) => (+!!y.pinned - +!!x.pinned) || (y.lastAt ?? '').localeCompare(x.lastAt ?? ''))
  const invites = sorted.filter((g) => g.pending)
  const active = sorted.filter((g) => !g.archived && !g.pending)
  // chi mi deve e a chi devo, sommando i gruppi attivi
  const people = combinePeople(active.map((g) => g.people?.filter((p) => !hideKeys?.includes(p.key))))
  const owedToMe = people.filter((p) => p.amount > 0)
  const iOwe = people.filter((p) => p.amount < 0)
  const old = sorted.filter((g) => g.archived && !g.pending)
  const item = (g: (typeof groups)[number]) => (
    <li key={g.id} className="card overflow-hidden" data-testid="group-item" data-pinned={g.pinned ? '1' : undefined}>
      <SwipeRow testId="group-open" onTap={() => setOpenId(g.id)} buttonClass="flex w-full min-w-0 items-center gap-3 p-4 text-left state-layer" actionWidth={76}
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

  return (
    <div className={`mx-auto flex max-w-lg flex-col px-4 pt-safe ${embedded ? 'pb-4' : 'min-h-dvh pb-10'}`}>
      <div className="flex items-center gap-2 pt-3">
        <h1 className="min-w-0 flex-1 text-headline-medium font-semibold" data-testid="groups-title">{t('Gruppi')}</h1>
      </div>
      {top && <div className="mt-3" data-testid="groups-top">{top}</div>}
      {people.length > 0 && (
        <div className="card mt-3 space-y-3 p-4" data-testid="groups-people">
          {([[owedToMe, 'Ti devono', 'text-inc'], [iOwe, 'Devi a', 'text-exp']] as const).map(([list, title, tone]) => list.length > 0 && (
            <div key={title}>
              <p className="text-xs font-bold text-muted">{title === 'Ti devono' ? t('Ti devono') : t('Devi a')}</p>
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

      {invites.length > 0 && (
        <div className="mb-4" data-testid="groups-invites">
          <h2 className="text-xl font-extrabold tracking-tight">{t('Inviti da accettare')}</h2>
          <ul className="mt-2 space-y-2">
            {invites.map((g) => (
              <li key={g.id} className="card flex items-center gap-3 p-4" data-testid="group-invite">
                <GroupAvatar name={g.name} icon={g.icon} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{g.name}</span>
                  <span className="flex items-center gap-1 truncate text-xs text-muted"><Mail size={12} />{[t('Ti hanno invitato'), dateRangeLabel(g.startsAt, g.endsAt, locale())].filter(Boolean).join(' · ')}</span>
                </span>
                <button className="icon-btn text-muted" aria-label={t('Rifiuta l\'invito')} data-testid="group-invite-decline" onClick={() => void decline(g.id, g.name)}><X size={18} /></button>
                <button className="btn-primary !px-3 !py-2 !text-sm" data-testid="group-invite-accept" onClick={() => accept(g.id)}><Check size={16} />{t('Accetta')}</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {active.length === 0 && invites.length === 0 ? (
        <div className="py-8 text-center" data-testid="groups-empty">
          <MascotImg kind="sleep" className="mx-auto mb-3 w-40" />
          <p className="font-bold">{old.length ? t('Nessun gruppo attivo') : t('Nessun gruppo')}</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{old.length ? t('I tuoi gruppi vecchi sono tra gli archiviati, qui sotto.') : t('Crea un gruppo per il prossimo viaggio, oppure aspetta l\'invito di un amico: lo trovi qui.')}</p>
        </div>
      ) : (
        <ul className="space-y-2" data-testid="groups-list">{active.map(item)}</ul>
      )}
      {signedIn && (
        <div className="mt-4 text-center">
          <button className="btn-ghost !text-xs" data-testid="groups-discover" disabled={searching} onClick={() => void searchNow()}>{searching ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}{t('Cerca nuovi inviti')}</button>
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

      {!embedded && signedIn && (
        <>
          <AnimatePresence>
            {fabOpen && <m.div className="md-scrim fixed inset-0 z-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onClick={() => setFabOpen(false)} />}
          </AnimatePresence>
          <div className="fixed bottom-6 right-4 z-30 flex flex-col items-end gap-2.5" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
            <AnimatePresence>
              {fabOpen && (
                <m.div key="guest-fab-menu" role="menu" aria-label={t('Cosa vuoi aggiungere?')} className="flex flex-col items-end gap-2.5">
                  {([
                    [t('Gruppo split rapido'), <Zap size={20} />, () => setMode('quick')],
                    [t('Nuovo gruppo'), <Users size={20} />, () => setMode('new')],
                  ] as const).map(([label, icon, run], i) => (
                    <m.button key={label} type="button" role="menuitem" onClick={() => { setFabOpen(false); run() }} className="fab-menu-item"
                      initial={{ opacity: 0, y: 10, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 800, damping: 2 * 0.6 * Math.sqrt(800), delay: (1 - i) * 0.03 }}>
                      {icon}{label}
                    </m.button>
                  ))}
                </m.div>
              )}
            </AnimatePresence>
            <button onClick={() => setFabOpen((o) => !o)} aria-label={fabOpen ? t('Chiudi') : t('Aggiungi')} aria-expanded={fabOpen} className="fab mt-2">
              <m.span animate={{ rotate: fabOpen ? 135 : 0 }} transition={{ type: 'spring', stiffness: 800, damping: 2 * 0.6 * Math.sqrt(800) }} className="flex"><Plus size={24} /></m.span>
            </button>
          </div>
        </>
      )}

      {mode === 'new' && (
        <Sheet open onClose={() => setMode(null)} title={t('Nuovo gruppo')} footer={<button className="btn-primary w-full" data-testid="group-create" disabled={busy || !name.trim()} onClick={() => void create()}>{busy ? <Loader2 size={18} className="animate-spin" /> : null}{t('Crea il gruppo')}</button>}>
          <Field label={t('Nome del gruppo')} hint={t('Per esempio il viaggio o l\'evento. Poi inviti le persone dal gruppo.')}><input className="input" autoFocus data-testid="group-name" placeholder={t('Es. Viaggio in Grecia')} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <p className="text-xs text-muted">{t('Il gruppo è un file nel tuo Google Drive: lo vedono solo le persone che inviti.')}</p>
          {err && <p className="mt-2 text-sm font-medium text-exp" data-testid="group-err">{err}</p>}
        </Sheet>
      )}
      {mode === 'quick' && (
        <QuickSplitSheet
          onClose={() => setMode(null)}
          onCreated={(id, shared) => {
            setMode(null)
            setQuickWarn(shared ? '' : t('Gruppo creato, ma Google Drive non ha permesso di renderlo pubblico via link. Puoi condividere il file in sola lettura da Google Drive.'))
            setOpenId(id)
          }}
        />
      )}
      {err && !mode && <p className="mt-3 text-sm font-medium text-exp">{err}</p>}
    </div>
  )
}
