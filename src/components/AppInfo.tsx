import { useState } from 'react'
import { ChevronRight, Compass, Info, Megaphone, SquarePlus } from 'lucide-react'
import { ABOUT, aboutLinks } from '../lib/about'
import { APP_VERSION, RELEASES } from '../lib/releases'
import { useLang, t } from '../i18n'
import { Accordion } from './ui'
import { InstallSheet } from './Tour'
import { WhatsNewSheet } from './WhatsNew'

function Row({ icon, title, hint, testid, onClick, action }: { icon: React.ReactNode; title: string; hint: string; testid: string; onClick: () => void; action: string }) {
  return (
    <button type="button" className="flex w-full items-center justify-between gap-3 rounded-2xl bg-bg p-3 text-left" data-testid={testid} onClick={onClick}>
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand">{icon}</span>
        <span className="min-w-0"><span className="block text-sm font-bold">{title}</span><span className="block text-xs text-muted">{hint}</span></span>
      </span>
      <span className="flex shrink-0 items-center gap-0.5 text-xs font-bold text-brand">{action}<ChevronRight size={16} /></span>
    </button>
  )
}

/** Marchi dei social (lucide-react non li ha): disegnati qui con forme semplici, nel colore del testo. */
function BrandIcon({ id, size = 18 }: { id: 'linkedin' | 'instagram' | 'github'; size?: number }) {
  if (id === 'github') return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.300-1.200 3.300-1.200.7 1.700.2 2.900.1 3.200.8.8 1.200 1.900 1.200 3.200 0 4.600-2.800 5.600-5.500 5.900.4.4.8 1.100.8 2.200v3.300c0 .3.2.7.8.6A12 12 0 0 0 12 .3" /></svg>
  return id === 'linkedin' ? (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect width="24" height="24" rx="4.5" /><g style={{ fill: 'rgb(var(--bg))' }}><rect x="4.2" y="9.4" width="3.2" height="10" /><circle cx="5.8" cy="5.9" r="1.9" /><path d="M10 9.4h3v1.4c.5-.9 1.6-1.6 3.1-1.6 3 0 3.7 1.9 3.7 4.5v5.7h-3.2v-5c0-1.2-.1-2.5-1.6-2.5s-1.9 1.1-1.9 2.4v5.1H10z" /></g></svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" /></svg>
  )
}

/** Impostazioni → «Info App»: versione, cronologia delle novità, guida all'uso da rifare, installazione e chi ha creato l'app. */
export function AppInfo({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  useLang()
  const [news, setNews] = useState(false)
  const [install, setInstall] = useState(false)
  const links = aboutLinks()
  return (
    <>
      <Accordion title={t('Info App')} icon={<Info size={20} />} open={open} onToggle={onToggle} summary={t('Versione {v}', { v: APP_VERSION })}>
        <div className="space-y-3" data-testid="app-info">
          <div className="flex items-center gap-3">
            <img src="./icon-192.png" alt="" draggable={false} className="h-14 w-14 shrink-0 rounded-2xl" />
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight">Money Duo</p>
              <p className="text-xs font-semibold text-brand" data-testid="app-version">{t('Versione {v}', { v: APP_VERSION })}</p>
              <p className="text-xs text-muted">{t('Spese personali e di famiglia, nel tuo Google Drive.')}</p>
            </div>
          </div>
          <Row icon={<Megaphone size={18} />} title={t('Novità e versione')} hint={t('Cosa è cambiato negli ultimi aggiornamenti')} testid="whatsnew-row" action={t('Apri')} onClick={() => setNews(true)} />
          <Row icon={<Compass size={18} />} title={t('Guida all\'uso')} hint={t('Un giro veloce dell\'app')} testid="tour-row" action={t('Avvia')} onClick={() => window.dispatchEvent(new Event('moneyduo:tour'))} />
          <Row icon={<SquarePlus size={18} />} title={t('Aggiungi alla schermata Home')} hint={t('Come installare l\'app sul telefono')} testid="install-row" action={t('Apri')} onClick={() => setInstall(true)} />
          {(ABOUT.author.trim() !== '' || links.length > 0) && (
            <div className="space-y-2.5 rounded-2xl bg-bg p-3" data-testid="app-author">
              {ABOUT.author.trim() !== '' && <div><p className="label !mb-0">{t('Creata da')}</p><p className="font-bold">{ABOUT.author}</p></div>}
              {links.length > 0 && <div className="grid grid-cols-3 gap-2">{links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="btn-soft !flex-col !gap-1.5 !rounded-2xl !px-1 !py-3 !text-xs" data-testid={'about-' + l.id}><BrandIcon id={l.id} size={24} />{l.label}</a>)}</div>}
            </div>
          )}
        </div>
      </Accordion>
      {news && <WhatsNewSheet releases={RELEASES} onClose={() => setNews(false)} />}
      {install && <InstallSheet onClose={() => setInstall(false)} />}
    </>
  )
}
