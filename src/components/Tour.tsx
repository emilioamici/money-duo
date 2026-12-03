import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { ChevronRight, Compass, Download, EllipsisVertical, Share, SquarePlus, Check } from 'lucide-react'
import { t, useLang } from '../i18n'
import { Segmented, Sheet } from './ui'
import { TOUR_STEPS, detectPlatform, isInstalled, markTourSeen, type Platform, type StepId } from '../lib/tour'

type InstallEvent = Event & { prompt: () => Promise<unknown> }
let deferred: InstallEvent | null = null
const listeners = new Set<() => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; listeners.forEach((f) => f()) })
  window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((f) => f()) })
}

const platformNow = (): Platform => detectPlatform(navigator.userAgent, navigator.maxTouchPoints)

function Step({ n, icon, children }: { n: number; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/15 text-sm font-bold text-brand">{n}</span>
      <span className="min-w-0 flex-1 text-sm">{children}</span>
      <span className="mt-0.5 shrink-0 text-brand">{icon}</span>
    </li>
  )
}

/** Come mettere l'app nella schermata Home: i passi cambiano con il telefono (iPhone/iPad, Android, computer). */
export function InstallGuide() {
  useLang()
  const [platform, setPlatform] = useState<Platform>(platformNow)
  const [, force] = useState(0)
  useEffect(() => { const f = () => force((n) => n + 1); listeners.add(f); return () => { listeners.delete(f) } }, [])
  const installed = isInstalled()
  return (
    <div className="space-y-3" data-testid="install-guide">
      {installed && (
        <p className="flex items-center gap-2 rounded-xl bg-inc/10 p-3 text-sm font-semibold text-inc" data-testid="install-done"><Check size={18} />{t('Fatto: stai già usando Money Duo dalla schermata Home.')}</p>
      )}
      <Segmented value={platform} onChange={setPlatform} options={[{ value: 'ios', label: 'iPhone / iPad' }, { value: 'android', label: 'Android' }, { value: 'desktop', label: t('Computer') }]} />
      {platform === 'ios' && (
        <ol className="space-y-3" data-testid="install-ios">
          <Step n={1} icon={<Compass size={20} />}>{t('Apri Money Duo in Safari (non dentro un\'altra app come Mail o WhatsApp).')}</Step>
          <Step n={2} icon={<Share size={20} />}>{t('Tocca il tasto Condividi: il quadrato con la freccia verso l\'alto, nella barra in basso (su iPad in alto).')}</Step>
          <Step n={3} icon={<SquarePlus size={20} />}>{t('Scorri il menu e tocca «Aggiungi alla schermata Home».')}</Step>
          <Step n={4} icon={<Check size={20} />}>{t('Tocca «Aggiungi» in alto a destra. L\'icona di Money Duo compare tra le tue app.')}</Step>
          <li className="rounded-xl bg-bg p-3 text-xs text-muted">{t('Aprila sempre da quell\'icona: così si apre a tutto schermo, resta collegata a Google e può mandarti le notifiche (serve iOS 16.4 o successivo).')}</li>
        </ol>
      )}
      {platform === 'android' && (
        <ol className="space-y-3" data-testid="install-android">
          <Step n={1} icon={<Compass size={20} />}>{t('Apri Money Duo in Chrome.')}</Step>
          <Step n={2} icon={<EllipsisVertical size={20} />}>{t('Tocca il menu ⋮ in alto a destra.')}</Step>
          <Step n={3} icon={<SquarePlus size={20} />}>{t('Tocca «Installa app» (o «Aggiungi a schermata Home») e conferma.')}</Step>
          {deferred && <button className="btn-primary w-full" data-testid="install-now" onClick={() => { const d = deferred; deferred = null; force((n) => n + 1); void d?.prompt() }}><Download size={18} />{t('Installa ora')}</button>}
          <li className="rounded-xl bg-bg p-3 text-xs text-muted">{t('Poi aprila dall\'icona di Money Duo: a tutto schermo e con le notifiche.')}</li>
        </ol>
      )}
      {platform === 'desktop' && (
        <ol className="space-y-3" data-testid="install-desktop">
          <Step n={1} icon={<Compass size={20} />}>{t('Apri Money Duo in Chrome o Edge.')}</Step>
          <Step n={2} icon={<Download size={20} />}>{t('Clicca l\'icona «Installa» nella barra dell\'indirizzo (a destra), oppure il menu ⋮ → «Installa Money Duo».')}</Step>
          {deferred && <button className="btn-primary w-full" data-testid="install-now" onClick={() => { const d = deferred; deferred = null; force((n) => n + 1); void d?.prompt() }}><Download size={18} />{t('Installa ora')}</button>}
          <li className="rounded-xl bg-bg p-3 text-xs text-muted">{t('Pensata per il telefono, ma funziona anche così, in una finestra tutta sua.')}</li>
        </ol>
      )}
    </div>
  )
}

/** Impostazioni → «Aggiungi alla schermata Home»: solo i passi dell'installazione. */
export function InstallSheet({ onClose }: { onClose: () => void }) {
  return <Sheet open onClose={onClose} title={t('Aggiungi alla schermata Home')} footer={<button className="btn-primary w-full" onClick={onClose}>{t('Ok')}</button>}><InstallGuide /></Sheet>
}

