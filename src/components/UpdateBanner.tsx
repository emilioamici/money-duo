import { useSyncExternalStore } from 'react'
import { RefreshCw } from 'lucide-react'
import { applyUpdate, subscribeUpdate, updateAvailable } from '../lib/appUpdate'
import { t, useLang } from '../i18n'

/** «È disponibile una nuova versione · Aggiorna»: compare sopra a tutto quando c'è un aggiornamento pronto. */
export function UpdateBanner() {
  useLang()
  const available = useSyncExternalStore(subscribeUpdate, updateAvailable)
  if (!available) return null
  return (
    // snackbar M3: in basso, inverse-surface, azione nel colore inverse-primary
    <div className="snackbar-host !z-[120]" data-testid="update-banner">
      <div className="snackbar" role="status">
        <RefreshCw size={18} className="shrink-0" />
        <span className="min-w-0 flex-1 py-2">{t('È disponibile una nuova versione')}</span>
        <button className="btn-ghost" data-testid="update-apply" onClick={applyUpdate}>{t('Aggiorna')}</button>
      </div>
    </div>
  )
}
