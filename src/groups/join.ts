import type { Db } from '../types'
import { parseDb } from '../lib/merge'
import { t } from '../i18n'
import * as drive from '../sync/drive'
import { DriveError, setBridged, type DriveFile } from '../sync/drive'
import { engine } from '../sync/engine'
import { bridgeAvailable, joinHouse } from '../sync/bridge'
import { pickerConfigured } from '../sync/picker'
import { addGroup, clearLeft } from './registry'
import { isGroupDb, isGroupFile } from './model'

const notFound = (e: unknown) => e instanceof DriveError && e.status === 404

/** Registra un gruppo già letto tra quelli di questo dispositivo. Lancia se il file non è un gruppo. */
export function rememberGroup(file: DriveFile, db: Db, opts: { pending?: boolean } = {}): void {
  if (!isGroupDb(db) && !isGroupFile(file)) throw new Error(t('Questo file non è un gruppo di Money Duo.'))
  addGroup({ id: file.id, name: db.family.name, owner: !!file.ownedByMe, closed: !!db.group?.closed, startsAt: db.group?.startsAt, endsAt: db.group?.endsAt, pending: !!opts.pending })
}

async function tryOpen(token: string, id: string): Promise<{ file: DriveFile; db: Db }> {
  const file = await drive.getMeta(token, id)
  return { file, db: parseDb(await drive.download(token, id)) }
}

/**
 * Apre un gruppo con il codice (l'ID del file): prima l'accesso diretto, poi il ponte del Worker (che con l'accesso del creatore
 * ti aggiunge tra gli scrittori), poi, se serve, il Selettore di Google (un tocco). Registra il gruppo e ne ritorna l'id.
 */
export async function joinGroup(id: string): Promise<string> {
  const token = engine.currentToken()
  if (!token) throw new Error(t('Accedi con Google per entrare in un gruppo.'))
  let opened: { file: DriveFile; db: Db } | null = null
  try { opened = await tryOpen(token, id) } catch (e) { if (!notFound(e)) throw e }
  if (!opened && (await bridgeAvailable())) {
    setBridged(id, true)
    try {
      try { opened = await tryOpen(token, id) } catch (e) { if (!notFound(e)) throw e }
      if (!opened) {
        const r = await joinHouse(id, token)
        if (r.ok) { try { opened = await tryOpen(token, id) } catch (e) { if (!notFound(e)) throw e } }
        else if (r.status && r.status !== 404) throw new Error(r.error || t('Il server non ha accettato il codice ({status}).', { status: r.status }))
      }
    } finally { if (!opened) setBridged(id, false) }
  }
  if (!opened && pickerConfigured()) {
    const picked = await engine.pickDatabase(id)
    if (picked) opened = await tryOpen(token, picked.id)
  }
  if (!opened) throw new Error(t('Non riesco ad aprire il gruppo: controlla il codice e che chi lo ha creato ti abbia invitato con questo account Google.'))
  clearLeft(opened.file.id)   // con il codice si può rientrare in un gruppo da cui si era usciti
  rememberGroup(opened.file, opened.db)
  return opened.file.id
}
