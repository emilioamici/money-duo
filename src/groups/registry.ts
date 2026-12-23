/**
 * Elenco dei gruppi che questo dispositivo conosce (creati qui o a cui si è entrati). Solo riferimenti: id del file su Drive, nome,
 * se li ho creati io e se sono chiusi. I dati veri stanno nel file del gruppo su Drive (e in una copia locale per usarli offline).
 */
export interface KnownGroup {
  id: string
  name: string
  /** creato da me su questo account (posso invitare, chiudere ed eliminare) */
  owner: boolean
  closed?: boolean
  /** archiviato su questo dispositivo (gruppo vecchio): sta nella sezione «Archiviati», senza cambiare nulla per gli altri */
  archived?: boolean
  /** date del gruppo (AAAA-MM-GG), solo per mostrarle nell'elenco */
  startsAt?: string
  endsAt?: string
  /** foto-icona del gruppo (data URL), solo per mostrarla nell'elenco */
  icon?: string
  /** fissato in alto nell'elenco (solo su questo dispositivo) */
  pinned?: boolean
  /** la mia posizione nel gruppo, in centesimi (positivo = mi devono), aggiornata a ogni sincronizzazione */
  net?: number
  /** i saldi con le singole persone di questo gruppo (positivo = mi devono) */
  people?: { key: string; name: string; amount: number }[]
  /** ISO dell'ultima attività, per ordinare l'elenco */
  lastAt?: string
  /** invito ricevuto e non ancora accettato: il gruppo è stato letto una volta ma non si sincronizza né conta nei saldi finché non si accetta */
  pending?: boolean
}

const KEY = 'moneyduo:groups'
const listeners = new Set<() => void>()

function read(): KnownGroup[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    return Array.isArray(v) ? v.filter((x): x is KnownGroup => !!x && typeof (x as KnownGroup).id === 'string' && typeof (x as KnownGroup).name === 'string') : []
  } catch { return [] }
}

// l'elenco è letto una volta e poi tenuto in memoria: lo stesso riferimento finché non cambia (serve a useSyncExternalStore)
let cache: KnownGroup[] = typeof localStorage === 'undefined' ? [] : read()
function write(next: KnownGroup[]): void {
  cache = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* noop */ }
  listeners.forEach((l) => l())
}

export const getGroups = (): KnownGroup[] => cache
/** Gli inviti ricevuti e non ancora accettati. */
export const isPending = (id: string): boolean => !!cache.find((x) => x.id === id)?.pending
export const subscribeGroups = (l: () => void): (() => void) => { listeners.add(l); return () => { listeners.delete(l) } }

export function addGroup(g: KnownGroup): void {
  const rest = cache.filter((x) => x.id !== g.id)
  write([...rest, { ...(cache.find((x) => x.id === g.id) ?? {}), ...g }])
}
export function updateGroup(id: string, patch: Partial<Omit<KnownGroup, 'id'>>): void {
  const cur = cache.find((x) => x.id === id)
  if (!cur) return
  const next = { ...cur, ...patch }
  if (next.name === cur.name && !!next.closed === !!cur.closed && next.owner === cur.owner && next.startsAt === cur.startsAt && next.endsAt === cur.endsAt && next.icon === cur.icon && !!next.pinned === !!cur.pinned && next.net === cur.net && JSON.stringify(next.people) === JSON.stringify(cur.people) && next.lastAt === cur.lastAt && !!next.archived === !!cur.archived && !!next.pending === !!cur.pending) return
  write(cache.map((x) => (x.id === id ? next : x)))
}
export function removeGroup(id: string): void {
  write(cache.filter((x) => x.id !== id))
  try { localStorage.removeItem(LOCAL + id) } catch { /* noop */ }
}
/** Dopo l'uscita da questo account Google: si dimenticano i gruppi e le loro copie locali. */
export function clearGroups(): void {
  for (const g of cache) { try { localStorage.removeItem(LOCAL + g.id) } catch { /* noop */ } }
  write([])
}

export const LOCAL = 'moneyduo:group:'

// ---- gruppi da cui sono uscito: la ricerca automatica degli inviti non li ripropone (si rientra solo con il codice) ----
const LEFT = 'moneyduo:groups:left'
const leftIds = (): string[] => { try { return JSON.parse(localStorage.getItem(LEFT) ?? '[]') as string[] } catch { return [] } }
export const hasLeft = (id: string): boolean => leftIds().includes(id)
export function markLeft(id: string): void { try { localStorage.setItem(LEFT, JSON.stringify([...new Set([...leftIds(), id])].slice(-50))) } catch { /* noop */ } }
export function clearLeft(id: string): void { try { localStorage.setItem(LEFT, JSON.stringify(leftIds().filter((x) => x !== id))) } catch { /* noop */ } }
