import { StrictMode } from 'react'
import { LazyMotion, MotionConfig } from 'framer-motion'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { initCache } from './store/cache'
import { ensureEnDict, lang } from './i18n'
import { startUpdateWatch } from './lib/appUpdate'
import { startRipple } from './lib/ripple'
import { consumeSessionFromUrl } from './sync/auth'
import { consumeInviteFromUrl } from './sync/invite'

startRipple() // ripple di Material 3 dal punto toccato
consumeInviteFromUrl() // link d'invito (#join=…): ricordato anche dopo il giro su Google
consumeSessionFromUrl() // ritorno dal login con il server: salva la sessione e ripulisce l'indirizzo

// la copia locale (IndexedDB) e l'eventuale dizionario inglese si leggono prima di mostrare l'app
void Promise.all([initCache(), lang() === 'en' ? ensureEnDict() : Promise.resolve()]).finally(() => createRoot(document.getElementById('root')!).render(<StrictMode><MotionConfig reducedMotion="user"><LazyMotion features={() => import('./lib/motionFeatures').then((r) => r.default)} strict><App /></LazyMotion></MotionConfig></StrictMode>))

if (import.meta.env.PROD) startUpdateWatch()   // service worker + tasto «Aggiorna» quando c'è una versione nuova
