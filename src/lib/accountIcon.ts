import type { Account } from '../types'

/** Colori tra cui scegliere l'icona di un conto (come i colori tema di FM Coach). */
export const ACCOUNT_COLORS: Record<string, string> = {
  blue: '#3b5bdb', gold: '#c9a227', green: '#3fa57a', red: '#e5485f', purple: '#8e54d9', orange: '#d97a35', teal: '#3f9fbf', slate: '#5b6b82',
}
export const ACCOUNT_COLOR_KEYS = Object.keys(ACCOUNT_COLORS)
export const DEFAULT_ACCOUNT_COLOR = 'slate'

/** Chiavi delle icone disponibili (i simboli stanno in `AccountBadge.tsx`). */
export const ACCOUNT_GLYPH_KEYS = ['wallet', 'landmark', 'card', 'piggy', 'trend', 'cash', 'coins', 'briefcase', 'cart', 'home', 'car', 'phone', 'heart', 'gift', 'plane', 'star', 'meal'] as const
export type AccountGlyph = (typeof ACCOUNT_GLYPH_KEYS)[number]

/** Icona predefinita di un conto senza icona scelta, secondo la tipologia. */
export const DEFAULT_GLYPH: Record<Account['group'], AccountGlyph> = {
  cash: 'cash', bank: 'landmark', card: 'card', voucher: 'meal', credit: 'card', savings: 'piggy', investment: 'trend', other: 'wallet',
}

export const LOGO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/
export const ACCOUNT_LOGO_MAX_CHARS = 60_000
export const isAccountLogo = (v: unknown): v is string => typeof v === 'string' && v.length <= ACCOUNT_LOGO_MAX_CHARS && LOGO_RE.test(v)
export const isAccountColor = (v: unknown): v is string => typeof v === 'string' && v in ACCOUNT_COLORS
export const isAccountGlyph = (v: unknown): v is AccountGlyph => typeof v === 'string' && (ACCOUNT_GLYPH_KEYS as readonly string[]).includes(v)

/** Il conto ha un logo o un'icona scelti da chi lo usa? Se no, nelle transazioni resta il nome. */
export const hasAccountIcon = (a: Pick<Account, 'logo' | 'icon' | 'color'>): boolean => !!(a.logo || a.icon || a.color)
