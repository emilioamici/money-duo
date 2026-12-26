import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { ListChecks, PieChart, Plus, Receipt, Settings, Star, Users, Wallet } from 'lucide-react'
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
import { StatsPage } from './pages/StatsPage'
import { AccountsPage } from './pages/AccountsPage'
import { SettingsPage } from './pages/SettingsPage'
import { Gate } from './components/Gate'
import { GroupsHome } from './components/groups/GroupsHome'
import { MemberBalances } from './components/MemberBalances'
import { getGroups, subscribeGroups } from './groups/registry'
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

function Shell() {
  const { txForm, openTx, openSplit, closeTx, db, me } = useApp()
  const [fabOpen, setFabOpen] = useState(false)
  const [favOpen, setFavOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('home')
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
  // effetto bordo di scorrimento: la sfocatura sotto la barra in alto compare solo quando la pagina è scorsa
  useEffect(() => {
    const f = () => { if (window.scrollY > 6) document.documentElement.setAttribute('data-scrolled', ''); else document.documentElement.removeAttribute('data-scrolled') }
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => { window.removeEventListener('scroll', f); document.documentElement.removeAttribute('data-scrolled') }
  }, [])

  return (
    <div className="mx-auto flex min-h-full max-w-5xl">
      <aside className="glass sticky top-0 m-3 hidden h-[calc(100dvh-1.5rem)] w-56 shrink-0 flex-col gap-1 rounded-2xl p-4 md:flex">
        <p className="mb-4 px-3 text-xl font-extrabold tracking-tight">Money <span className="text-brand">Duo</span></p>
        {TABS.map((tb) => (
          <button key={tb.id} data-tour={`tab-${tb.id}`} onClick={() => setTab(tb.id)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${tab === tb.id ? 'bg-brand/10 text-brand' : 'text-muted hover:bg-line/50'}`}><tb.icon size={20} />{t(tb.label)}</button>
        ))}
        <button className="btn-primary mt-4" data-tour="add" onClick={() => openTx()}><Plus size={18} />{t('Nuova transazione')}</button>
        <button className="btn-soft" onClick={() => openSplit()}><Users size={18} />{t('Nuovo split')}</button>
        <button className="btn-soft" onClick={() => setFavOpen(true)}><Star size={18} />{t('Preferiti')}</button>
      </aside>

      <div aria-hidden className="edge-top" /><div aria-hidden className="edge-bottom" />
      <main className="min-w-0 flex-1 pb-40 md:pb-10">
        <AnimatePresence mode="wait" initial={false}>
          <m.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
            {tab === 'home' && <HomePage onOpenSync={goSync} />}
            {tab === 'stats' && <StatsPage />}
            {tab === 'accounts' && <AccountsPage />}
            {tab === 'groups' && <GroupsHome embedded top={<MemberBalances />} hideKeys={db.members.filter((x) => x.id !== me?.id && x.email).map((x) => x.email!.trim().toLowerCase())} />}
            {tab === 'settings' && <SettingsPage syncRef={syncRef} openSync={syncReq} />}
          </m.div>
        </AnimatePresence>
      </main>

      {fabOpen && <div className="fixed inset-0 z-20 animate-fade bg-ink/25 md:hidden" onClick={() => setFabOpen(false)} />}
      <div className={`fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom))] right-5 z-30 flex-col items-end gap-3 md:hidden ${tab === 'groups' ? 'hidden' : 'flex'}`}>
        <AnimatePresence>
          {fabOpen && ([
            [t('Preferiti'), <Star size={18} className="text-brand" />, () => setFavOpen(true)],
            [t('Nuovo split'), <Users size={18} className="text-brand" />, () => openSplit()],
            [t('Nuova transazione'), <Receipt size={18} className="text-brand" />, () => openTx()],
          ] as const).map(([label, icon, run], i) => (
            // le voci escono dal tasto «+» con una molla (si «staccano» dal vetro) e vi rientrano chiudendo
            <m.button key={label} onClick={() => { setFabOpen(false); run() }} className="glass flex items-center gap-2 rounded-full py-3 pl-4 pr-5 text-sm font-semibold text-ink"
              style={{ transformOrigin: 'bottom right' }} initial={{ opacity: 0, scale: 0.5, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6, y: 16 }}
              transition={{ type: 'spring', stiffness: 460, damping: 30, delay: (2 - i) * 0.035 }}>
              {icon}{label}
            </m.button>
          ))}
        </AnimatePresence>
        <m.button whileTap={{ scale: 0.9 }} transition={{ type: 'spring', stiffness: 500, damping: 28 }} data-tour="add" onClick={() => setFabOpen((o) => !o)} aria-label={fabOpen ? t('Chiudi') : t('Aggiungi')} aria-expanded={fabOpen}
          className="fab">
          <m.span animate={{ rotate: fabOpen ? 135 : 0 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }} className="flex"><Plus size={28} /></m.span>
        </m.button>
      </div>

      {/* pillola di vetro flottante, solo icone (i nomi restano per i lettori di schermo); la voce attiva ha una «goccia» più chiara */}
      <nav className="glass-bar fixed inset-x-4 bottom-4 z-40 grid grid-cols-5 gap-1 rounded-full p-1.5 md:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {TABS.map((tb) => (
          <button key={tb.id} data-tour={`tab-${tb.id}`} onClick={() => setTab(tb.id)} aria-current={tab === tb.id ? 'page' : undefined} aria-label={t(tb.label)} title={t(tb.label)}
            className="relative flex h-12 items-center justify-center rounded-full transition active:scale-90">
            {/* la «goccia» è un solo elemento che passa da una scheda all'altra: Framer Motion la anima con una molla */}
            {tab === tb.id && <m.span layoutId="nav-drop" className="glass-active absolute inset-0 rounded-full" transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.9 }} />}
            <span className={`relative transition ${tab === tb.id ? 'text-brand' : 'text-muted'}`}><tb.icon size={24} strokeWidth={tab === tb.id ? 2.6 : 2} /></span>
            <span className="sr-only">{t(tb.label)}</span>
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
  useInviteToGroup(!!sync.fileId && sync.signedIn)
  // senza famiglia ma con dei gruppi (un ospite): l'app è l'elenco dei gruppi; da lì si può passare a usare anche le proprie spese
  if (!sync.fileId && groups.length > 0 && !family) return <><GroupsHome guest onFamily={() => setFamily(true)} /><DialogHost /></>
  if (!sync.fileId) return <><Gate />{groups.length > 0 && <button className="fixed left-3 top-3 z-50 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-brand shadow" onClick={() => setFamily(false)}>{t('← Gruppi')}</button>}<DialogHost /></>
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
