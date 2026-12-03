import { t } from '../i18n'
import type { Account, Category, Db } from '../types'
import { SCHEMA_VERSION } from '../types'
import { nowIso, uid } from './ids'

/** I dati di esempio non sono "modifiche dell'utente": con timestamp epoch perdono sempre contro qualsiasi modifica reale nei merge. */
export const SEED_TIME = '1970-01-01T00:00:00.000Z'

/**
 * Struttura di avvio NEUTRA: nessun dato personale.
 * I conti reali, i saldi e le transazioni vengono creati nell'app e salvati su Google Drive.
 */

export const PALETTE = [
  '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#14b8a6',
  '#0ea5e9', '#6366f1', '#8b5cf6', '#ec4899', '#64748b', '#78716c',
]

export const MEMBER_COLORS = ['#3f9c86', '#e08a7b', '#d9a441', '#6aa4c9', '#9b86c9', '#c56f8e', '#7fae6a', '#b89b86']

export const ICONS = [
  '🍽️', '🛒', '🍕', '☕', '🏠', '💡', '🔧', '🚗', '⛽', '🚌', '✈️', '🎉',
  '🎬', '🏃', '💊', '🛍️', '👕', '📱', '🎓', '👶', '🐶', '🎁', '💼', '💰',
  '🏦', '📈', '🧾', '🔑', '🧴', '🎮', '📚', '🍷', '🏖️', '🚲', '🔌', '📦',
]

type Seed = { id: string; name: string; icon: string; color: string; subs?: Array<[string, string]> }

const EXPENSE: Seed[] = [
  { id: 'food', name: 'Cibo', icon: '🍽️', color: '#f97316', subs: [['Spesa', '🛒'], ['Ristoranti', '🍕'], ['Caffè e bar', '☕']] },
  { id: 'home', name: 'Casa', icon: '🏠', color: '#6366f1', subs: [['Affitto / Mutuo', '🔑'], ['Bollette', '💡'], ['Manutenzione', '🔧']] },
  { id: 'transport', name: 'Trasporti', icon: '🚗', color: '#0ea5e9', subs: [['Carburante', '⛽'], ['Mezzi pubblici', '🚌'], ['Auto', '🚗']] },
  { id: 'fun', name: 'Svago', icon: '🎉', color: '#ec4899', subs: [['Cinema ed eventi', '🎬'], ['Sport', '🏃'], ['Viaggi', '✈️']] },
  { id: 'health', name: 'Salute', icon: '💊', color: '#10b981' },
  { id: 'shopping', name: 'Shopping', icon: '🛍️', color: '#a855f7' },
  { id: 'other-exp', name: 'Altro', icon: '📦', color: '#64748b' },
]

const INCOME: Seed[] = [
  { id: 'salary', name: 'Stipendio', icon: '💼', color: '#059669' },
  { id: 'gift', name: 'Regalo', icon: '🎁', color: '#14b8a6' },
  { id: 'other-inc', name: 'Altre entrate', icon: '💰', color: '#84cc16' },
]

export function defaultCategories(): Category[] {
  const seedTime = SEED_TIME
  const out: Category[] = []
  let order = 0
  const push = (type: Category['type'], seeds: Seed[]) => {
    for (const s of seeds) {
      const id = `cat-${s.id}`
      out.push({ id, name: t(s.name), type, parentId: null, icon: s.icon, color: s.color, hidden: false, order: order++, updatedAt: seedTime })
      s.subs?.forEach(([name, icon], i) =>
        out.push({ id: `${id}-${i}`, name: t(name), type, parentId: id, icon, color: s.color, hidden: false, order: order++, updatedAt: seedTime }),
      )
    }
  }
  push('expense', EXPENSE)
  push('income', INCOME)
  return out
}

export function defaultAccounts(): Account[] {
  const seedTime = SEED_TIME
  return [
    { id: 'acc-cash', name: t('Contanti'), group: 'cash', members: [], initialBalance: 0, excludeFromTotal: false, hidden: false, order: 0, createdAt: seedTime, updatedAt: seedTime },
    { id: 'acc-shared', name: t('Conto Comune'), group: 'bank', members: [], initialBalance: 0, excludeFromTotal: false, hidden: false, order: 1, createdAt: seedTime, updatedAt: seedTime },
  ]
}

/** DB locale vuoto (prima del login): nessun membro, dati di esempio mai modificati. */
export function createDefaultDb(): Db {
  const now = nowIso()
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { dbId: uid(), createdAt: now, updatedAt: now, updatedBy: '', revision: 0 },
    family: { name: t('Famiglia'), updatedAt: SEED_TIME },
    members: [],
    accounts: defaultAccounts(),
    categories: defaultCategories(),
    transactions: [],
    favorites: [],
    loyaltyCards: [],
    deleted: {},
  }
}

/** Nuovo database per una famiglia appena creata: il creatore è il primo membro. */
export function createFamilyDb(familyName: string, me: { name: string; email: string }): Db {
  const now = nowIso()
  const id = uid()
  const accounts = defaultAccounts().map((a) => (a.id === 'acc-cash' ? { ...a, members: [id], updatedAt: now } : a))
  return {
    ...createDefaultDb(),
    family: { name: familyName.trim() || t('Famiglia'), updatedAt: now },
    members: [{ id, name: me.name.trim() || me.email.split('@')[0], email: me.email, color: MEMBER_COLORS[0], active: true, joinedAt: now, updatedAt: now }],
    accounts,
  }
}

/** Dati ancora quelli di esempio, mai modificati dall'utente (nessuna transazione, nessun membro, nessuna modifica). */
export function isPristine(db: Db): boolean {
  return (
    db.transactions.length === 0 &&
    db.members.length === 0 &&
    Object.keys(db.deleted).length === 0 &&
    db.family.updatedAt === SEED_TIME &&
    [...db.accounts, ...db.categories].every((x) => x.updatedAt === SEED_TIME)
  )
}
