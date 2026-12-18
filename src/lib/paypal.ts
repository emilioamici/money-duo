import { t } from '../i18n'

/** Collegamento a PayPal.Me: ogni persona indica il proprio nome utente, gli altri lo usano per pagarla con l'importo già impostato. */

/** Estrae il nome utente da «mario», «@mario», «paypal.me/mario» o dal link completo. Restituisce null se vuoto, un messaggio d'errore se non valido. */
export function parsePaypalHandle(raw: string): { handle: string | null } | { error: string } {
  const text = raw.trim()
  if (!text) return { handle: null }
  const fromLink = /paypal\.me\/([^/?#\s]+)/i.exec(text)
  const name = (fromLink ? fromLink[1] : text).replace(/^@/, '')
  if (!/^[A-Za-z0-9._-]{1,40}$/.test(name)) return { error: t('Nome PayPal.Me non valido: usa solo lettere e numeri (es. mario.rossi) oppure incolla il tuo link paypal.me/…') }
  return { handle: name }
}

/**
 * Link che apre PayPal per inviare `cents` centesimi alla persona.
 * Senza valuta in coda («…/12.50», non «…/12.50EUR»): con la valuta l'app PayPal apre il pagamento ma lascia vuoto l'importo;
 * senza, sia il sito sia l'app lo compilano, nella valuta di chi riceve (l'euro, per chi usa l'app).
 */
export function paypalUrl(handle: string, cents: number): string {
  return `https://www.paypal.me/${encodeURIComponent(handle)}/${(cents / 100).toFixed(2)}`
}

/**
 * Pagina dell'app (public/paypal.html) da aprire al posto di PayPal.Me: mostra il tasto che apre PayPal e, al ritorno, spiega
 * come tornare a Money Duo. Aprire PayPal.Me direttamente in una finestra nuova la lasciava bianca (il link passa all'app PayPal
 * e la finestra resta vuota): chi tornava indietro vedeva una pagina bianca al posto dell'app.
 */
export function paypalPageUrl(handle: string, cents: number): string {
  return `./paypal.html#to=${encodeURIComponent(handle)}&amount=${(cents / 100).toFixed(2)}`
}
