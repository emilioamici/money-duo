// E2E: chi apre l'app per la prima volta, senza famiglia collegata, vede la schermata di accesso con Google.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/gate.cjs
const { ok, offlineContext, openPage, run } = require('./_app.cjs')

run(async (b) => {
  const ctx = await offlineContext(b, { linked: false, seen: null })
  const { p, errs } = await openPage(ctx)
  await p.getByRole('button', { name: 'Accedi con Google' }).waitFor({ timeout: 10000 })
  ok(await p.getByText('Spese personali e conti di famiglia').count() === 1, 'prima apertura: compare la presentazione dell’app')
  ok(await p.getByRole('navigation').count() === 0, 'senza famiglia collegata le schede dell’app non si vedono')
  ok(errs.length === 0, 'nessun errore JavaScript ' + errs.join(' | '))
})
