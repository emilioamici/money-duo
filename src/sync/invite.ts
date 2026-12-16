/**
 * Link d'invito: `…/money-duo/#join=<codice famiglia>`. Il codice è l'ID del file del database su Drive più, dopo un punto,
 * la chiave d'invito del Worker (`<fileId>.<chiave>`): l'ID da solo non basta per farsi aggiungere dal ponte, perché circola
 * in Drive e nelle email e non si può cambiare. La chiave invece si rigenera quando il capofamiglia toglie qualcuno.
 * Chi apre il link e accede con Google trova la famiglia già pronta: dal ponte del Worker, oppure con un tocco sul Selettore di Google.
 */
const KEY = 'moneyduo:joinId'
const KEYS = 'moneyduo:joinKeys'
const ID = /^[\w-]{10,100}$/
const JOIN_KEY = /^[\w-]{16,64}$/
const MAX_KEYS = 50

type KeyMap = Record<string, string>
const readKeys = (): KeyMap => {
  try { const o = JSON.parse(localStorage.getItem(KEYS) ?? '{}') as unknown; return o && typeof o === 'object' && !Array.isArray(o) ? (o as KeyMap) : {} } catch { return {} }
}
/** La chiave d'invito nota a questo dispositivo per quel file (del capofamiglia, o ricevuta con il codice). */
export function joinKey(fileId: string): string | null {
  const k = readKeys()[fileId]
  return typeof k === 'string' && JOIN_KEY.test(k) ? k : null
}
export function setJoinKey(fileId: string, key: string): void {
  if (!ID.test(fileId) || !JOIN_KEY.test(key)) return
  try {
    const rest = Object.entries(readKeys()).filter(([id]) => id !== fileId).slice(-(MAX_KEYS - 1))
    localStorage.setItem(KEYS, JSON.stringify(Object.fromEntries([...rest, [fileId, key]])))
  } catch { /* noop */ }
}

/** Il codice da condividere: l'ID del file con la chiave d'invito, se questo dispositivo la conosce. */
export const familyCode = (fileId: string): string => { const k = joinKey(fileId); return k ? `${fileId}.${k}` : fileId }
export const inviteLink = (fileId: string): string => `${window.location.origin}${import.meta.env.BASE_URL}#join=${familyCode(fileId)}`

/** Separa «<id>.<chiave>»; la chiave, se c'è e ha la forma giusta, si ricorda per quel file. */
function splitCode(code: string): string | null {
  const [id, key] = code.split('.', 2)
  if (!ID.test(id)) return null
  if (key && JOIN_KEY.test(key)) setJoinKey(id, key)
  return id
}

/** Dal testo incollato (codice, link d'invito o link di Drive) all'ID del file della famiglia; null se non è valido. Ricorda la chiave d'invito. */
export function parseFamilyCode(input: string): string | null {
  const s = input.trim()
  const m = /#join=([\w.-]+)/.exec(s) ?? /\/d\/([\w-]+)/.exec(s) ?? /[?&]id=([\w-]+)/.exec(s)
  return splitCode(m ? m[1] : s)
}

/** All'apertura: se l'indirizzo contiene un invito lo si ricorda (sopravvive al giro su Google) e lo si toglie dalla barra. */
export function consumeInviteFromUrl(): boolean {
  try {
    const m = /^#join=([\w.-]+)$/.exec(window.location.hash)
    if (!m) return false
    const id = splitCode(m[1])
    if (id) localStorage.setItem(KEY, id)
    history.replaceState(null, '', window.location.pathname + window.location.search)
    return true
  } catch { return false }
}

export function pendingInvite(): string | null {
  try { const v = localStorage.getItem(KEY); return v && ID.test(v) ? v : null } catch { return null }
}
export function setPendingInvite(id: string): void { try { if (ID.test(id)) localStorage.setItem(KEY, id) } catch { /* noop */ } }
export function clearInvite(): void { try { localStorage.removeItem(KEY) } catch { /* noop */ } }
