import { useRef, useState } from 'react'
import { Banknote, Briefcase, Car, CreditCard, Gift, Heart, Home, Landmark, Loader2, PiggyBank, Plane, Search, ShoppingCart, Smartphone, Star, TrendingUp, Upload, Wallet, Coins, Check, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import type { Account } from '../types'
import { t } from '../i18n'
import { ACCOUNT_COLORS, ACCOUNT_COLOR_KEYS, ACCOUNT_GLYPH_KEYS, DEFAULT_ACCOUNT_COLOR, DEFAULT_GLYPH, type AccountGlyph } from '../lib/accountIcon'
import { searchLogos, shrinkToLogo, type LogoCandidate } from '../lib/logoSearch'

const GLYPHS: Record<AccountGlyph, LucideIcon> = {
  wallet: Wallet, landmark: Landmark, card: CreditCard, piggy: PiggyBank, trend: TrendingUp, cash: Banknote, coins: Coins, briefcase: Briefcase,
  cart: ShoppingCart, home: Home, car: Car, phone: Smartphone, heart: Heart, gift: Gift, plane: Plane, star: Star, meal: UtensilsCrossed,
}

type Look = Pick<Account, 'logo' | 'icon' | 'color'> & { group?: Account['group'] }

/** Il badge tondo di un conto: il suo logo, oppure l'icona scelta sul colore scelto. */
export function AccountBadge({ account, size = 22 }: { account: Look & { name?: string }; size?: number }) {
  const label = account.name
  if (account.logo) {
    return <img src={account.logo} alt={label ?? ''} title={label} data-testid="account-badge" className="shrink-0 rounded-full border border-line bg-white object-contain" style={{ width: size, height: size, padding: Math.round(size / 10) }} />
  }
  const Glyph = GLYPHS[(account.icon as AccountGlyph) in GLYPHS ? (account.icon as AccountGlyph) : DEFAULT_GLYPH[account.group ?? 'other']]
  const bg = ACCOUNT_COLORS[account.color ?? DEFAULT_ACCOUNT_COLOR] ?? ACCOUNT_COLORS[DEFAULT_ACCOUNT_COLOR]
  return (
    <span role="img" aria-label={label} title={label} data-testid="account-badge" className="inline-flex shrink-0 items-center justify-center rounded-full text-white" style={{ width: size, height: size, background: bg }}>
      <Glyph size={Math.round(size * 0.58)} strokeWidth={2.2} />
    </span>
  )
}

/** Scelta dell'aspetto del conto: logo (cercato online o caricato) oppure colore + icona. */
export function AccountIconPicker({ name, group, logo, color, icon, onChange }: {
  name: string; group: Account['group']; logo?: string; color?: string; icon?: string
  onChange: (v: { logo?: string; color?: string; icon?: string }) => void
}) {
  const [searching, setSearching] = useState(false)
  const [cands, setCands] = useState<LogoCandidate[]>([])
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)

  const find = async () => {
    setMsg(''); setCands([]); setSearching(true)
    try {
      const list = await searchLogos(name)
      if (list.length) setCands(list); else setMsg(t('Non trovo il logo di «{name}»: carica un logo oppure scegli colore e icona.', { name: name.trim() }))
    } catch { setMsg(t('Non riesco a contattare il servizio dei loghi (rete assente o servizio occupato): riprova più tardi, oppure carica un logo o scegli colore e icona.')) }
    setSearching(false)
  }
  const upload = async (f?: File) => {
    if (!f) return
    setMsg(''); setCands([])
    let data: string | null = null
    try { data = await shrinkToLogo(f) } catch { data = null }
    if (data) onChange({ logo: data }); else setMsg(t('Non riesco a leggere questa immagine.'))
  }
  const c = color ?? DEFAULT_ACCOUNT_COLOR
  const g = (icon as AccountGlyph) in GLYPHS ? (icon as AccountGlyph) : DEFAULT_GLYPH[group]

  return (
    <div className="mb-4" data-testid="account-icon-picker">
      <div className="mb-2 text-sm font-semibold">{t('Logo o icona')}</div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <AccountBadge account={{ logo, color: c, icon: g, group }} size={40} />
        <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" data-testid="find-account-logo" disabled={searching || name.trim().length < 2} onClick={() => void find()}>
          {searching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}{t('Cerca il logo online')}
        </button>
        <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" data-testid="upload-account-logo" onClick={() => file.current?.click()}><Upload size={14} />{t('Carica logo')}</button>
        <input ref={file} type="file" accept="image/*" hidden data-testid="account-logo-file" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }} />
        {logo && <button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" data-testid="remove-account-logo" onClick={() => onChange({ color, icon })}>{t('Togli logo')}</button>}
      </div>
      {msg && <p className="mb-2 text-xs text-muted" data-testid="account-logo-msg">{msg}</p>}
      {cands.length > 0 && (
        <div className="mb-3" data-testid="account-logo-candidates">
          <p className="mb-1.5 text-xs text-muted">{t('Tocca il logo giusto.')}</p>
          <div className="flex flex-wrap gap-2">
            {cands.map((x) => (
              <button key={x.id} type="button" title={x.label} data-testid="account-logo-candidate" className="w-16 rounded-2xl border border-line p-1 text-center" onClick={() => { onChange({ logo: x.dataUrl }); setCands([]) }}>
                <img src={x.dataUrl} alt="" className="mx-auto h-12 w-12 rounded-xl bg-white object-contain" />
                <span className="mt-0.5 block truncate text-[10px] text-muted">{x.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {!logo && (
        <>
          <div className="mb-1 text-xs font-semibold text-muted">{t('Colore')}</div>
          <div className="mb-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t('Colore')}>
            {ACCOUNT_COLOR_KEYS.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={c === k && !!color} aria-label={k} data-testid="account-color" onClick={() => onChange({ color: k, icon: g })}
                className="flex h-9 w-9 items-center justify-center rounded-full text-white" style={{ background: ACCOUNT_COLORS[k], boxShadow: color === k ? '0 0 0 2px var(--bg, #fff), 0 0 0 4px currentColor' : undefined }}>
                {color === k && <Check size={18} strokeWidth={3} />}
              </button>
            ))}
          </div>
          <div className="mb-1 text-xs font-semibold text-muted">{t('Icona')}</div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('Icona')}>
            {ACCOUNT_GLYPH_KEYS.map((k) => {
              const Glyph = GLYPHS[k]
              const on = !!icon && icon === k
              return (
                <button key={k} type="button" role="radio" aria-checked={on} aria-label={k} data-testid="account-glyph" onClick={() => onChange({ color: c, icon: k })}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border ${on ? 'border-transparent text-white' : 'border-line text-muted'}`} style={on ? { background: ACCOUNT_COLORS[c] } : undefined}>
                  <Glyph size={20} />
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
