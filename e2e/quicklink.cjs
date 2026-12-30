// Link di un gruppo rapido aperto senza account: il gruppo si vede subito, senza chiedere l'accesso.
// La build deve avere VITE_GOOGLE_API_KEY (va bene un valore finto: le risposte di Google sono simulate).
const { ok, offlineContext, openPage, run } = require('./_app.cjs')

const ID = '1aBcDeFgHiJkLmNoPqRsTuVwXyZ'
const at = '2026-12-30T10:00:00.000Z'
const member = (id, name) => ({ id, name, email: '', color: '#888888', active: true, updatedAt: at })
const DB = {
  schemaVersion: 2, meta: { dbId: 'g1', createdAt: at, updatedAt: at, updatedBy: '', revision: 1 },
  family: { name: 'Cena sabato', updatedAt: at }, group: { quick: true, simplify: true },
  members: [member('a', 'Anna'), member('b', 'Bruno')], accounts: [], categories: [], transactions: [],
}

run(async (b) => {
  for (const [status, body] of [[200, DB], [403, { error: { message: 'API bloccata' } }]]) {
    const ctx = await offlineContext(b, { linked: false })
    let auth = null
    await ctx.route(/googleapis\.com\/drive\/v3\/files\//, (r) => {
      auth = r.request().headers().authorization ?? null
      return r.fulfill({ status, headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'application/json', body: JSON.stringify(body) })
    })
    const { p, errs } = await openPage(ctx, '#split=' + ID)
    if (status === 200) {
      await p.getByRole('heading', { name: 'Cena sabato' }).waitFor()
      ok(true, 'il gruppo si apre senza account')
    } else {
      await p.getByTestId('quick-retry').waitFor()
      ok((await p.getByTestId('quick-error-detail').innerText()) === 'API bloccata', 'se Google rifiuta si vede il motivo')
    }
    ok(auth === null, 'nessun token inviato')
    ok((await p.getByText('Accedi con Google').count()) === 0, 'nessuna richiesta di accesso')
    ok(errs.length === 0, 'nessun errore JavaScript ' + errs.join(' | '))
    await ctx.close()
  }
})
