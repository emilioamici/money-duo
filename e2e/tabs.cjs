// E2E: con una famiglia collegata (offline) tutte le schede si aprono, sul telefono e sul computer, senza errori.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/tabs.cjs
const { ok, offlineContext, openPage, run } = require('./_app.cjs')

const TABS = ['Transazioni', 'Statistiche', 'Conti', 'Gruppi', 'Impostazioni']

run(async (b) => {
  // telefono: barra in basso con 4 schede; Impostazioni è il primo pulsante in alto a destra
  const ctx = await offlineContext(b)
  const { p, errs } = await openPage(ctx)
  const nav = p.getByRole('navigation')
  await nav.waitFor({ timeout: 10000 })
  ok(await nav.getByRole('button').count() === 4, 'telefono: la barra in basso ha 4 schede')
  ok(await p.getByRole('button', { name: /Stato sincronizzazione: Offline/ }).first().isVisible(), 'senza rete l’app si apre con i dati sul dispositivo e lo dice (bottone sync «Offline»)')
  ok(await p.locator('img[data-mascot="pair"]').first().isVisible(), 'in alto a sinistra ci sono Mochi e Zenitsu')
  for (const name of TABS.slice(1, 4)) {
    await nav.getByRole('button', { name, exact: true }).click()
    const h = p.getByRole('heading', { level: 1, name, exact: true })
    await h.waitFor({ timeout: 5000 }).catch(() => {})
    ok(await h.count() === 1, `telefono: la scheda «${name}» si apre`)
  }
  await nav.getByRole('button', { name: 'Transazioni', exact: true }).click()
  await p.getByTestId('settings-btn').click()
  await p.getByRole('heading', { level: 1, name: 'Impostazioni', exact: true }).waitFor({ timeout: 5000 }).catch(() => {})
  ok(await p.getByRole('heading', { level: 1, name: 'Impostazioni', exact: true }).count() === 1, 'telefono: il pulsante in alto a destra apre Impostazioni')
  await p.getByTestId('settings-back').click()
  await p.getByText('Nessuna transazione').waitFor({ timeout: 5000 }).catch(() => {})
  ok(await p.getByText('Nessuna transazione').count() === 1, 'telefono: si torna alle transazioni (ancora nessuna)')
  ok(errs.length === 0, 'telefono: nessun errore JavaScript ' + errs.join(' | '))
  await ctx.close()

  // computer: barra laterale con le stesse schede e i tasti per aggiungere
  const dctx = await offlineContext(b, { width: 1280, height: 800 })
  const d = await openPage(dctx)
  const side = d.p.locator('aside:visible')
  await side.waitFor({ timeout: 10000 })
  ok((await side.locator('[data-tour^="tab-"]').allInnerTexts()).map((x) => x.trim()).slice(0, 5).join('|') === TABS.join('|'), 'computer: la barra laterale ha ' + TABS.join(' · '))
  ok(await side.getByRole('button', { name: 'Nuova transazione' }).isVisible(), 'computer: c’è il tasto «Nuova transazione»')
  ok(!(await d.p.getByRole('navigation').isVisible()), 'computer: la barra in basso del telefono è nascosta')
  ok(d.errs.length === 0, 'computer: nessun errore JavaScript ' + d.errs.join(' | '))
})
