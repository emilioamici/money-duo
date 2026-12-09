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
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[120] flex justify-center px-4 pt-safe" data-testid="update-banner">
      <div className="glass-strong pointer-events-auto mt-2 flex w-full max-w-md items-center gap-3 rounded-full py-1.5 pl-4 pr-1.5 shadow-lg" role="status">
        <RefreshCw size={16} className="shrink-0 text-brand" />
        <span className="min-w-0 flex-1 text-sm font-semibold leading-tight">{t('È disponibile una nuova versione')}</span>
        <button className="btn-primary !px-4 !py-1.5 !text-sm" data-testid="update-apply" onClick={applyUpdate}>{t('Aggiorna')}</button>
      </div>
    </div>
  )
}
