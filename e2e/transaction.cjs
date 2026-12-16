// E2E: si aggiunge una spesa, compare nell'elenco e nei totali del mese, e resta dopo aver ricaricato la pagina.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/transaction.cjs
const { ok, offlineContext, openPage, run } = require('./_app.cjs')

run(async (b) => {
  const ctx = await offlineContext(b)
  const { p, errs } = await openPage(ctx)
  await p.getByRole('button', { name: 'Aggiungi transazione' }).click()
  const form = p.getByRole('dialog', { name: /Nuova transazione/ })
  await form.waitFor({ timeout: 5000 })
  await form.getByPlaceholder('0,00').fill('12,50')
  await form.getByText('Seleziona', { exact: true }).click()
  const pick = p.getByRole('dialog').last()
  await pick.getByText('Cibo', { exact: true }).click()
  await pick.getByText('Spesa', { exact: true }).click()
  await form.getByText('Cibo › Spesa').waitFor({ timeout: 5000 }).catch(() => {})
  ok(await form.getByText('Cibo › Spesa').count() === 1, 'categoria scelta: Cibo › Spesa')
  await form.getByPlaceholder('Es. Spesa settimanale').fill('Supermercato di prova')
  await form.getByRole('button', { name: 'Salva', exact: true }).click()
  await form.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {})
  ok(await p.getByRole('dialog', { name: /Nuova transazione/ }).count() === 0, 'dopo «Salva» il modulo si chiude')

  const check = async (when) => {
    const main = p.locator('main')
    await main.getByText('Supermercato di prova').waitFor({ timeout: 8000 }).catch(() => {})
    ok(await main.getByText('Supermercato di prova').count() === 1, `${when}: la spesa è nell’elenco`)
    const text = (await main.innerText()).replace(/\s+/g, ' ')
    ok(/USCITE 12,50 €/i.test(text), `${when}: le uscite del mese sono 12,50 €`)
    ok(/BILANCIO DI [A-Z]+ -12,50 €/i.test(text), `${when}: il bilancio del mese è -12,50 €`)
  }
  await check('subito')
  await p.waitForTimeout(1000) // la copia locale si salva poco dopo la modifica
  await p.reload()
  await check('dopo il ricaricamento')
  ok(errs.length === 0, 'nessun errore JavaScript ' + errs.join(' | '))
})
