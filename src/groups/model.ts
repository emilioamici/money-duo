import type { Account, Db, Member, SplitMode, Transaction } from '../types'
import { createDefaultDb, MEMBER_COLORS } from '../lib/defaults'
import { expenseShares, familyBalances, simplifyDebts, txPayments, type Debt } from '../lib/calc'
import { nowIso, uid } from '../lib/ids'
import { t } from '../i18n'

/**
 * Gruppi temporanei (un viaggio, una cena, un evento…) per dividere le spese con altre persone, anche ospiti.
 * Il file di un gruppo ha la stessa forma del database di famiglia (`Db`), con `group` valorizzato: i membri sono le persone,
 * ognuna ha un solo «conto split» nel gruppo, le spese sono spese divise e i pagamenti tra persone sono trasferimenti tra i loro conti split.
 * Così si riusano la divisione delle spese, i saldi tra persone e la sincronizzazione già collaudati.
 */

export const GROUP_FILE_PREFIX = 'moneyduo-gruppo-'
export const GROUP_KIND = 'group'

/** Il file Drive è di un gruppo? (proprietà dedicata, oppure il nome per i file visti dal ponte del Worker) */
export const isGroupFile = (f: { name?: string; properties?: Record<string, string> }): boolean =>
  f.properties?.moneyduo === GROUP_KIND || (f.name ?? '').startsWith(GROUP_FILE_PREFIX)

export const isGroupDb = (db: Db): boolean => !!db.group
export const isClosed = (db: Db): boolean => !!db.group?.closed

export const groupFileName = (name: string): string => {
  const slug = name.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'gruppo'
  return `${GROUP_FILE_PREFIX}${slug}.json`
}

/** Il conto split di una persona nel gruppo: uno solo, con id fisso. */
export const accountIdOf = (memberId: string): string => `acc-${memberId}`

function splitAccount(m: Member, order: number): Account {
  const now = nowIso()
  return { id: accountIdOf(m.id), name: m.name, group: 'other', members: [m.id], initialBalance: 0, excludeFromTotal: false, splitAccount: true, hidden: false, order, by: m.id, createdAt: now, updatedAt: now }
}

const lower = (s: string | null | undefined) => (s ?? '').trim().toLowerCase()

/** Nuovo gruppo: chi lo crea è il primo membro. `guest`: chi lo crea non ha una famiglia (solo gruppi). */
export function createGroupDb(name: string, me: { name: string; email: string }, guest = false): Db {
  const now = nowIso()
  const id = uid()
  const member: Member = { id, name: me.name.trim() || me.email.split('@')[0], email: me.email, color: MEMBER_COLORS[0], active: true, joinedAt: now, ...(guest ? { guest: true } : {}), updatedAt: now }
  return {
    ...createDefaultDb(),
    family: { name: name.trim() || t('Gruppo'), updatedAt: now },
    members: [member],
    accounts: [splitAccount(member, 0)],
    categories: [],
    group: {},
  }
}

/** Ogni persona attiva ha il suo conto split (se manca lo si crea). */
export function ensureAccounts(db: Db): Db {
  const have = new Set(db.accounts.map((a) => a.id))
  const missing = db.members.filter((m) => !have.has(accountIdOf(m.id)))
  if (!missing.length) return db
  return { ...db, accounts: [...db.accounts, ...missing.map((m, i) => splitAccount(m, db.accounts.length + i))] }
}

export const memberByEmail = (db: Db, email: string | null | undefined): Member | null =>
  (email ? db.members.find((m) => lower(m.email) === lower(email) && m.active) : undefined) ?? null

/** Aggiunge una persona (per esempio un ospite invitato con la sua email Google). */
export function addPerson(db: Db, name: string, email: string | null, opts: { guest?: boolean; joined?: boolean } = {}): Db {
  const now = nowIso()
  const m: Member = { id: uid(), name: name.trim() || (email ? email.split('@')[0] : t('Ospite')), email: email ? email.trim() : null, color: MEMBER_COLORS[db.members.length % MEMBER_COLORS.length], active: true, joinedAt: opts.joined ? now : null, ...(opts.guest ? { guest: true } : {}), updatedAt: now }
  return ensureAccounts({ ...db, members: [...db.members, m], meta: { ...db.meta, updatedAt: now } })
}

const localPart = (email: string | null | undefined): string => lower((email ?? '').split('@')[0])

/**
 * Chi apre il gruppo con il proprio account Google: se è già tra le persone si segna che è entrato, altrimenti si aggiunge
 * (arrivato dal link o dal codice). Il nome di ogni persona è il nome completo del suo account Google: chi era solo invitato, o aveva come nome
 * la parte prima della @ dell'email, lo prende da lì. Ritorna il gruppo aggiornato.
 */
export function ensureMe(db: Db, me: { name: string; email: string }, guest: boolean): Db {
  const found = memberByEmail(db, me.email)
  const now = nowIso()
  if (!found) return addPerson(db, me.name, me.email, { guest, joined: true })
  const full = me.name.trim()
  const rename = !!full && full !== found.name && (!found.joinedAt || lower(found.name) === localPart(found.email))
  if (found.joinedAt && !rename) return db
  return { ...db, members: db.members.map((m) => (m.id === found.id ? { ...m, ...(rename ? { name: full } : {}), joinedAt: m.joinedAt ?? now, updatedAt: now } : m)) }
}

