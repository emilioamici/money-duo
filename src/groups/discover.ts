import { engine } from '../sync/engine'
import { setBridged, type DriveFile } from '../sync/drive'
import type { BridgeHouse } from '../sync/bridge'
import type { Db } from '../types'
import { GROUP_FILE_PREFIX, isGroupFile } from './model'
import { getGroups, hasLeft, markLeft } from './registry'
import { rememberGroup } from './join'

/** Al massimo quanti gruppi nuovi si aprono a ogni ricerca (ognuno costa due chiamate a Drive). */
const MAX_NEW = 10

export interface GroupCandidate { id: string; bridged: boolean }

export interface PendingGroup {
  id: string
  name: string
  bridged: boolean
  icon?: string
  startsAt?: string
  endsAt?: string
  file: DriveFile
  remote: Db
}

/**
 * I gruppi condivisi con me da proporre per l'aggiunta su questo dispositivo: i file di gruppo che vedo direttamente su Drive
 * e quelli che il ponte del Worker mi elenca, tolti quelli che conosco già e quelli da cui sono uscito o che ho ignorato.
 */
export function groupCandidates(files: DriveFile[], houses: BridgeHouse[], known: Set<string>, left: (id: string) => boolean): GroupCandidate[] {
  const direct = files.filter(isGroupFile).map((f) => ({ id: f.id, bridged: false }))
  const viaBridge = houses.filter((h) => h.name.startsWith(GROUP_FILE_PREFIX) && !files.some((f) => f.id === h.id)).map((h) => ({ id: h.id, bridged: true }))
  const seen = new Set<string>()
  return [...direct, ...viaBridge].filter((g) => !known.has(g.id) && !left(g.id) && !seen.has(g.id) && !!seen.add(g.id)).slice(0, MAX_NEW)
}

let pending: PendingGroup[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export const getPendingGroups = (): PendingGroup[] => pending
export function subscribePendingGroups(l: () => void): () => void {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

/** Aggiunge il gruppo trovato all'elenco solo dopo il consenso esplicito dell'utente. */
export function acceptPendingGroup(id: string): boolean {
  const g = pending.find((x) => x.id === id)
  if (!g) return false
  if (g.bridged) setBridged(g.id, true)
  rememberGroup(g.file, g.remote)
  pending = pending.filter((x) => x.id !== id)
  emit()
  return true
}

/** Ignora il gruppo trovato (lo segna come escluso su questo dispositivo così non ricompare). */
export function dismissPendingGroup(id: string): void {
  const g = pending.find((x) => x.id === id)
  if (g?.bridged) setBridged(g.id, false)
  markLeft(id)
  pending = pending.filter((x) => x.id !== id)
  emit()
}

/** Solo per i test: svuota la lista dei gruppi in attesa. */
export function resetPendingGroups(): void {
  pending = []
  emit()
}

/** Ispeziona i gruppi candidati senza aggiungerli all'elenco; ritorna i nuovi gruppi da confermare. */
export async function inspectCandidates(list: GroupCandidate[]): Promise<PendingGroup[]> {
  const out: PendingGroup[] = []
  for (const g of list) {
    try {
      if (g.bridged) setBridged(g.id, true)
      const { file, remote } = await engine.inspect(g.id)
      out.push({
        id: g.id,
        name: remote.family.name,
        bridged: g.bridged,
        icon: remote.group?.icon,
        startsAt: remote.group?.startsAt,
        endsAt: remote.group?.endsAt,
        file,
        remote,
      })
    } catch { if (g.bridged) setBridged(g.id, false) }
  }
  return out
}

/** Ispeziona i candidati e li mette in attesa di conferma (senza aggiungerli in automatico). Ritorna quanti ne ha accodati. */
export async function queueCandidates(list: GroupCandidate[]): Promise<number> {
  const known = new Set(pending.map((g) => g.id))
  const found = await inspectCandidates(list.filter((g) => !known.has(g.id)))
  if (found.length) {
    pending = [...pending, ...found]
    emit()
  }
  return found.length
}

const RECHECK_MS = 10 * 60 * 1000
let last = 0
let busy: Promise<number> | null = null

/**
 * Cerca i gruppi condivisi con me che mancano dall'elenco di questo dispositivo e li mette in attesa di conferma
 * (nessun gruppo viene aggiunto in automatico senza il consenso dell'utente).
 * Senza `force` al massimo una volta ogni 10 minuti. Ritorna quanti nuovi gruppi sono stati trovati.
 */
export function discoverGroups(force = false): Promise<number> {
  if (!engine.currentToken()) return Promise.resolve(0)
  if (!force && Date.now() - last < RECHECK_MS) return busy ?? Promise.resolve(0)
  last = Date.now()
  busy ??= (async () => {
    try {
      const [files, houses] = await Promise.all([engine.listCandidates().catch(() => [] as DriveFile[]), engine.houses().catch(() => [] as BridgeHouse[])])
      const known = new Set([...getGroups().map((g) => g.id), ...pending.map((g) => g.id)])
      return await queueCandidates(groupCandidates(files, houses, known, hasLeft))
    } catch { return 0 } finally { busy = null }
  })()
  return busy
}
