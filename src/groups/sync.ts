import { useEffect, useSyncExternalStore } from 'react'
import type { Db, Member } from '../types'
import { mergeDb, parseDb, sameData } from '../lib/merge'
import { nowIso } from '../lib/ids'
import { t } from '../i18n'
import * as drive from '../sync/drive'
import { DriveError, isBridged } from '../sync/drive'
import { engine } from '../sync/engine'
import { ensureRegistered } from '../sync/bridge'
import { hasSession } from '../sync/auth'
import { addGroup, getGroups, isPending, LOCAL, updateGroup } from './registry'
import { buildSettlement, createGroupDb, createQuickGroupDb, ensureMe, groupFileName, isGroupDb, lastActivity, memberByEmail, netOf, peopleOf, type QuickSplitEntry } from './model'

/**
 * Sincronizzazione di UN gruppo con il suo file su Drive: stesso ciclo del database di famiglia (leggi la versione →
 * se è cambiata scarica e unisci per record → invia solo se serve), ma indipendente: il gruppo ha il suo file, la sua copia
 * locale e le sue persone. Il token Google è quello della sessione (lo rinnova il motore principale).
 */

export type GroupStatus = 'loading' | 'synced' | 'syncing' | 'pending' | 'offline' | 'auth' | 'error'

export interface GroupState {
  db: Db | null
  status: GroupStatus
  error: string | null
  /** posso invitare e togliere persone (proprietario del file) */
  canShare: boolean
  /** true se il gruppo è in sola lettura (es. gruppo split rapido aperto da chi non è il creatore) */
  readOnly?: boolean
  ownerEmail: string | null
}

interface Saved { db: Db; version: string | null; dirty: boolean }

const SYNC_EVERY_MS = 60_000

let nameCache: { email: string; name: string } | null = null
/** Il nome completo dell'account Google in uso (con l'accesso persistente l'app conosce solo l'email: il nome si chiede a Google una volta). */
export async function googleName(token: string): Promise<string | null> {
  const s = engine.getSnapshot()
  if (s.name) return s.name
  if (nameCache && nameCache.email === s.email) return nameCache.name
  try { const me = await drive.about(token); nameCache = { email: me.email, name: me.name }; return me.name } catch { return null }
}

function loadSaved(id: string): Saved | null {
  try {
    const raw = localStorage.getItem(LOCAL + id)
    if (!raw) return null
    const j = JSON.parse(raw) as { db: unknown; version: string | null; dirty: boolean }
    return { db: parseDb(j.db), version: j.version ?? null, dirty: !!j.dirty }
  } catch { return null }
}

export class GroupSync {
  private state: GroupState
  private listeners = new Set<() => void>()
  private version: string | null = null
  private dirty = false
  private running = false
  private rerun = false
  private debounce: ReturnType<typeof setTimeout> | undefined
  private timer: ReturnType<typeof setInterval> | undefined
  private users = 0
  private onVisible = () => { if (document.visibilityState === 'visible') void this.syncNow() }
  private onOnline = () => void this.syncNow()

  constructor(readonly id: string) {
    const saved = loadSaved(id)
    if (saved) { this.version = saved.version; this.dirty = saved.dirty }
    this.state = { db: saved?.db ?? null, status: saved ? (saved.dirty ? 'pending' : 'synced') : 'loading', error: null, canShare: false, ownerEmail: null }
  }