/** Toglie una persona dal gruppo: resta nello storico delle spese ma non è più selezionabile. */
export function removePerson(db: Db, id: string): Db {
  const now = nowIso()
  return { ...db, members: db.members.map((m) => (m.id === id ? { ...m, active: false, updatedAt: now } : m)) }
}

export interface ExpenseInput {
  title: string
  /** centesimi, > 0 */
  amount: number
  date: string
  /** chi ha pagato e quanto (la somma deve fare `amount`) */
  payers: Array<{ member: string; amount: number }>
  participants: string[]
  splitMode: SplitMode
  splitValues: Record<string, number> | null
  by: string | null
  /** collegamento alla spesa sul conto di una persona con la famiglia (vedi `Transaction.group`) */
  id?: string
}

export function buildExpense(i: ExpenseInput): Transaction {
  const now = nowIso()
  const single = i.payers.length === 1
  return {
    id: i.id ?? uid(), type: 'expense', amount: i.amount, date: i.date, accountId: accountIdOf(i.payers[0].member), toAccountId: null, categoryId: null,
    title: i.title.trim(), note: '', paidBy: single ? i.payers[0].member : null, participants: i.participants, splitMode: i.splitMode, splitValues: i.splitValues,
    payments: single ? null : i.payers.map((p) => ({ member: p.member, accountId: accountIdOf(p.member), amount: p.amount })), tags: [], by: i.by, createdAt: now, updatedAt: now,
  }
}

/** Il pagamento di `from` verso `to` per saldare un debito: un trasferimento tra i loro conti split. */
export function buildSettlement(from: string, to: string, amount: number, by: string | null, date = nowIso()): Transaction {
  const now = nowIso()
  return {
    id: uid(), type: 'transfer', amount, date, accountId: accountIdOf(from), toAccountId: accountIdOf(to), categoryId: null,
    title: t('Pagamento'), note: '', paidBy: from, participants: [], splitMode: 'equal', splitValues: null, payments: null, tags: [], by, createdAt: now, updatedAt: now,
  }
}

export const isSettlement = (tx: Transaction): boolean => tx.type === 'transfer'

/** Chi deve soldi a chi (saldi semplificati tra le persone), già al netto dei pagamenti registrati. */
/** Chi deve a chi: debiti tra coppie, oppure ridotti al minimo se il creatore ha attivato «Semplifica debiti». */
export const debtsOf = (db: Db): Debt[] => (db.group?.simplify ? simplifyDebts(familyBalances(db, db.transactions)) : familyBalances(db, db.transactions))

export interface PersonTotals { member: string; paid: number; share: number; sent: number; received: number; net: number }

/**
 * Per ogni persona: quanto ha pagato, la sua quota delle spese, quanto ha versato/ricevuto con i pagamenti e il saldo
 * (positivo = gli altri le devono quella cifra, negativo = deve lei).
 */
export function totalsOf(db: Db): PersonTotals[] {
  const rows = new Map<string, PersonTotals>(db.members.map((m) => [m.id, { member: m.id, paid: 0, share: 0, sent: 0, received: 0, net: 0 }]))
  const row = (id: string): PersonTotals => { let r = rows.get(id); if (!r) rows.set(id, (r = { member: id, paid: 0, share: 0, sent: 0, received: 0, net: 0 })); return r }
  const owner = (accountId: string): string | null => db.accounts.find((a) => a.id === accountId)?.members[0] ?? null
  for (const tx of db.transactions) {
    if (tx.type === 'expense') {
      for (const p of txPayments(tx)) if (p.member) row(p.member).paid += p.amount
      if (tx.participants.length) for (const s of expenseShares(tx)) row(s.member).share += s.amount
    } else if (tx.type === 'transfer' && tx.toAccountId) {
      const from = owner(tx.accountId), to = owner(tx.toAccountId)
      if (from) row(from).sent += tx.amount
      if (to) row(to).received += tx.amount
    }
  }
  for (const r of rows.values()) r.net = r.paid - r.share + r.sent - r.received
  return [...rows.values()]
}

/** Totale speso dal gruppo (solo le spese, non i pagamenti tra persone). */
export const totalSpent = (db: Db): number => db.transactions.filter((x) => x.type === 'expense').reduce((s, x) => s + x.amount, 0)

/** Si può eliminare un gruppo solo se non ha nessuna transazione (spesa o pagamento): altrimenti si chiude. */
export const canDeleteGroup = (db: Db): boolean => db.transactions.length === 0

/** «12–20 lug 2026», «28 giu – 5 lug 2026», «dal 12 lug 2026», «fino al 20 lug 2026»; stringa vuota senza date. */
export function dateRangeLabel(start?: string, end?: string, loc = 'it-IT'): string {
  const d = (s: string) => new Date(s + 'T12:00:00')
  const one = (s: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, o).format(d(s)).replace(/\./g, '')
  const full = { day: 'numeric', month: 'short', year: 'numeric' } as const
  if (start && end) {
    const a = d(start), b = d(end)
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return a.getDate() === b.getDate() ? one(start, full) : `${a.getDate()}–${one(end, full)}`
    if (a.getFullYear() === b.getFullYear()) return `${one(start, { day: 'numeric', month: 'short' })} – ${one(end, full)}`
    return `${one(start, full)} – ${one(end, full)}`
  }
  if (start) return t('dal {d}', { d: one(start, full) })
  if (end) return t('fino al {d}', { d: one(end, full) })
  return ''
}
