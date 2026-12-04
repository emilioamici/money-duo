/** Icona di un gruppo: una foto ritagliata al centro in un quadrato piccolo (JPEG), salvata nel file del gruppo come data URL. */
export const GROUP_ICON_SIDE = 160
export const GROUP_ICON_MAX_CHARS = 24_000

/** Ritaglia la foto al centro in un quadrato e la riduce. Null se non si riesce a leggerla o a farla stare nel peso massimo. */
export async function shrinkToGroupIcon(blob: Blob): Promise<string | null> {
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(blob) } catch { return null }
  try {
    const crop = Math.min(bmp.width, bmp.height)
    const sx = (bmp.width - crop) / 2, sy = (bmp.height - crop) / 2
    let side = GROUP_ICON_SIDE
    for (let attempt = 0; attempt < 3; attempt++) {
      const c = document.createElement('canvas')
      c.width = c.height = Math.max(1, Math.min(side, crop))
      const ctx = c.getContext('2d')
      if (!ctx) return null
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(bmp, sx, sy, crop, crop, 0, 0, c.width, c.height)
      for (const q of [0.85, 0.7]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= GROUP_ICON_MAX_CHARS) return d }
      side = Math.round(side * 0.7)
    }
    return null
  } finally { bmp.close() }
}

/** Accetta solo un'immagine JPEG/PNG/WebP in data URL e di peso ragionevole: il file del gruppo lo può scrivere chiunque abbia accesso. */
export const isGroupIcon = (v: unknown): v is string => typeof v === 'string' && v.length <= GROUP_ICON_MAX_CHARS * 1.5 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)

/** Scontrino: una foto più grande dell'icona (si deve leggere), ma sempre piccola perché sta dentro il file del gruppo. */
export const RECEIPT_MAX_SIDE = 900
export const RECEIPT_MAX_CHARS = 90_000

export const isDataImage = (v: unknown, maxChars: number): v is string => typeof v === 'string' && v.length <= maxChars && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)

/** Riduce la foto dello scontrino (lato lungo 900 px, JPEG). Null se non si riesce a farla stare nel peso massimo. */
export async function shrinkToReceipt(blob: Blob): Promise<string | null> {
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(blob) } catch { return null }
  try {
    let side = RECEIPT_MAX_SIDE
    for (let attempt = 0; attempt < 4; attempt++) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height))
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k))
      const ctx = c.getContext('2d')
      if (!ctx) return null
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(bmp, 0, 0, c.width, c.height)
      for (const q of [0.7, 0.55]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= RECEIPT_MAX_CHARS) return d }
      side = Math.round(side * 0.75)
    }
    return null
  } finally { bmp.close() }
}
