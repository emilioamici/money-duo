import type { Db } from '../types'
import { GROUP_CATEGORIES } from './categories'
import { totalsOf } from './model'

export interface GroupCatStat {
  id: string
  name: string
  color: string
  total: number
  count: number
}

export interface GroupStatsData {
  total: number
  count: number
  average: number
  categories: GroupCatStat[]
  people: Array<{
    member: string
    name: string
    color: string
    paid: number
    share: number
    net: number
  }>
}

const CAT_COLORS: Record<string, string> = {
  'gc-food': '#f97316',
  'gc-transport': '#0ea5e9',
  'gc-lodging': '#6366f1',
  'gc-fun': '#ec4899',
  'gc-shopping': '#a855f7',
  'gc-other': '#64748b',
  none: '#94a3b8',
}

/** Statistiche pure di un gruppo: totale, numero spese, media, ripartizione per categoria e per persona. */
export function computeGroupStats(db: Db, labelFor: (id: string) => string): GroupStatsData {
  const expenses = db.transactions.filter((tx) => tx.type === 'expense')
  const total = expenses.reduce((s, tx) => s + tx.amount, 0)
  const count = expenses.length
  const average = count > 0 ? Math.round(total / count) : 0

  const map = new Map<string, GroupCatStat>()
  for (const tx of expenses) {
    const raw = tx.categoryId && GROUP_CATEGORIES.some((c) => c.id === tx.categoryId) ? tx.categoryId : 'none'
    let item = map.get(raw)
    if (!item) {
      item = { id: raw, name: labelFor(raw), color: CAT_COLORS[raw] ?? '#64748b', total: 0, count: 0 }
      map.set(raw, item)
    }
    item.total += tx.amount
    item.count += 1
  }
  const categories = [...map.values()].sort((a, b) => b.total - a.total)

  const people = totalsOf(db)
    .filter((x) => db.members.find((m) => m.id === x.member)?.active || x.paid || x.share)
    .map((x) => {
      const m = db.members.find((p) => p.id === x.member)
      return {
        member: x.member,
        name: m?.name ?? '?',
        color: m?.color ?? '#94a3b8',
        paid: x.paid,
        share: x.share,
        net: x.net,
      }
    })
    .sort((a, b) => b.paid - a.paid)

  return { total, count, average, categories, people }
}
