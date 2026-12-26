// E2E: in famiglia si entra solo con l'invito via email (niente codice famiglia) e gli avatar delle persone mostrano l'iniziale.
// Drive è simulato: nessuna richiesta esce dal browser.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/family.cjs
const { ok, offlineContext, openPage, run } = require('./_app.cjs')

const SHOTS = process.env.E2E_SHOTS // cartella facoltativa per le schermate
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' }

async function context(b, linked) {
  const ctx = await offlineContext(b, { linked })
  const shares = []
  await ctx.route('https://www.googleapis.com/**', async (r) => {
    const q = r.request()
    if (q.method() === 'POST' && q.url().includes('/permissions')) shares.push({ url: new URL(q.url()), body: q.postDataJSON() })
    await r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(q.method() === 'POST' ? { id: 'perm' } : { files: [] }) })
  })
  await ctx.addInitScript((linked) => {
    sessionStorage.setItem('moneyduo:token', JSON.stringify({ value: 'tok-e2e', exp: Date.now() + 3600e3 }))
    const me = { email: 'prova@example.com', name: 'Prova' }
    localStorage.setItem('moneyduo:sync', JSON.stringify(linked ? { ...me, fileId: 'e2e-file-1234', fileName: 'Money Duo.json', ownerEmail: me.email, canShare: true } : me))
  }, linked)
  return { ctx, shares }
}

run(async (b) => {
  // capofamiglia: invita via email dalle Impostazioni
  const family = (async () => {
    const { ctx, shares } = await context(b, true)
    const { p, errs } = await openPage(ctx)
    await p.getByRole('button', { name: 'Impostazioni' }).first().click()
    await p.getByRole('button', { name: /^Famiglia/ }).first().click()
    const box = p.getByTestId('family-invite')
    await box.getByRole('button').first().click()
    ok(await p.getByText(/codice famiglia|condividi link/i).count() === 0, 'Impostazioni → Famiglia: nessun codice né link da condividere')
    await box.getByPlaceholder('Email Google della persona').fill('anna@example.com')
    await box.getByPlaceholder('Nome (opzionale)').fill('anna')
    await box.getByRole('button', { name: 'Invia invito' }).click()
    await p.getByText('Invito inviato a anna@example.com').waitFor({ timeout: 10000 })
    ok(shares.length === 1 && shares[0].body.emailAddress === 'anna@example.com', 'l’invito condivide il file con quella email')
    const message = shares[0]?.url.searchParams.get('emailMessage') ?? ''
    ok(/#join=e2e-file-1234$/.test(message) && !/codice/i.test(message), 'l’email contiene il link, senza codice né chiave')
    const row = p.getByRole('listitem').filter({ hasText: 'anna@example.com' })
    ok((await row.locator('span').first().innerText()) === 'A' && await row.locator('img').count() === 0, 'l’avatar della persona è l’iniziale del nome')
    if (SHOTS) await p.screenshot({ path: SHOTS + '/famiglia.png' })
    ok(errs.length === 0, 'nessun errore JavaScript ' + errs.join(' | '))
  })()
  // chi accede senza famiglia: nessun campo per il codice
  const gate = (async () => {
    const { ctx } = await context(b, false)
    const { p, errs } = await openPage(ctx)
    await p.getByRole('button', { name: 'Crea famiglia' }).waitFor({ timeout: 10000 })
    ok(await p.getByText(/codice famiglia|incolla/i).count() === 0 && await p.getByPlaceholder('Codice famiglia').count() === 0, 'accesso senza famiglia: non si chiede nessun codice')
    ok(await p.getByRole('button', { name: 'cerca di nuovo' }).count() === 1, 'chi aspetta un invito può cercarlo di nuovo')
    if (SHOTS) await p.screenshot({ path: SHOTS + '/accesso.png', fullPage: true })
    ok(errs.length === 0, 'nessun errore JavaScript ' + errs.join(' | '))
  })()
  await Promise.all([family, gate])
})
