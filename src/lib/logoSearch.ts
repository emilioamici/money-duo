/**
 * Ricerca del logo di una carta su Wikidata e Wikimedia Commons (servizi pubblici e gratuiti della Wikimedia Foundation).
 * Viene inviato solo il nome della carta digitato; niente altro. I loghi arrivano ridotti e salvati nella carta (immagine piccola).
 */
export interface LogoCandidate {
  id: string
  label: string
  description: string
  /** immagine piccola (JPEG su bianco) pronta da salvare nella carta */
  dataUrl: string
}

const WIKIDATA = 'https://www.wikidata.org/w/api.php'
const COMMONS = 'https://commons.wikimedia.org/w/api.php'

/** Lato lungo massimo del logo salvato e peso massimo (in caratteri) dell'immagine: la carta resta leggera nel file della famiglia. */
export const LOGO_MAX_SIDE = 160
export const LOGO_MAX_CHARS = 30_000

type Json = Record<string, unknown>
const isObj = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v)

export interface WikidataHit { id: string; label: string; description: string }

/** Risultati di wbsearchentities → candidati (id, nome, descrizione). */
export function parseSearch(json: unknown): WikidataHit[] {
  const list = isObj(json) && Array.isArray(json.search) ? json.search : []
  return list.filter(isObj).filter((x) => typeof x.id === 'string' && /^Q\d+$/.test(x.id as string))
    .map((x) => ({ id: x.id as string, label: typeof x.label === 'string' ? x.label : '', description: typeof x.description === 'string' ? x.description : '' }))
}

/** Dal risultato di wbgetclaims (proprietà P154) di un elemento, il nome del file del suo logo, se c'è; il valore «preferito» vince. */
export function parseLogoFile(json: unknown): string | null {
  const claims = isObj(json) && isObj(json.claims) && Array.isArray(json.claims.P154) ? json.claims.P154 : []
  const usable = claims.filter(isObj).filter((c) => c.rank !== 'deprecated')
  const best = usable.find((c) => c.rank === 'preferred') ?? usable[0]
  const value = best && isObj(best.mainsnak) && isObj(best.mainsnak.datavalue) ? best.mainsnak.datavalue.value : undefined
  return typeof value === 'string' && value ? value : null
}

/** Dal risultato di imageinfo di Commons, l'indirizzo dell'anteprima di ogni file (per titolo normalizzato «File:nome»). */
export function parseThumbs(json: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  const pages = isObj(json) && isObj(json.query) && isObj(json.query.pages) ? Object.values(json.query.pages) : []
  for (const p of pages) {
    if (!isObj(p) || typeof p.title !== 'string' || !Array.isArray(p.imageinfo) || !isObj(p.imageinfo[0])) continue
    const url = p.imageinfo[0].thumburl ?? p.imageinfo[0].url
    if (typeof url === 'string' && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url)) out[p.title] = url
  }
  return out
}

const withTimeout = async <T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> => {
  const c = new AbortController()
  const id = setTimeout(() => c.abort(), ms)
  try { return await run(c.signal) } finally { clearTimeout(id) }
}
const getJson = async (url: string, signal: AbortSignal): Promise<unknown> => {
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  return r.json()
}
const qs = (o: Record<string, string>) => new URLSearchParams({ format: 'json', origin: '*', ...o }).toString()

/** Riduce l'immagine (su fondo bianco, JPEG) fino a stare nei limiti di lato e di peso. Null se non si riesce. */
export async function shrinkToLogo(blob: Blob): Promise<string | null> {
  const bmp = await createImageBitmap(blob)
  try {
    let side = LOGO_MAX_SIDE
    for (let attempt = 0; attempt < 3; attempt++) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height))
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k))
      const ctx = c.getContext('2d')
      if (!ctx) return null
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(bmp, 0, 0, c.width, c.height)
      for (const q of [0.88, 0.7]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= LOGO_MAX_CHARS) return d }
      side = Math.round(side * 0.7)
    }
    return null
  } finally { bmp.close() }
}

/**
 * Cerca fino a `limit` loghi per il nome dato. Lancia se la rete non risponde; restituisce [] se non ne trova.
 * Richieste: una ricerca, una piccola per il logo di ogni candidato (in parallelo), una per le anteprime, poi le immagini.
 */
export async function searchLogos(name: string, limit = 4): Promise<LogoCandidate[]> {
  const q = name.trim()
  if (q.length < 2) return []
  return withTimeout(9000, async (signal) => {
    const hits = parseSearch(await getJson(`${WIKIDATA}?${qs({ action: 'wbsearchentities', search: q, language: 'it', uselang: 'it', type: 'item', limit: '8' })}`, signal))
    if (!hits.length) return []
    // una richiesta piccola per candidato (solo la proprietà del logo): chiedere tutte le proprietà di più elementi pesa centinaia di KB
    const found = await Promise.all(hits.slice(0, 6).map(async (h) => {
      try { return [h.id, parseLogoFile(await getJson(`${WIKIDATA}?${qs({ action: 'wbgetclaims', entity: h.id, property: 'P154' })}`, signal))] as const } catch { return [h.id, null] as const }
    }))
    const files: Record<string, string> = {}
    for (const [id, f] of found) if (f) files[id] = f
    const withLogo = hits.filter((h) => files[h.id]).slice(0, limit)
    if (!withLogo.length) return []
    const titles = withLogo.map((h) => 'File:' + files[h.id])
    const info = await getJson(`${COMMONS}?${qs({ action: 'query', titles: titles.join('|'), prop: 'imageinfo', iiprop: 'url', iiurlwidth: '256' })}`, signal)
    const thumbs = parseThumbs(info)
    // Commons normalizza i titoli (spazi al posto dei trattini bassi): si confronta senza distinguere
    const norm = (s: string) => s.replace(/_/g, ' ')
    const byTitle = new Map(Object.entries(thumbs).map(([k, v]) => [norm(k), v]))
    const out: LogoCandidate[] = []
    for (const h of withLogo) {
      const url = byTitle.get(norm('File:' + files[h.id]))
      if (!url) continue
      try {
        const r = await fetch(url, { signal })
        if (!r.ok) continue
        const dataUrl = await shrinkToLogo(await r.blob())
        if (dataUrl) out.push({ id: h.id, label: h.label, description: h.description, dataUrl })
      } catch { /* un'immagine che non si legge (o un formato non supportato) si salta */ }
    }
    return out
  })
}
