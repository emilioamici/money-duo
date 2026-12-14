// E2E: con la lingua inglese l'interfaccia è in inglese (schede, transazioni, impostazioni).
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/english.cjs
const { ok, offlineContext, openPage, run } = require('./_app.cjs')

run(async (b) => {
  const ctx = await offlineContext(b, { lang: 'en' })
  const { p, errs } = await openPage(ctx)
  const nav = p.getByRole('navigation')
  await nav.waitFor({ timeout: 10000 })
  const labels = await nav.getByRole('button').evaluateAll((bs) => bs.map((x) => x.getAttribute('aria-label')))
  ok(labels.join('|') === 'Transactions|Statistics|Accounts|Groups|Settings', 'le schede sono in inglese: ' + labels.join(' · '))
  ok(await p.getByText('No transactions').count() >= 1, 'elenco vuoto in inglese («No transactions»)')
  await nav.getByRole('button', { name: 'Settings', exact: true }).click()
  await p.getByRole('heading', { level: 1, name: 'Settings' }).waitFor({ timeout: 5000 }).catch(() => {})
  ok(await p.getByRole('heading', { level: 1, name: 'Settings' }).count() === 1, 'pagina Settings in inglese')
  ok(await p.getByText('Impostazioni', { exact: true }).count() === 0, 'nessun titolo rimasto in italiano')
  ok(errs.length === 0, 'nessun errore JavaScript ' + errs.join(' | '))
})
