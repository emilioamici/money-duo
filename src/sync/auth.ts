/**
 * Accesso persistente tramite il Worker (vedi worker/README.md): il server conserva il token di rinnovo e l'app
 * ottiene token Google freschi da sola, senza popup né tocchi. Qui si conserva solo un identificativo di sessione casuale.
 */
import { pushUrl } from './push'
import { pickerConfigured } from './picker'
import { t } from '../i18n'

const SID_KEY = 'moneyduo:session'
const HASH = 'moneyduo_session='
/** Accesso avviato da questo dispositivo: il nonce mandato al Worker (null se il Worker è di una versione senza nonce) e quando. */
const PENDING_KEY = 'moneyduo:loginPending'
const PENDING_MS = 15 * 60 * 1000
const SID = /^[\w-]{30,80}$/
interface Pending { nonce: string | null; at: number }

const read = (): string => { try { return localStorage.getItem(SID_KEY) || '' } catch { return '' } }
export const hasSession = (): boolean => !!read()
/** Identificativo della sessione di accesso persistente (serve solo a chi registra la famiglia sul ponte). */
export const sessionId = (): string => read()
export function clearSession(): void { try { localStorage.removeItem(SID_KEY) } catch { /* noop */ } }

const readPending = (): Pending | null => {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null') as Pending | null
    return p && typeof p.at === 'number' && Date.now() - p.at < PENDING_MS ? p : null
  } catch { return null }
}

/**
 * Il frammento di ritorno va accettato? Solo se l'accesso è partito da questo dispositivo da poco e il nonce coincide.
 * Così un link di ritorno preparato da un altro (con la sessione del suo account Google) non sostituisce la tua (login CSRF).
 * Con un Worker di una versione precedente (nessun nonce) basta che l'accesso sia partito da qui negli ultimi 15 minuti.
 */
export function acceptReturn(pending: Pending | null, nonce: string | null): boolean {
  if (!pending) return false
  return pending.nonce ? nonce === pending.nonce : nonce === null
}

/** Dopo il ritorno da Google l'identificativo di sessione è nel frammento dell'indirizzo: lo si salva (se l'accesso è partito da qui) e lo si toglie dalla barra. */
export function consumeSessionFromUrl(): boolean {
  try {
    const h = window.location.hash.replace(/^#/, '')
    if (!h.startsWith(HASH)) return false
    const q = new URLSearchParams(h)
    const sid = q.get('moneyduo_session') ?? ''
    const pending = readPending()
    if (SID.test(sid) && acceptReturn(pending, q.get('moneyduo_nonce'))) localStorage.setItem(SID_KEY, sid)
    localStorage.removeItem(PENDING_KEY)
    history.replaceState(null, '', window.location.pathname + window.location.search)
    return true
  } catch { return false }
}

let availability: Promise<boolean> | null = null
/** Il server esiste ed è configurato per l'accesso persistente? */
export function brokerAvailable(): Promise<boolean> {
  const base = pushUrl()
  if (!base) return Promise.resolve(false)
  availability ??= fetch(base + '/health').then((r) => (r.ok ? r.json() : null)).then((j) => !!j?.auth).catch(() => false)
  return availability
}

/** Apre il flusso di accesso di Google passando dal Worker; al ritorno l'app riparte da qui con la sessione nel frammento. */
export async function startBrokerLogin(hint?: string | null): Promise<void> {
  const back = window.location.origin + window.location.pathname
  const q = new URLSearchParams({ return: back })
  if (hint) q.set('hint', hint)
  if (pickerConfigured()) q.set('scope', 'file')   // permesso ristretto: solo i file dell'app
  // nonce casuale tenuto da questo dispositivo: il Worker lo rimette nel frammento di ritorno insieme alla sessione
  const health = await fetch(pushUrl() + '/health').then((r) => (r.ok ? r.json() : null)).catch(() => null) as { loginNonce?: boolean } | null
  const nonce = health?.loginNonce ? Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('') : null
  if (nonce) q.set('nonce', nonce)
  try { localStorage.setItem(PENDING_KEY, JSON.stringify({ nonce, at: Date.now() } satisfies Pending)) } catch { /* noop */ }
  window.location.assign(`${pushUrl()}/auth/start?${q}`)
}

export interface Refreshed { token: string; expiresIn: number; email: string }
export class SessionExpired extends Error {}

/** Token d'accesso fresco dalla sessione. Lancia SessionExpired se la sessione non vale più (serve un nuovo accesso). */
export async function refreshAccessToken(): Promise<Refreshed | null> {
  const sid = read()
  if (!sid || !pushUrl()) return null
  const r = await fetch(pushUrl() + '/auth/refresh', { method: 'POST', headers: { Authorization: `Bearer ${sid}` }, body: '{}' })
  if (r.status === 401) { clearSession(); throw new SessionExpired('Sessione scaduta') }
  if (!r.ok) throw new Error(t('Server di accesso non raggiungibile'))
  const j = (await r.json()) as { access_token: string; expires_in: number; email: string }
  return { token: j.access_token, expiresIn: j.expires_in, email: j.email }
}

export async function logoutBroker(): Promise<void> {
  const sid = read()
  clearSession()
  if (sid && pushUrl()) await fetch(pushUrl() + '/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${sid}` }, body: '{}' }).catch(() => undefined)
}
