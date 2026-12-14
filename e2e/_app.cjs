// Aiuti comuni agli e2e: aprono l'app senza account Google, con una famiglia «collegata» e il browser offline.
// Così si prova l'interfaccia vera (dati nella copia locale del browser) senza toccare Drive né il server.
const { chromium } = require('playwright')

const BASE = process.env.E2E_URL || 'http://localhost:4173/'
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
const VERSION = require('../package.json').version

/** Blocca ogni richiesta fuori dal sito (Google, server delle notifiche): gli e2e non vanno in rete. */
async function offlineContext(b, { width = 390, height = 844, lang, linked = true, seen = VERSION, colorScheme = 'light' } = {}) {
  const ctx = await b.newContext({ viewport: { width, height }, locale: lang === 'en' ? 'en-US' : 'it-IT', colorScheme })
  await ctx.route((url) => !url.href.startsWith(BASE), (r) => r.abort())
  await ctx.addInitScript(({ linked, seen, lang }) => {
    if (linked) Object.defineProperty(Navigator.prototype, 'onLine', { get: () => false })
    if (sessionStorage.getItem('e2e:init')) return // solo al primo caricamento: dopo un ricaricamento restano i dati dell'app
    sessionStorage.setItem('e2e:init', '1')
    if (linked) {
      localStorage.setItem('moneyduo:sync', JSON.stringify({ fileId: 'e2e-file', fileName: 'Money Duo.json', email: 'prova@example.com', name: 'Prova' }))
      localStorage.setItem('moneyduo:tourSeen', '1')
      localStorage.setItem('moneyduo:notifAsked', '1')
    }
    if (seen) localStorage.setItem('moneyduo:seenVersion', seen)
    if (lang) localStorage.setItem('moneyduo:lang', lang)
  }, { linked, seen, lang })
  return ctx
}

/** Apre una pagina e raccoglie gli errori JavaScript (ogni e2e controlla che restino zero). */
async function openPage(ctx, path = '') {
  const p = await ctx.newPage(); const errs = []
  p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(BASE + path)
  return { p, errs }
}

const run = (fn) => (async () => { const b = await chromium.launch(); try { await fn(b) } finally { await b.close() } })()
  .catch((e) => { console.error('ERRORE', e); process.exit(1) })

module.exports = { BASE, VERSION, ok, offlineContext, openPage, run }
