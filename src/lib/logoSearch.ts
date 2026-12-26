/**
 * Ricerca del logo (di una carta o di un conto) su due fonti pubbliche e gratuite: l'App Store di Apple (l'icona dell'app, quasi sempre aggiornata)
 * e Wikidata / Wikimedia Commons (il logo ufficiale). Si cerca il nome completo e anche le singole parole che lo compongono.
 * Viene inviato solo il testo digitato; niente altro. I loghi arrivano ridotti e salvati nella carta o nel conto (immagine piccola).
 */
export interface LogoCandidate {
  id: string
  label: string
  description: string
  /** da dove viene: l'icona dell'app o il logo ufficiale */
  source?: 'app' | 'wikidata'
  /** immagine piccola (JPEG su bianco) pronta da salvare nella carta */
  dataUrl: string
}

const WIKIDATA = 'https://www.wikidata.org/w/api.php'
const COMMONS = 'https://commons.wikimedia.org/w/api.php'
const ITUNES = 'https://itunes.apple.com/search'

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

const STOP_WORDS = new Set(['conto', 'conti', 'carta', 'carte', 'card', 'account', 'banca', 'bank', 'corrente', 'credito', 'debito', 'risparmio', 'risparmi', 'deposito', 'prepagata', 'personale', 'comune', 'famiglia', 'family', 'the', 'del', 'della', 'dei', 'delle', 'per', 'con'])

/** Il testo da cercare: il nome completo, poi (fino a 3) le sue parole utili, senza articoli e parole generiche come «conto» o «banca». */
export function searchTerms(name: string): string[] {
  const full = name.trim().replace(/\s+/g, ' ')
  if (full.length < 2) return []
  const words: string[] = []
  for (const w of full.split(/[\s,;:/+&()'’\-]+/)) {
    const k = w.toLowerCase()
    if (k.length >= 3 && !STOP_WORDS.has(k) && k !== full.toLowerCase() && !words.includes(k)) words.push(k)
  }
  return [full, ...words.slice(0, 3)]
}

export interface AppHit { id: string; label: string; description: string; icon: string }

/** Risposta della ricerca dell'App Store (iTunes Search API) → app con la loro icona; si accettano solo immagini dei server di Apple. */
export function parseAppStore(json: unknown): AppHit[] {
  const list = isObj(json) && Array.isArray(json.results) ? json.results : []
  const out: AppHit[] = []
  for (const x of list) {
    if (!isObj(x) || typeof x.trackName !== 'string') continue
    const icon = [x.artworkUrl512, x.artworkUrl100, x.artworkUrl60].find((u): u is string => typeof u === 'string' && /^https:\/\/[a-z0-9.-]+\.mzstatic\.com\//.test(u))
    if (!icon) continue
    out.push({ id: String(x.trackId ?? x.trackName), label: x.trackName, description: typeof x.sellerName === 'string' ? x.sellerName : typeof x.artistName === 'string' ? x.artistName : '', icon })
  }
  return out
}

async function fetchLogo(url: string, signal: AbortSignal): Promise<string | null> {
  try {
    const r = await fetch(url, { signal })
    return r.ok ? await shrinkToLogo(await r.blob()) : null
  } catch { return null /* un'immagine che non si legge (o un formato non supportato) si salta */ }
}

/** Icone delle app dell'App Store che corrispondono al testo (ricerca in Italia). */
async function appLogos(q: string, limit: number, signal: AbortSignal): Promise<LogoCandidate[]> {
  const hits = parseAppStore(await getJson(`${ITUNES}?${new URLSearchParams({ term: q, entity: 'software', country: 'it', limit: String(limit) })}`, signal)).slice(0, limit)
  const imgs = await Promise.all(hits.map((h) => fetchLogo(h.icon, signal)))
  return hits.flatMap((h, i) => imgs[i] ? [{ id: 'app:' + h.id, label: h.label, description: h.description, source: 'app' as const, dataUrl: imgs[i] as string }] : [])
}

/**
 * Loghi ufficiali di Wikidata e Commons per il testo dato.
 * Richieste: una ricerca, una piccola per il logo di ogni candidato (in parallelo), una per le anteprime, poi le immagini.
 */
async function wikidataLogos(q: string, limit: number, signal: AbortSignal): Promise<LogoCandidate[]> {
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
    const dataUrl = url ? await fetchLogo(url, signal) : null
    if (dataUrl) out.push({ id: h.id, label: h.label, description: h.description, source: 'wikidata', dataUrl })
  }
  return out
}

/**
 * Cerca fino a `limit` loghi per il nome dato: per il nome completo e poi per ogni parola utile, prima l'icona dell'app e poi il logo ufficiale.
 * Lancia se nessuna fonte risponde; restituisce [] se non trova niente.
 */
export async function searchLogos(name: string, limit = 8): Promise<LogoCandidate[]> {
  const terms = searchTerms(name)
  if (!terms.length) return []
  return withTimeout(12000, async (signal) => {
    const jobs = terms.flatMap((q, i) => [appLogos(q, i === 0 ? 4 : 2, signal), wikidataLogos(q, i === 0 ? 4 : 2, signal)])
    const settled = await Promise.allSettled(jobs)
    if (settled.every((r) => r.status === 'rejected')) throw new Error('nessuna fonte risponde')
    const seen = new Set<string>(), out: LogoCandidate[] = []
    for (const r of settled) {
      if (r.status !== 'fulfilled') continue
      for (const c of r.value) if (!seen.has(c.id) && !seen.has(c.dataUrl)) { seen.add(c.id); seen.add(c.dataUrl); out.push(c) }
    }
    return out.slice(0, limit)
  })
}
