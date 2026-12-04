import { useState } from 'react'
import { BellRing, Check, Loader2 } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { engine } from '../sync/engine'
import { enablePush, pushConfigured, pushSupported } from '../sync/push'
import { detectPlatform, isInstalled } from '../lib/tour'
import { Sheet } from './ui'
import { t } from '../i18n'

const KEY = 'moneyduo:notifAsked'
/** True se all'utente la richiesta di notifiche è già stata fatta (accettata, rifiutata o rimandata): non la si ripete da soli. */
export const notifAsked = (): boolean => { try { return localStorage.getItem(KEY) !== null } catch { return false } }
export const markNotifAsked = (): void => { try { localStorage.setItem(KEY, '1') } catch { /* noop */ } }
export const notifSupported = (): boolean => typeof Notification !== 'undefined'
/** La richiesta si può fare quando il dispositivo supporta le notifiche e il permesso non è ancora stato né dato né negato. */
export const canAskNotif = (): boolean => notifSupported() && Notification.permission === 'default'

/** Attiva le notifiche su questo dispositivo: permesso del sistema, interruttore e (se c'è il server) iscrizione push. */
export function useEnableNotifications() {
  const { setPrefs, sync } = useApp()
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(notifSupported() ? Notification.permission : 'unsupported')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)

  const enable = async () => {
    if (!notifSupported()) return
    setMsg(null); setBusy(true)
    markNotifAsked()
    try {
      const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
      setPerm(p)
      if (p !== 'granted') return setMsg({ text: t('Il permesso per le notifiche è stato negato: abilitalo dalle impostazioni del browser o del telefono per questo sito.'), bad: true })
      setPrefs({ systemNotif: true })
      if (pushConfigured() && pushSupported() && sync.fileId) {
        try {
          const tok = engine.currentToken()
          if (!tok) throw new Error(t('Sessione Google scaduta: riconnettiti e riprova.'))
          await enablePush(sync.fileId, tok); setPrefs({ pushEnabled: true })
        } catch (e) { return setMsg({ text: t('Notifiche attivate, ma il server delle notifiche non risponde ({e}). Le riceverai finché l\'app è aperta o in background; puoi riprovare dal pulsante qui sotto.', { e: e instanceof Error ? e.message : String(e) }), bad: true }) }
      }
      setMsg({ text: t('Notifiche attivate su questo dispositivo.') })
    } finally { setBusy(false) }
  }
  return { perm, busy, msg, enable }
}

/** Spiegazione e pulsante per ricevere le notifiche (nella guida e nel foglio «Vuoi le notifiche?»). */
export function NotifyPanel() {
  const { perm, busy, msg, enable } = useEnableNotifications()
  const ios = detectPlatform(navigator.userAgent, navigator.maxTouchPoints) === 'ios'
  return (
    <div className="space-y-3" data-testid="notify-panel">
      <p className="text-sm text-muted">{t('Quando un altro membro aggiunge una spesa che ti riguarda, o una carta Apple Pay viene registrata, ti arriva una notifica: così sai subito cosa è cambiato.')}</p>
      {perm === 'unsupported' && (
        <p className="rounded-xl bg-bg p-3 text-sm" data-testid="notify-unsupported">{ios && !isInstalled() ? t('Su iPhone le notifiche funzionano solo dall\'app nella schermata Home (iOS 16.4 o successivo): aggiungila come spiegato nel passo prima, aprila da lì e le attiverai dalle Impostazioni.') : t('Questo dispositivo o browser non supporta le notifiche: la campanella dentro l\'app funziona comunque.')}</p>
      )}
      {perm === 'granted' && <p className="flex items-center gap-2 rounded-xl bg-inc/10 p-3 text-sm font-semibold text-inc" data-testid="notify-granted"><Check size={18} />{t('Le notifiche sono attive su questo dispositivo.')}</p>}
      {perm === 'denied' && <p className="rounded-xl bg-bg p-3 text-sm" data-testid="notify-denied">{t('Le notifiche sono bloccate per questo sito: abilitale dalle impostazioni del browser o del telefono, poi attivale da Impostazioni → Notifiche.')}</p>}
      {perm === 'default' && <button className="btn-primary w-full" data-testid="notify-enable" disabled={busy} onClick={() => void enable()}>{busy ? <Loader2 size={18} className="animate-spin" /> : <BellRing size={18} />}{t('Attiva le notifiche')}</button>}
      {msg && <p className={`text-sm ${msg.bad ? 'font-medium text-exp' : 'text-muted'}`} data-testid="notify-msg">{msg.text}</p>}
    </div>
  )
}

/** Foglio mostrato una volta, al primo accesso dopo l'aggiornamento, a chi non ha mai deciso sulle notifiche. */
export function NotifyAskSheet({ onClose }: { onClose: () => void }) {
  const close = () => { markNotifAsked(); onClose() }
  return (
    <Sheet open onClose={close} title={t('Vuoi ricevere le notifiche?')} footer={<button className="btn-soft w-full" data-testid="notify-later" onClick={close}>{t('Non ora')}</button>}>
      <NotifyPanel />
    </Sheet>
  )
}