const COPY: Record<StepId, { title: () => string; body: () => string }> = {
  welcome: { title: () => t('Benvenuto in Money Duo'), body: () => t('Un giro veloce (un minuto) per vedere dove sta tutto: le spese tue e di famiglia, i conti, i gruppi per dividere i costi. I dati restano nel tuo Google Drive.') },
  install: { title: () => t('Mettila nella schermata Home'), body: () => '' },
  home: { title: () => t('Transazioni'), body: () => t('Qui vedi le spese e le entrate del mese. Cambia mese in alto, filtra per persona e tocca una riga per modificarla; scorrendola la puoi eliminare.') },
  add: { title: () => t('Aggiungi'), body: () => t('Il tasto + crea una nuova transazione o uno split (una spesa da dividere), oppure apre i tuoi preferiti: le spese che ripeti spesso, pronte con un tocco.') },
  accounts: { title: () => t('Conti'), body: () => t('Conti correnti, carte e contanti con il loro saldo. Qui trovi anche i conti split: chi deve cosa a chi, con il pulsante per saldare.') },
  stats: { title: () => t('Statistiche'), body: () => t('Dove vanno i soldi: per categoria, nel tempo, e quanta liquidità hai nel mese.') },
  extras: { title: () => t('Carte fedeltà e Gruppi'), body: () => t('Le carte fedeltà con il codice a barre sempre in tasca. I gruppi servono per dividere le spese con altre persone, per esempio in viaggio: gli ospiti entrano con il loro account Google.') },
  settings: { title: () => t('Impostazioni'), body: () => t('Qui inviti il partner nella famiglia, controlli la sincronizzazione, attivi le notifiche e il blocco con Face ID, scegli aspetto e lingua. Puoi rivedere questa guida da Impostazioni → «Guida all\'uso».') },
}

/** Giro guidato: una scheda in basso (o in alto) che spiega un passo e, dove possibile, mette in evidenza il pezzo di schermo. */
export function Tour({ start, onClose, setTab }: { /** scheda da cui parte la guida: ci si torna alla fine */ start: 'home' | 'stats' | 'accounts' | 'settings'; onClose: () => void; setTab: (tab: 'home' | 'stats' | 'accounts' | 'settings') => void }) {
  useLang()
  const [i, setI] = useState(0)
  const [from] = useState(start)
  const step = TOUR_STEPS[i]
  const last = i === TOUR_STEPS.length - 1
  const [rect, setRect] = useState<DOMRect | null>(null)

  const finish = useCallback(() => { markTourSeen(); setTab(from); onClose() }, [onClose, setTab, from])

  const measure = useCallback(() => {
    if (!step.target) { setRect(null); return }
    const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`))
    const el = els.find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
    setRect(el ? el.getBoundingClientRect() : null)
  }, [step.target])

  useEffect(() => { if (step.tab) setTab(step.tab) }, [step, setTab])
  // la scheda cambia con una piccola animazione: si misura quando si è assestata, e di nuovo se la finestra cambia
  useLayoutEffect(() => {
    setRect(null)
    const ids = [window.setTimeout(measure, 80), window.setTimeout(measure, 450)]
    window.addEventListener('resize', measure)
    return () => { ids.forEach(clearTimeout); window.removeEventListener('resize', measure) }
  }, [measure])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish()
      else if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, TOUR_STEPS.length - 1))
      else if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0))
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [finish])

  const pad = 6
  const atTop = rect ? rect.top > window.innerHeight / 2 : false
  const copy = COPY[step.id]
  return (
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={t('Guida all\'uso')} data-testid="tour" data-step={step.id}>
      {rect
        ? <div className="pointer-events-none fixed rounded-2xl ring-2 ring-brand transition-all duration-300" data-testid="tour-spot"
            style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: '0 0 0 9999px rgba(0,0,0,.55)' }} />
        : <div className="fixed inset-0 bg-black/55" />}
      <div className={`fixed inset-x-0 flex justify-center px-4 ${atTop ? 'top-[calc(1rem+env(safe-area-inset-top))]' : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'}`}>
        <div className="glass-strong max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-xl">
          <p className="mb-1 text-xs font-semibold text-muted" data-testid="tour-count">{i + 1} / {TOUR_STEPS.length}</p>
          <h2 className="text-lg font-extrabold tracking-tight">{copy.title()}</h2>
          {step.id === 'install' ? <div className="mt-3"><InstallGuide /></div> : <p className="mt-1.5 text-sm text-muted">{copy.body()}</p>}
          <div className="mt-4 flex items-center gap-2">
            {!last && <button className="px-2 py-2 text-sm font-semibold text-muted" data-testid="tour-skip" onClick={finish}>{t('Salta')}</button>}
            <span className="flex-1" />
            {i > 0 && <button className="btn-soft !px-4" data-testid="tour-back" onClick={() => setI(i - 1)}>{t('Indietro')}</button>}
            <button className="btn-primary !px-5" data-testid="tour-next" onClick={() => (last ? finish() : setI(i + 1))}>{last ? t('Fine') : <>{t('Avanti')}<ChevronRight size={18} /></>}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Riga in Impostazioni che riapre la guida. */
export function TourRow({ onTour, onInstall }: { onTour: () => void; onInstall: () => void }) {
  useLang()
  return (
    <>
      <button className="card flex w-full items-center gap-3 p-4 text-left" data-testid="tour-row" onClick={onTour}>
        <Compass className="text-brand" /><span className="flex-1"><span className="block font-bold">{t('Guida all\'uso')}</span><span className="text-xs text-muted">{t('Un giro veloce dell\'app')}</span></span><ChevronRight className="text-muted" />
      </button>
      <button className="card flex w-full items-center gap-3 p-4 text-left" data-testid="install-row" onClick={onInstall}>
        <SquarePlus className="text-brand" /><span className="flex-1"><span className="block font-bold">{t('Aggiungi alla schermata Home')}</span><span className="text-xs text-muted">{t('Come installare l\'app sul telefono')}</span></span><ChevronRight className="text-muted" />
      </button>
    </>
  )
}
