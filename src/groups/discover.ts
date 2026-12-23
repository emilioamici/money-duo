import { engine } from '../sync/engine'
import { setBridged, type DriveFile } from '../sync/drive'
import type { BridgeHouse } from '../sync/bridge'
import { GROUP_FILE_PREFIX, isGroupFile } from './model'
import { getGroups, hasLeft } from './registry'
import { rememberGroup } from './join'

/** Al massimo quanti gruppi nuovi si aprono a ogni ricerca (ognuno costa due chiamate a Drive). */
const MAX_NEW = 10

export interface GroupCandidate { id: string; bridged: boolean }

/**
 * I gruppi condivisi con me da aggiungere all'elenco di questo dispositivo: i file di gruppo che vedo direttamente su Drive
 * e quelli che il ponte del Worker mi elenca, tolti quelli che conosco già e quelli da cui sono uscito.
 */
export function groupCandidates(files: DriveFile[], houses: BridgeHouse[], known: Set<string>, left: (id: string) => boolean): GroupCandidate[] {
  const direct = files.filter(isGroupFile).map((f) => ({ id: f.id, bridged: false }))
  const viaBridge = houses.filter((h) => h.name.startsWith(GROUP_FILE_PREFIX) && !files.some((f) => f.id === h.id)).map((h) => ({ id: h.id, bridged: true }))
  const seen = new Set<string>()
  return [...direct, ...viaBridge].filter((g) => !known.has(g.id) && !left(g.id) && !seen.has(g.id) && !!seen.add(g.id)).slice(0, MAX_NEW)
}

/** Apre e registra come «da accettare» i gruppi candidati; quelli che non si aprono si lasciano stare. Ritorna quanti ne ha aggiunti. */
export async function addCandidates(list: GroupCandidate[]): Promise<number> {
  let added = 0
  for (const g of list) {
    try {
      if (g.bridged) setBridged(g.id, true)
      const { file, remote } = await engine.inspect(g.id)
      rememberGroup(file, remote, { pending: true }) // un gruppo trovato da solo è un invito: si accetta con un tocco
      added++
    } catch { if (g.bridged) setBridged(g.id, false) }
  }
  return added
}

const RECHECK_MS = 60 * 1000
let last = 0
let busy: Promise<number> | null = null

/**
 * Ritrova i gruppi condivisi con me che mancano dall'elenco di questo dispositivo (per esempio dopo essere usciti da Google,
 * su un telefono nuovo o se il browser ha cancellato i dati del sito). Si chiama all'apertura della sezione Gruppi;
 * senza `force` al massimo una volta al minuto. Ritorna quanti gruppi ha aggiunto.
 */
export function discoverGroups(force = false): Promise<number> {
  if (!engine.currentToken()) return Promise.resolve(0)
  if (!force && Date.now() - last < RECHECK_MS) return busy ?? Promise.resolve(0)
  last = Date.now()
  busy ??= (async () => {
    try {
      const [files, houses] = await Promise.all([engine.listCandidates().catch(() => [] as DriveFile[]), engine.houses().catch(() => [] as BridgeHouse[])])
      return await addCandidates(groupCandidates(files, houses, new Set(getGroups().map((g) => g.id)), force ? () => false : hasLeft)) // la ricerca a mano ripropone anche i gruppi lasciati o rifiutati
    } catch { return 0 } finally { busy = null }
  })()
  return busy
}