  subscribe = (fn: () => void): (() => void) => { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  getSnapshot = (): GroupState => this.state
  private set(patch: Partial<GroupState>): void { this.state = { ...this.state, ...patch }; this.listeners.forEach((l) => l()) }

  /** Chi sono io: l'account Google con cui sono entrato (con il suo nome completo) e se uso solo i gruppi (nessuna famiglia collegata). */
  private identity = async (token: string): Promise<{ email: string; name: string; guest: boolean } | null> => {
    const s = engine.getSnapshot()
    return s.email ? { email: s.email, name: (await googleName(token)) ?? s.email.split('@')[0], guest: !s.fileId } : null
  }

  private save(): void {
    if (!this.state.db) return
    try { localStorage.setItem(LOCAL + this.id, JSON.stringify({ db: this.state.db, version: this.version, dirty: this.dirty })) } catch { /* noop */ }
  }

  /** Il gruppo è aperto da una schermata: si sincronizza ogni minuto e quando si torna sull'app. */
  start(): void {
    if (this.users++ > 0) return
    window.addEventListener('online', this.onOnline)
    document.addEventListener('visibilitychange', this.onVisible)
    this.timer = setInterval(() => void this.syncNow(), SYNC_EVERY_MS)
    void this.syncNow()
  }
  stop(): void {
    if (--this.users > 0) return
    this.users = 0
    window.removeEventListener('online', this.onOnline)
    document.removeEventListener('visibilitychange', this.onVisible)
    clearInterval(this.timer); clearTimeout(this.debounce)
  }

  /** Applica una modifica fatta qui: salva la copia locale e programma l'invio a Drive. */
  commit = (fn: (db: Db) => Db): void => {
    const prev = this.state.db
    if (!prev) return
    const next = fn(prev)
    if (next === prev) return
    this.dirty = true
    this.set({ db: { ...next, meta: { ...next.meta, updatedAt: nowIso() } }, status: this.state.status === 'syncing' || this.state.status === 'auth' ? this.state.status : 'pending' })
    this.save()
    clearTimeout(this.debounce)
    this.debounce = setTimeout(() => void this.syncNow(), 1500)
  }

  async syncNow(): Promise<void> {
    if (isPending(this.id)) return // un invito non accettato non si tocca: sincronizzare aggiungerebbe me al gruppo
    if (this.running) { this.rerun = true; return }
    if (!navigator.onLine) return this.set({ status: 'offline' })
    let token = engine.currentToken()
    if (!token && hasSession()) { await engine.brokerRenew(); token = engine.currentToken() }
    if (!token) return this.set({ status: 'auth' })

    this.running = true
    clearTimeout(this.debounce)
    this.set({ status: 'syncing', error: null })
    try {
      const meta = await drive.getMeta(token, this.id)
      let version = meta.version
      const ownerEmail = meta.owners?.[0]?.emailAddress ?? this.state.ownerEmail
      const canShare = !!(meta.ownedByMe || meta.capabilities?.canShare)
      let needPush = this.dirty

      if (!this.state.db || this.version === null || meta.version !== this.version) {
        const remote = parseDb(await drive.download(token, this.id))
        if (!isGroupDb(remote)) throw new Error(t('Questo file non è un gruppo di Money Duo.'))
        const local = this.state.db
        const merged = local ? mergeDb(local, remote) : remote
        this.set({ db: merged })
        if (local && !sameData(merged, remote)) needPush = true
      }

      const readOnly = meta.capabilities?.canEdit === false || (!!this.state.db?.group?.quick && !meta.ownedByMe)
      this.set({ ownerEmail, canShare, readOnly })
      if (readOnly) needPush = false

      // chi apre il gruppo con il suo account: se manca tra le persone si aggiunge, se era solo invitato si segna come entrato
      const me = await this.identity(token)
      if (!readOnly && me && this.state.db) {
        const withMe = ensureMe(this.state.db, me, me.guest)
        if (withMe !== this.state.db) { this.set({ db: withMe }); needPush = true }
      }

      if (needPush && this.state.db) {
        const seq = this.state
        const out: Db = { ...this.state.db, meta: { ...this.state.db.meta, updatedAt: nowIso(), updatedBy: me?.email ?? this.state.db.meta.updatedBy, revision: this.state.db.meta.revision + 1 } }
        const f = await drive.updateFile(token, this.id, JSON.stringify(out), version)
        version = f.version
        // le modifiche fatte durante l'invio restano da inviare
        this.dirty = this.state.db !== seq.db
        this.set({ db: this.dirty ? this.state.db : out })
        if (this.dirty) needPush = true
      } else this.dirty = false
      this.version = version
      this.save()
      this.set({ status: this.dirty ? 'pending' : 'synced' })
      if (this.state.db) updateGroup(this.id, { name: this.state.db.family.name, closed: !!this.state.db.group?.closed, startsAt: this.state.db.group?.startsAt, endsAt: this.state.db.group?.endsAt, icon: this.state.db.group?.icon, net: netOf(this.state.db, memberByEmail(this.state.db, me?.email)?.id), people: peopleOf(this.state.db, memberByEmail(this.state.db, me?.email)?.id), lastAt: lastActivity(this.state.db) })
      // il creatore, con l'accesso persistente, affida il gruppo al ponte del Worker: gli ospiti entrano senza il Selettore di Google
      if (canShare && me && ownerEmail && ownerEmail.toLowerCase() === me.email.toLowerCase() && !isBridged(this.id)) void ensureRegistered(this.id, token, { owner: true })
      if (this.dirty) this.debounce = setTimeout(() => void this.syncNow(), 1000)
    } catch (e) {
      this.fail(e)
    } finally {
      this.running = false
      if (this.rerun) { this.rerun = false; void this.syncNow() }
    }
  }

  private fail(e: unknown): void {
    if (e instanceof DriveError && e.status === 401) return this.set({ status: 'auth', error: t('Sessione Google scaduta: riconnettiti per continuare a sincronizzare.') })
    if (e instanceof DriveError && e.status === 409) { this.version = null; this.dirty = true; this.set({ status: 'pending' }); this.debounce = setTimeout(() => void this.syncNow(), 300); return }
    if (e instanceof DriveError && e.status === 404) return this.set({ status: 'error', error: t('Non riesco più ad aprire questo gruppo: forse sei stato tolto dal gruppo o il file è stato eliminato.') })
    if (e instanceof DriveError && e.status === 403) return this.set({ status: 'error', error: t('Permesso negato: serve l\'accesso in modifica al gruppo.') })
    if (e instanceof DriveError) return this.set({ status: 'error', error: t('Errore Google Drive ({status}): {message}', { status: e.status, message: e.message }) })
    if (e instanceof TypeError || !navigator.onLine) return this.set({ status: 'offline' })
    this.set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
  }
}

const instances = new Map<string, GroupSync>()
export function groupSync(id: string): GroupSync {
  let g = instances.get(id)
  if (!g) instances.set(id, (g = new GroupSync(id)))
  return g
}
export function forgetGroupSync(id: string): void { instances.delete(id) }

/** Segna nel gruppo `id` che io ho pagato `cents` a chi ha l'email `otherEmail` (un pagamento tra i loro conti split). Ritorna false se non si può (gruppo non caricato, persona assente). */
export function settleInGroup(id: string, otherEmail: string, cents: number): boolean {
  const g = groupSync(id)
  const db = g.getSnapshot().db
  const meG = db ? memberByEmail(db, engine.getSnapshot().email) : null
  const other = db ? memberByEmail(db, otherEmail) : null
  if (!db || !meG || !other || cents <= 0) return false
  g.commit((d) => ({ ...d, transactions: [...d.transactions, buildSettlement(meG.id, other.id, cents, meG.id)] }))
  return true
}

let lastAll = 0
/** Sincronizza uno dopo l'altro tutti i gruppi attivi dell'elenco (per aggiornare i saldi senza aprirli); al massimo una volta ogni 30 secondi. */
export async function syncAllGroups(): Promise<void> {
  if (Date.now() - lastAll < 30_000) return
  lastAll = Date.now()
  for (const g of getGroups()) if (!g.archived && !g.pending) { try { await groupSync(g.id).syncNow() } catch { /* un gruppo che non si sincronizza non ferma gli altri */ } }
}

/** Apre (e tiene sincronizzato finché lo schermo è aperto) il gruppo `id`. */
export function useGroup(id: string): { state: GroupState; commit: (fn: (db: Db) => Db) => void; syncNow: () => void; me: Member | null } {
  const g = groupSync(id)
  const state = useSyncExternalStore(g.subscribe, g.getSnapshot)
  const email = useSyncExternalStore(engine.subscribe, () => engine.getSnapshot().email)
  useEffect(() => { g.start(); return () => g.stop() }, [g])
  return { state, commit: g.commit, syncNow: () => void g.syncNow(), me: state.db ? memberByEmail(state.db, email) : null }
}

/** Crea un gruppo nuovo: un file nel Drive di chi lo crea (nella cartella `_duoDB/moneyduo`), che diventa il proprietario. Ritorna l'id del file. */
export async function createGroup(name: string): Promise<string> {
  const token = engine.currentToken()
  const s = engine.getSnapshot()
  if (!token || !s.email) throw new Error(t('Accedi con Google per creare un gruppo.'))
  const db = createGroupDb(name, { name: (await googleName(token)) ?? s.email.split('@')[0], email: s.email }, !s.fileId)
  const folderId = await drive.ensureDefaultFolder(token).catch(() => null)
  const f = await drive.createFile(token, JSON.stringify(db), groupFileName(name), folderId, 'group')
  addGroup({ id: f.id, name: db.family.name, owner: true })
  try { localStorage.setItem(LOCAL + f.id, JSON.stringify({ db, version: f.version, dirty: false })) } catch { /* noop */ }
  void ensureRegistered(f.id, token, { owner: true, force: true })
  return f.id
}

/** Crea un gruppo split rapido e lo condivide in sola lettura con chiunque abbia il link (se i permessi Drive lo consentono). */
export async function createQuickGroup(name: string, entries: QuickSplitEntry[]): Promise<{ id: string; shared: boolean }> {
  const token = engine.currentToken()
  const s = engine.getSnapshot()
  if (!token || !s.email) throw new Error(t('Accedi con Google per creare un gruppo.'))
  const db = createQuickGroupDb(name, { name: (await googleName(token)) ?? s.email.split('@')[0], email: s.email }, entries, !s.fileId)
  const folderId = await drive.ensureDefaultFolder(token).catch(() => null)
  const f = await drive.createFile(token, JSON.stringify(db), groupFileName(name), folderId, 'group')
  let shared = false
  try {
    await drive.shareAnyoneRead(token, f.id)
    shared = true
  } catch {
    shared = false
  }
  addGroup({ id: f.id, name: db.family.name, owner: true })
  try { localStorage.setItem(LOCAL + f.id, JSON.stringify({ db, version: f.version, dirty: false })) } catch { /* noop */ }
  return { id: f.id, shared }
}

export { ensureMe }
