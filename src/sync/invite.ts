/**
 * Link nell'email d'invito: `…/#join=<ID del file del database su Drive>`. Il link da solo non dà accesso a nulla: apre la famiglia
 * solo a chi è stato invitato per email (il file è condiviso con il suo account Google). Chi lo apre e accede trova la famiglia
 * già pronta: dal ponte del Worker, oppure con un tocco sul Selettore di Google.
 */
const KEY = 'moneyduo:joinId'
const OLD_KEYS = 'moneyduo:joinKeys' // chiavi dei codici famiglia, tolti nella 4.1.8
const ID = /^[\w-]{10,100}$/

/** Base assoluta dell'app senza il `.` di `import.meta.env.BASE_URL` (che con `base: './'` produrrebbe `https://dominio./`). */
const appBase = (): string => new URL('./', `${window.location.origin}${window.location.pathname || '/'}`).href

export const inviteLink = (fileId: string): string => `${appBase()}#join=${fileId}`

/** All'apertura: se l'indirizzo contiene un invito lo si ricorda (sopravvive al giro su Google) e lo si toglie dalla barra. */
export function consumeInviteFromUrl(): boolean {
  try {
    localStorage.removeItem(OLD_KEYS)
    const m = /^#join=([\w.-]+)$/.exec(window.location.hash)
    if (!m) return false
    const id = m[1].split('.')[0] // i link di prima avevano anche una chiave dopo il punto: si ignora
    if (ID.test(id)) localStorage.setItem(KEY, id)
    history.replaceState(null, '', window.location.pathname + window.location.search)
    return true
  } catch { return false }
}

export function pendingInvite(): string | null {
  try { const v = localStorage.getItem(KEY); return v && ID.test(v) ? v : null } catch { return null }
}
export function setPendingInvite(id: string): void { try { if (ID.test(id)) localStorage.setItem(KEY, id) } catch { /* noop */ } }
export function clearInvite(): void { try { localStorage.removeItem(KEY) } catch { /* noop */ } }

/** Link di sola lettura per un gruppo split rapido: `…/#split=<ID del file su Drive>`. */
export const quickSplitLink = (fileId: string): string => `${appBase()}#split=${fileId}`

/** Estrae l'ID del gruppo split rapido da un hash `#split=<fileId>`, se valido. */
export function parseQuickSplitHash(hash: string): string | null {
  const m = /^#split=([\w-]+)$/.exec(hash)
  return m && ID.test(m[1]) ? m[1] : null
}
