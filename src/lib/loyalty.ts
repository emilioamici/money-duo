import type { LoyaltyCard, LoyaltyFormat } from '../types'

export const FORMAT_LABEL: Record<LoyaltyFormat, string> = {
  ean13: 'EAN-13', ean8: 'EAN-8', upca: 'UPC-A', upce: 'UPC-E', code128: 'Code 128', code39: 'Code 39', itf: 'ITF', codabar: 'Codabar', qr: 'QR',
}
export const FORMATS = Object.keys(FORMAT_LABEL) as LoyaltyFormat[]

/** Colori disponibili per il riquadro di una carta. */
export const CARD_COLORS = [
  '#E4572E', '#F26B38', '#F6A700', '#E8C100', '#9CB82E', '#2E933C', '#0E7A4F', '#14808F',
  '#1FA3C7', '#1D7AF2', '#2F4FBF', '#7B4FD3', '#A34FC4', '#D62F8B', '#C2185B', '#8C2F39',
  '#8A5A3B', '#6B7280', '#4A4A4A', '#1F1A17',
]

/** Testo bianco o scuro in base al colore dello sfondo (contrasto leggibile). */
export function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const lin = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
  const lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  return lum > 0.4 ? '#1f1a17' : '#ffffff'
}

const digits = (s: string) => /^\d+$/.test(s)

/** Cifra di controllo EAN/UPC: l'ultima cifra del codice deve valere quella calcolata sulle precedenti. */
export function checkDigitOk(code: string): boolean {
  if (!digits(code) || code.length < 2) return false
  const body = code.slice(0, -1)
  let sum = 0
  for (let i = 0; i < body.length; i++) sum += Number(body[body.length - 1 - i]) * (i % 2 === 0 ? 3 : 1)
  return (10 - (sum % 10)) % 10 === Number(code[code.length - 1])
}

/**
 * Un UPC-A (12 cifre) è lo stesso codice a barre di un EAN-13 che comincia con 0: i lettori e molte carte usano la forma a 13 cifre
 * (0 + le 12 cifre). Dopo una lettura si tiene quella, così il numero coincide con quello stampato sulla carta; le barre sono identiche.
 */
export function normalizeScan(code: string, format: LoyaltyFormat): { code: string; format: LoyaltyFormat } {
  if (format === 'upca' && /^\d{12}$/.test(code)) return { code: '0' + code, format: 'ean13' }
  return { code, format }
}

/** Il formato che più probabilmente corrisponde a un codice scritto a mano. */
export function guessFormat(code: string): LoyaltyFormat {
  const c = code.trim()
  if (digits(c) && c.length === 13 && checkDigitOk(c)) return 'ean13'
  if (digits(c) && c.length === 12 && checkDigitOk(c)) return 'upca'
  if (digits(c) && c.length === 8 && checkDigitOk(c)) return 'ean8'
  if (/^https?:\/\//i.test(c) || c.length > 48 || /[^\x20-\x7e]/.test(c)) return 'qr'
  return 'code128'
}

/** Controllo veloce che il codice sia scrivibile nel formato scelto (il disegno vero lo fa la libreria dei codici a barre). */
export function codeProblem(format: LoyaltyFormat, raw: string): string | null {
  const code = raw.trim()
  if (!code) return 'vuoto'
  switch (format) {
    case 'ean13': return digits(code) && code.length === 13 && checkDigitOk(code) ? null : 'ean13'
    case 'upca': return digits(code) && code.length === 12 && checkDigitOk(code) ? null : 'upca'
    case 'ean8': return digits(code) && code.length === 8 && checkDigitOk(code) ? null : 'ean8'
    case 'upce': return digits(code) && (code.length === 6 || code.length === 7 || code.length === 8) ? null : 'upce'
    case 'itf': return digits(code) && code.length % 2 === 0 ? null : 'itf'
    case 'code39': return /^[0-9A-Z \-.$/+%]+$/.test(code) ? null : 'code39'
    case 'codabar': return /^[A-D]?[0-9\-$:/.+]+[A-D]?$/i.test(code) ? null : 'codabar'
    case 'code128': return /^[\x20-\x7e]+$/.test(code) ? null : 'code128'
    case 'qr': return code.length <= 1000 ? null : 'qr'
  }
}

/** Cerca una carta già salvata con lo stesso codice (stesso contenuto e formato). */
export const findCardByCode = (cards: LoyaltyCard[], code: string, format: LoyaltyFormat): LoyaltyCard | undefined =>
  cards.find((c) => c.code === code.trim() && c.format === format)

export const sortedCards = (cards: LoyaltyCard[]): LoyaltyCard[] => [...cards].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
