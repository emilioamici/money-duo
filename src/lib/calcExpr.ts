import { lang } from '../i18n'
import { parseAmount } from './format'

/**
 * Calcolatrice del campo importo: «12,50+3×2» -> centesimi.
 * Le quattro operazioni con le precedenze di sempre (× e ÷ prima di + e −); ogni numero si legge con parseAmount.
 */

export type CalcOp = '+' | '-' | '*' | '/'
export type CalcKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'sep' | CalcOp | 'back' | 'clear'

/** simboli mostrati nel campo */
export const OP_SYMBOL: Record<CalcOp, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' }

const OP_CHARS: Record<string, CalcOp> = { '+': '+', '-': '-', '−': '-', '–': '-', '*': '*', '×': '*', x: '*', X: '*', '/': '/', '÷': '/', ':': '/' }
const isOpChar = (c: string) => c in OP_CHARS

/** il testo contiene un'operazione (un meno iniziale da solo non conta) */
export function hasOperation(input: string): boolean {
  const s = input.replace(/\s/g, '').replace(/€/g, '')
  return [...s].some((c, i) => isOpChar(c) && i > 0)
}

type Tok = { n: number } | { op: CalcOp }

function tokenize(input: string): Tok[] | null {
  const s = input.replace(/\s/g, '').replace(/€/g, '')
  const out: Tok[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (isOpChar(c)) { out.push({ op: OP_CHARS[c] }); i++; continue }
    let j = i
    while (j < s.length && /[\d.,]/.test(s[j])) j++
    if (j === i) return null
    const cents = parseAmount(s.slice(i, j))
    if (cents === null) return null
    out.push({ n: cents / 100 })
    i = j
  }
  return out
}

/**
 * Valore in centesimi di un importo o di un'espressione; null se non valida o se divide per zero.
 * Un'operazione lasciata a metà in fondo («12+») si ignora, così l'anteprima resta leggibile mentre si scrive.
 */
export function evalAmount(input: string): number | null {
  if (!hasOperation(input)) return parseAmount(input.replace(/[−–]/g, '-'))
  const toks = tokenize(input)
  if (!toks || toks.length === 0) return null
  while (toks.length && 'op' in toks[toks.length - 1]) toks.pop()
  let i = 0
  // numero con segni davanti: «-3», «5×-2»
  const unary = (): number | null => {
    let sign = 1
    while (i < toks.length) {
      const tk = toks[i]
      if ('op' in tk && (tk.op === '-' || tk.op === '+')) { if (tk.op === '-') sign = -sign; i++ } else break
    }
    const tk = toks[i]
    if (!tk || !('n' in tk)) return null
    i++
    return sign * tk.n
  }
  const term = (): number | null => {
    let v = unary()
    while (v !== null && i < toks.length) {
      const tk = toks[i]
      if (!('op' in tk) || (tk.op !== '*' && tk.op !== '/')) break
      i++
      const r = unary()
      if (r === null) return null
      if (tk.op === '/' && r === 0) return null
      v = tk.op === '*' ? v * r : v / r
    }
    return v
  }
  let v = term()
  while (v !== null && i < toks.length) {
    const tk = toks[i]
    if (!('op' in tk)) return null
    i++
    const r = term()
    if (r === null) return null
    v = tk.op === '+' ? v + r : v - r
  }
  if (v === null || i < toks.length) return null
  const cents = Math.round(v * 100)
  return Number.isFinite(cents) ? cents : null
}

/** il numero che si sta scrivendo in fondo all'espressione */
const lastNumber = (s: string) => s.match(/[\d.,]*$/)![0]

/** applica un tasto della calcolatrice al testo del campo */
export function pressKey(value: string, key: CalcKey): string {
  const sep = lang() === 'en' ? '.' : ','
  const last = value.slice(-1)
  if (key === 'clear') return ''
  if (key === 'back') return value.slice(0, -1)
  if (key === 'sep') {
    if (/[.,]/.test(lastNumber(value))) return value
    return value + (lastNumber(value) === '' ? '0' + sep : sep)
  }
  if (key === '+' || key === '-' || key === '*' || key === '/') {
    const sym = OP_SYMBOL[key]
    if (value === '') return key === '-' ? sym : value
    if (isOpChar(last)) {
      // «5×» + «−» = «5×−» (numero negativo); altrimenti l'ultima operazione si sostituisce
      if (key === '-' && (last === '×' || last === '÷'))return value + sym
      const trimmed = value.replace(/[+\-−–*×xX/÷:]+$/, '')
      return trimmed === '' ? (key === '-' ? sym : '') : trimmed + sym
    }
    if (/[.,]$/.test(value)) return value.slice(0, -1) + sym
    return value + sym
  }
  // cifra: al massimo due decimali, niente zeri inutili davanti
  const num = lastNumber(value)
  const dec = num.match(/[.,](\d*)$/)
  if (dec && dec[1].length >= 2) return value
  if (num === '0') return value.slice(0, -1) + key
  return value + key
}
