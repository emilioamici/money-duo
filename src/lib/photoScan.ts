import type { LoyaltyFormat } from '../types'
import { normalizeScan } from './loyalty'

export interface ScanResult { code: string; format: LoyaltyFormat }

/** Formati che l'app sa leggere e poi disegnare, dall'enumerazione di ZXing al nostro nome. */
export function zxingFormatMap(BarcodeFormat: Record<string, number | string>): Record<number, LoyaltyFormat> {
  return {
    [BarcodeFormat.EAN_13 as number]: 'ean13', [BarcodeFormat.EAN_8 as number]: 'ean8', [BarcodeFormat.UPC_A as number]: 'upca', [BarcodeFormat.UPC_E as number]: 'upce',
    [BarcodeFormat.CODE_128 as number]: 'code128', [BarcodeFormat.CODE_39 as number]: 'code39', [BarcodeFormat.ITF as number]: 'itf', [BarcodeFormat.CODABAR as number]: 'codabar', [BarcodeFormat.QR_CODE as number]: 'qr',
  }
}

const loadImage = (file: Blob): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('immagine non leggibile')) }
  img.src = url
})

/** Larghezze (lato lungo) con cui si prova a leggere la foto: una foto da 12 megapixel va ridotta, ma a volte un'altra misura legge meglio. */
export const SCAN_SIZES = [1600, 1000, 2400, 700]

/**
 * Cerca un codice a barre o un QR in una foto (anche scattata male: i codici a barre si leggono anche di lato o capovolti).
 * Restituisce null se non ne trova nessuno. Il lettore (ZXing) si carica solo qui.
 */
export async function readCodeFromPhoto(file: Blob): Promise<ScanResult | null> {
  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }, img] = await Promise.all([import('@zxing/browser'), import('@zxing/library'), loadImage(file)])
  const MAP = zxingFormatMap(BarcodeFormat as unknown as Record<string, number>)
  const hints = new Map<number, unknown>([[DecodeHintType.POSSIBLE_FORMATS, Object.keys(MAP).map(Number)], [DecodeHintType.TRY_HARDER, true]])
  const reader = new BrowserMultiFormatReader(hints as Map<never, never>)
  const long = Math.max(img.naturalWidth, img.naturalHeight)
  const tried = new Set<number>()
  for (const target of SCAN_SIZES) {
    const size = Math.min(target, long)
    if (tried.has(size)) continue
    tried.add(size)
    const k = size / long
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k)); canvas.height = Math.max(1, Math.round(img.naturalHeight * k))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) continue
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)   // un PNG trasparente si legge su bianco
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    try {
      const r = reader.decodeFromCanvas(canvas)
      return normalizeScan(r.getText(), MAP[r.getBarcodeFormat()] ?? 'code128')
    } catch { /* niente a questa misura: si prova con la prossima */ }
  }
  return null
}
