import { useState, useSyncExternalStore } from 'react'
import { Sparkles } from 'lucide-react'
import { APP_VERSION, RELEASES, readSeenVersion, unseenReleases, writeSeenVersion, type Release } from '../lib/releases'
import { getLockState, subscribeLock } from '../lib/appLock'
import { useApp } from '../store/AppProvider'
import { lang, locale, t, useLang } from '../i18n'
import { Sheet } from './ui'

function ReleaseBlock({ r }: { r: Release }) {
  const items = lang() === 'en' ? r.en : r.it
  const date = new Date(r.date + 'T12:00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section className="mb-4" data-testid="release">
      <h3 className="flex items-baseline justify-between text-sm font-bold"><span>{t('Versione {v}', { v: r.version })}</span><span className="text-xs font-medium text-muted">{date}</span></h3>
      <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </section>
  )
}

/** Foglio con le novità: dopo un aggiornamento solo quelle nuove, da Impostazioni tutta la cronologia. */
export function WhatsNewSheet({ releases, onClose }: { releases: Release[]; onClose: () => void }) {
  useLang()
  return (
    <Sheet open onClose={onClose} title={t('Cosa c\'è di nuovo')} footer={<button className="btn-primary w-full" onClick={onClose}>{t('Ok')}</button>}>
      <p className="mb-3 flex items-center gap-2 text-xs text-muted"><Sparkles size={16} className="text-brand" />{t('Money Duo è stata aggiornata alla versione {v}.', { v: APP_VERSION })}</p>
      {releases.map((r) => <ReleaseBlock key={r.version} r={r} />)}
    </Sheet>
  )
}

/** Dopo un aggiornamento mostra le novità una volta sola, quando l'app non è bloccata né in attesa di accesso. */
export function WhatsNewAuto() {
  const { sync } = useApp()
  const lock = useSyncExternalStore(subscribeLock, getLockState)
  const [list, setList] = useState<Release[]>(() => unseenReleases(readSeenVersion()))
  if (list.length === 0 || lock.locked || sync.status === 'auth') return null
  return <WhatsNewSheet releases={list} onClose={() => { writeSeenVersion(); setList([]); window.dispatchEvent(new Event('moneyduo:whatsnew-closed')) }} />
}

/** Impostazioni → «Novità e versione»: riga che apre tutta la cronologia. */
export function WhatsNewRow() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="card flex w-full items-center gap-3 p-4 text-left" data-testid="whatsnew-row" onClick={() => setOpen(true)}>
        <Sparkles className="text-brand" /><span className="flex-1"><span className="block font-bold">{t('Novità e versione')}</span><span className="text-xs text-muted">{t('Versione {v}', { v: APP_VERSION })}</span></span>
      </button>
      {open && <WhatsNewSheet releases={RELEASES} onClose={() => setOpen(false)} />}
    </>
  )
}
