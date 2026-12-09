/**
 * Aggiornamenti dell'app: quando il server pubblica una versione nuova, il browser scarica il nuovo service worker e lo tiene «in attesa».
 * Qui lo si rileva (all'apertura, quando si torna sull'app e ogni mezz'ora) e si espone `available`: l'interfaccia mostra il tasto
 * «Aggiorna», che attiva la versione nuova e ricarica la pagina. Nessun ricaricamento automatico: non si perde ciò che si sta scrivendo.
 */
type Listener = () => void

let available = false
let applying = false
let registration: ServiceWorkerRegistration | null = null
const listeners = new Set<Listener>()

export const updateAvailable = (): boolean => available
export const subscribeUpdate = (l: Listener): (() => void) => { listeners.add(l); return () => { listeners.delete(l) } }
const set = (v: boolean) => { if (available !== v) { available = v; listeners.forEach((l) => l()) } }

/** C'è un service worker nuovo in attesa, mentre l'app è già controllata da uno precedente? */
export const isUpdateReady = (reg: Pick<ServiceWorkerRegistration, 'waiting'>, hasController: boolean): boolean => !!reg.waiting && hasController

function track(reg: ServiceWorkerRegistration): void {
  const check = () => set(isUpdateReady(reg, !!navigator.serviceWorker.controller))
  check()
  reg.addEventListener('updatefound', () => {
    const w = reg.installing
    w?.addEventListener('statechange', () => { if (w.state === 'installed') check() })
  })
}

/** Attiva la versione nuova e ricarica (una sola volta). */
export function applyUpdate(): void {
  const w = registration?.waiting
  if (!w) return void location.reload()
  applying = true
  w.postMessage({ type: 'skip-waiting' })
}

/** Registra il service worker e inizia a controllare gli aggiornamenti. */
export function startUpdateWatch(): void {
  if (!('serviceWorker' in navigator)) return
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (applying) location.reload() })
  const start = async () => {
    try {
      registration = await navigator.serviceWorker.register('./sw.js')
      track(registration)
      const ask = () => { void registration?.update().catch(() => undefined) }
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ask() })
      setInterval(ask, 30 * 60 * 1000)
    } catch { /* senza service worker l'app funziona lo stesso */ }
  }
  if (document.readyState === 'complete') void start()
  else window.addEventListener('load', () => void start())
}
