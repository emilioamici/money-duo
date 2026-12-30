import { Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { ListChecks, PieChart, Plus, Receipt, Settings, Star, Users, Wallet, Zap } from 'lucide-react'
import { AppProvider, useApp } from './store/AppProvider'
import { DialogHost } from './components/dialogs'
import { WhatsNewAuto } from './components/WhatsNew'
import { Tour } from './components/Tour'
import { UpdateBanner } from './components/UpdateBanner'
import { NotifyAskSheet, canAskNotif, notifAsked } from './components/notifySetup'
import { readSeenVersion, unseenReleases } from './lib/releases'
import { tourSeen } from './lib/tour'
import { AppLock } from './components/AppLock'
import { TransactionForm } from './components/TransactionForm'
import { SplitForm } from './components/SplitForm'
import { FavoritesSheet } from './components/FavoritesSheet'
import { isSplit } from './lib/calc'
import { HomePage } from './pages/HomePage'
import { Gate } from './components/Gate'
import { MemberBalances } from './components/MemberBalances'
import { getGroups, subscribeGroups } from './groups/registry'
import { parseQuickSplitHash } from './sync/invite'

const StatsPage = lazy(() => import('./pages/StatsPage').then((r) => ({ default: r.StatsPage })))
const AccountsPage = lazy(() => import('./pages/AccountsPage').then((r) => ({ default: r.AccountsPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((r) => ({ default: r.SettingsPage })))
const GroupsHome = lazy(() => import('./components/groups/GroupsHome').then((r) => ({ default: r.GroupsHome })))
const QuickGroupViewer = lazy(() => import('./components/groups/QuickGroupViewer').then((r) => ({ default: r.QuickGroupViewer })))
import { useInviteToGroup } from './groups/invite'
import { IdentityGuard } from './components/IdentityGuard'
import { NotificationCenter, NotificationToast } from './components/Notifications'
import { UndoToast } from './components/UndoToast'
import { t, useLang } from './i18n'

type Tab = 'home' | 'stats' | 'accounts' | 'groups' | 'settings'
const TABS: Array<{ id: Tab; label: string; icon: typeof Plus }> = [
  { id: 'home', label: 'Transazioni', icon: ListChecks },
  { id: 'stats', label: 'Statistiche', icon: PieChart },
  { id: 'accounts', label: 'Conti', icon: Wallet },
  { id: 'groups', label: 'Gruppi', icon: Users },
  { id: 'settings', label: 'Impostazioni', icon: Settings },
]
// sul telefono Impostazioni non è una scheda in basso: si apre dal pulsante con l'ingranaggio in alto a destra nelle Transazioni
const BOTTOM_TABS = TABS.filter((x) => x.id !== 'settings')

function Shell() {
  const { txForm, openTx, openSplit, closeTx, db, me } = useApp()
  const [fabOpen, setFabOpen] = useState(false)
  const [favOpen, setFavOpen] = useState(false)
  const [groupOpen, setGroupOpen] = useState(false)
  const [newAccountReq, setNewAccountReq] = useState(0)
  const [groupAction, setGroupAction] = useState<'new' | 'quick' | null>(null)
  const [tab, setTab] = useState<Tab>('home')
  useEffect(() => { setFabOpen(false); setNewAccountReq(0); setGroupAction(null) }, [tab])
  const syncRef = useRef<HTMLDivElement>(null)
  const [syncReq, setSyncReq] = useState(0)
  const [tour, setTour] = useState(false)
  // chi apre l'app per la prima volta vede la guida, ma dopo le novità (che altrimenti si sovrapporrebbero)
  const [firstRun] = useState(() => readSeenVersion() === null && !tourSeen())
  const [newsPending, setNewsPending] = useState(() => unseenReleases(readSeenVersion()).length > 0)
  useEffect(() => {
    const news = () => setNewsPending(false), open = () => setTour(true), groups = () => setTab('groups')
    window.addEventListener('moneyduo:whatsnew-closed', news); window.addEventListener('moneyduo:tour', open); window.addEventListener('moneyduo:open-groups', groups)
    return () => { window.removeEventListener('moneyduo:whatsnew-closed', news); window.removeEventListener('moneyduo:tour', open); window.removeEventListener('moneyduo:open-groups', groups) }
  }, [])
  // scorciatoie PWA dal manifest (#action=new-expense|new-split|loyalty)
  useEffect(() => {
    const run = () => {
      const m = /^#action=(new-expense|new-split|loyalty)$/.exec(window.location.hash)
      if (!m) return
      history.replaceState(null, '', window.location.pathname + window.location.search)
      if (m[1] === 'new-expense') openTx({ initial: { type: 'expense' } })
      else if (m[1] === 'new-split') openSplit()
      else if (m[1] === 'loyalty') { setTab('home'); window.setTimeout(() => window.dispatchEvent(new Event('moneyduo:open-loyalty')), 60) }
    }
    run()
    window.addEventListener('hashchange', run)
    return () => window.removeEventListener('hashchange', run)
  }, [openTx, openSplit])
  useEffect(() => { if (firstRun && !newsPending && !tourSeen()) setTour(true) }, [firstRun, newsPending])
  // chi non ha mai deciso sulle notifiche se lo sente chiedere una volta, al prossimo accesso (chi è alla prima apertura lo trova nella guida)
  const [askNotif, setAskNotif] = useState(false)
  useEffect(() => {
    if (firstRun || newsPending || tour || askNotif || notifAsked() || !canAskNotif()) return
    const id = window.setTimeout(() => setAskNotif(true), 900)
    return () => clearTimeout(id)
  }, [firstRun, newsPending, tour, askNotif])
  const goSync = () => { setTab('settings'); setSyncReq((n) => n + 1); setTimeout(() => syncRef.current?.scrollIntoView({ behavior: 'smooth' }), 80) }

  useEffect(() => { document.title = 'Money Duo' }, [])
  // cambiando scheda si riparte dall'alto (la pagina è una sola e manterrebbe la posizione di scorrimento di quella prima)
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  // effetto bordo di scorrimento: la barra in alto diventa vetro uniforme quando la pagina è scorsa;
  // scorrendo verso il basso la barra delle schede si restringe (iOS 26/27), risalendo torna piena
  useEffect(() => {
    const root = document.documentElement
    let last = window.scrollY
    const f = () => {
      const y = window.scrollY
      root.toggleAttribute('data-scrolled', y > 6)
      if (y < 80 || y < last - 6) root.removeAttribute('data-minimized')
      else if (y > last + 6) root.setAttribute('data-minimized', '')
      if (Math.abs(y - last) > 6) last = y
    }
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => { window.removeEventListener('scroll', f); root.removeAttribute('data-scrolled'); root.removeAttribute('data-minimized') }
  }, [])
  useEffect(() => { document.documentElement.removeAttribute('data-minimized') }, [tab])

  return (
    <div className="mx-auto flex min-h-full max-w-[1440px]">
      {/* navigazione adattiva M3: drawer sugli schermi larghi (≥ 1024 px), rail su quelli medi (≥ 768 px), barra in basso sul telefono */}
      <aside className="nav-drawer" aria-label={t('Navigazione')}>
        <p className="drawer-headline !text-title-large !text-on-surface">Money <span className="text-primary">Duo</span></p>
        <button className="fab fab-extended mb-4 ml-1 self-start" data-tour="add" onClick={() => openTx()}><Plus size={24} />{t('Nuova transazione')}</button>
        {TABS.map((tb) => (
          <button key={tb.id} data-tour={`tab-${tb.id}`} onClick={() => setTab(tb.id)} aria-current={tab === tb.id ? 'page' : undefined} className="drawer-item">
            <tb.icon size={24} />{t(tb.label)}</button>
        ))}
        <hr className="mx-4 my-2 border-outline-variant" />
        <button className="drawer-item" onClick={() => openSplit()}><Users size={24} />{t('Nuovo split')}</button>
        <button className="drawer-item" onClick={() => setFavOpen(true)}><Star size={24} />{t('Preferiti')}</button>
      </aside>
      <aside className="nav-rail" aria-label={t('Navigazione')}>
        <button className="fab mb-2" data-tour="add" aria-label={t('Nuova transazione')} title={t('Nuova transazione')} onClick={() => openTx()}><Plus size={24} /></button>
        <button className="tool-btn" aria-label={t('Nuovo split')} title={t('Nuovo split')} onClick={() => openSplit()}><Users size={22} /></button>
        <button className="tool-btn mb-6" aria-label={t('Preferiti')} title={t('Preferiti')} onClick={() => setFavOpen(true)}><Star size={22} /></button>
        {TABS.map((tb) => (
          <button key={tb.id} data-tour={`tab-${tb.id}`} onClick={() => setTab(tb.id)} aria-current={tab === tb.id ? 'page' : undefined} className="nav-item">
            <span className="nav-indicator"><tb.icon size={24} /></span>{t(tb.label)}</button>
        ))}
      </aside>

      <div aria-hidden className="edge-top" /><div aria-hidden className="edge-bottom" />
      <main className="min-w-0 flex-1 pb-44 md:pb-10">
        <AnimatePresence mode="wait" initial={false}>
          <m.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.05, 0.7, 0.1, 1] } }} exit={{ opacity: 0, transition: { duration: 0.1, ease: [0.3, 0, 0.8, 0.15] } }}>
            <Suspense fallback={<div className="py-12" aria-hidden />}>
              {tab === 'home' && <HomePage onOpenSync={goSync} onOpenSettings={() => setTab('settings')} />}
              {tab === 'stats' && <StatsPage />}
              {tab === 'accounts' && <AccountsPage openNew={newAccountReq} onNewOpened={() => setNewAccountReq(0)} />}
              {tab === 'groups' && <GroupsHome embedded onOpenChange={setGroupOpen} openMode={groupAction} onModeOpened={() => setGroupAction(null)} top={<MemberBalances />} hideKeys={db.members.filter((x) => x.id !== me?.id && x.email).map((x) => x.email!.trim().toLowerCase())} />}
              {tab === 'settings' && <SettingsPage syncRef={syncRef} openSync={syncReq} onBack={() => setTab('home')} />}
            </Suspense>
          </m.div>
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {fabOpen && (tab === 'home' || tab === 'stats' || (tab === 'groups' && !groupOpen)) && (
          <m.div className="md-scrim fixed inset-0 z-20 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onClick={() => setFabOpen(false)} />
        )}
      </AnimatePresence>
      {/* FAB contestuale:
          - Transazioni / Statistiche: menu (Preferiti, Nuovo split, Nuova transazione)
          - Conti: apre subito «Nuovo conto»
          - Gruppi (elenco): menu (Gruppo split rapido, Nuovo gruppo) */}
      {(tab === 'home' || tab === 'stats' || tab === 'accounts' || (tab === 'groups' && !groupOpen)) && (
        <div className={`fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] fab-stack right-4 z-30 flex flex-col items-end gap-2.5 ${tab === 'accounts' || tab === 'groups' ? '' : 'md:hidden'}`}>
          <AnimatePresence>
            {fabOpen && (tab === 'home' || tab === 'stats') && (
              <m.div key="fab-menu-tx" role="menu" aria-label={t('Cosa vuoi aggiungere?')} className="flex flex-col items-end gap-2.5">
                {([
                  [t('Preferiti'), <Star size={20} />, () => setFavOpen(true)],
                  [t('Nuovo split'), <Users size={20} />, () => openSplit()],
                  [t('Nuova transazione'), <Receipt size={20} />, () => openTx()],
                ] as const).map(([label, icon, run], i) => (
                  <m.button key={label} type="button" role="menuitem" onClick={() => { setFabOpen(false); run() }} className="fab-menu-item"
                    initial={{ opacity: 0, y: 10, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.92 }}
                    transition={{ type: 'spring', stiffness: 800, damping: 2 * 0.6 * Math.sqrt(800), delay: (2 - i) * 0.03 }}>
                    {icon}{label}
                  </m.button>
                ))}
              </m.div>
            )}
            {fabOpen && tab === 'groups' && !groupOpen && (
              <m.div key="fab-menu-groups" role="menu" aria-label={t('Cosa vuoi aggiungere?')} className="flex flex-col items-end gap-2.5">
                {([
                  [t('Gruppo split rapido'), <Zap size={20} />, () => setGroupAction('quick')],
                  [t('Nuovo gruppo'), <Users size={20} />, () => setGroupAction('new')],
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
          {tab === 'accounts' ? (
            <button data-tour="add" data-testid="add-account-btn" onClick={() => setNewAccountReq((n) => n + 1)} aria-label={t('Aggiungi conto')} className="fab mt-2">
              <Plus size={24} />
            </button>
          ) : (
            <button data-tour="add" onClick={() => setFabOpen((o) => !o)} aria-label={fabOpen ? t('Chiudi') : t('Aggiungi')} aria-expanded={fabOpen} className="fab mt-2">
              <m.span animate={{ rotate: fabOpen ? 135 : 0 }} transition={{ type: 'spring', stiffness: 800, damping: 2 * 0.6 * Math.sqrt(800) }} className="flex"><Plus size={24} /></m.span>
            </button>
          )}
        </div>
      )}

      {/* Navigation bar M3: icona nell'indicatore a capsula ed etichetta sotto */}
      <nav className="nav-bar tabbar" aria-label={t('Navigazione')}>
        {BOTTOM_TABS.map((tb) => (
          <button key={tb.id} data-tour={`tab-${tb.id}`} onClick={() => setTab(tb.id)} aria-current={tab === tb.id ? 'page' : undefined} aria-label={t(tb.label)} className="nav-item">
            <span className="nav-indicator"><tb.icon size={24} /></span>
            <span className="max-w-full truncate px-1">{t(tb.label)}</span>
          </button>
        ))}
      </nav>

      {askNotif && <NotifyAskSheet onClose={() => setAskNotif(false)} />}
      {tour && <Tour start={tab} onClose={() => setTour(false)} setTab={setTab} />}
      {favOpen && <FavoritesSheet onClose={() => setFavOpen(false)} />}
      <IdentityGuard />
      <NotificationCenter onOpenAccounts={() => setTab('accounts')} />
      <NotificationToast />
      <UndoToast />
      {txForm && (txForm.kind === 'split' || (txForm.tx && isSplit(txForm.tx))
        ? <SplitForm key={txForm.tx?.id ?? `new-split-${txForm.nonce ?? 0}`} state={txForm} onClose={closeTx} />
        : <TransactionForm key={txForm.tx?.id ?? `new-${txForm.nonce ?? 0}`} state={txForm} onClose={closeTx} />)}
    </div>
  )
}

/** Senza un database collegato si passa dal login Google; con il database collegato l'app funziona anche offline. */
function Root() {
  const { sync } = useApp()
  useLang()   // al cambio lingua si ridisegna tutto
  const groups = useSyncExternalStore(subscribeGroups, getGroups)
  const [family, setFamily] = useState(false)
  const [splitId, setSplitId] = useState<string | null>(() => parseQuickSplitHash(window.location.hash))
  useEffect(() => {
    const onHash = () => {
      const id = parseQuickSplitHash(window.location.hash)
      if (id) setSplitId(id)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useInviteToGroup(!!sync.fileId && sync.signedIn)
  if (splitId) {
    return (
      <Suspense fallback={<div className="py-12" aria-hidden />}>
        <QuickGroupViewer id={splitId} onClose={() => { setSplitId(null); history.replaceState(null, '', window.location.pathname + window.location.search) }} />
      </Suspense>
    )
  }
  // senza famiglia ma con dei gruppi (un ospite): l'app è l'elenco dei gruppi; da lì si può passare a usare anche le proprie spese
  if (!sync.fileId && groups.length > 0 && !family) return <><Suspense fallback={<div className="py-12" aria-hidden />}><GroupsHome guest onFamily={() => setFamily(true)} /></Suspense><DialogHost /></>
  if (!sync.fileId) return <><Gate />{groups.length > 0 && <button className="btn-elevated fixed left-3 top-3 z-50" onClick={() => setFamily(false)}>{t('← Gruppi')}</button>}<DialogHost /></>
  // sessione scaduta (e online): la schermata di accesso copre tutto e i dati non si vedono. L'app resta montata sotto, inerte,
  // così quello che stavi scrivendo non si perde e dopo l'accesso si riprende da dove si era.
  const locked = sync.status === 'auth'
  return (
    <>
      <div aria-hidden={locked || undefined} inert={locked || undefined} data-locked={locked || undefined}><Shell /></div>
      {locked && <div className="fixed inset-0 z-[100] overflow-y-auto bg-bg" data-testid="login-overlay"><Gate reconnect /></div>}
      <DialogHost />
      <AppLock />
      <WhatsNewAuto />
    </>
  )
}

export default function App() {
  return <AppProvider><Root /><UpdateBanner /></AppProvider>
}
