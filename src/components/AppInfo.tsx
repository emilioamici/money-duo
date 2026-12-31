import { useState } from 'react'
import { Compass, Globe, Info, Megaphone, SquarePlus } from 'lucide-react'
import { ABOUT, DUO_APPS_URL, aboutLinks, type AboutLinkId } from '../lib/about'
import { APP_VERSION, RELEASES } from '../lib/releases'
import { useLang, t } from '../i18n'
import { Accordion } from './ui'
import { InstallSheet } from './Tour'
import { WhatsNewSheet } from './WhatsNew'

/** Marchi dei social (lucide-react non li ha): LinkedIn come in Trainer Team e Marziali Trainer, gli altri disegnati con forme semplici. */
function BrandIcon({ id, size = 16 }: { id: AboutLinkId; size?: number }) {
  const base = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false, className: 'shrink-0' } as const
  if (id === 'linkedin') return <svg {...base} fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
  return <svg {...base} fill="currentColor"><path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" /></svg>
}

/** Una riga come in Trainer Team: icona in un quadratino, titolo e descrizione, e a destra il pulsante a pillola. Con `href` è un link che si apre in una nuova scheda. */
function Row({ icon, title, hint, testid, onClick, href, action }: { icon: React.ReactNode; title: string; hint: string; testid: string; onClick?: () => void; href?: string; action: string }) {
  const cls = 'flex w-full items-center justify-between gap-3 rounded-2xl bg-bg p-3 text-left state-layer'
  const body = (
    <>
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">{icon}</span>
        <span className="min-w-0"><span className="block text-sm font-bold text-ink">{title}</span><span className="block text-xs text-muted">{hint}</span></span>
      </span>
      <span className="btn-soft shrink-0 !px-3 !py-1.5 !text-xs font-bold">{action}</span>
    </>
  )
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" className={cls} data-testid={testid}>{body}</a>
  return <button type="button" className={cls} data-testid={testid} onClick={onClick}>{body}</button>
}

/** Contenuto riutilizzabile della sezione «Info sull'app» (usato in Impostazioni e nel popup del link condiviso). */
export function AppInfoContent({ hideTour = false }: { hideTour?: boolean }) {
  useLang()
  const [news, setNews] = useState(false)
  const [install, setInstall] = useState(false)
  const links = aboutLinks()
  return (
    <>
      <div className="space-y-3" data-testid="app-info">
        <div className="flex items-center gap-3">
          <img src="./icon-192.png" alt="" draggable={false} className="h-14 w-14 shrink-0 rounded-2xl" />
          <div className="min-w-0">
            <p className="text-lg font-extrabold leading-tight">Money Duo</p>
            <p className="text-xs font-semibold text-brand" data-testid="app-version">{t('Versione {v}', { v: APP_VERSION })}</p>
            <p className="text-xs text-muted">{t('Spese personali e di famiglia, nel tuo Google Drive.')}</p>
          </div>
        </div>
        <Row icon={<Megaphone size={17} />} title={t('Novità')} hint={t('Cosa è cambiato negli ultimi aggiornamenti')} testid="whatsnew-row" action={t('Apri')} onClick={() => setNews(true)} />
        {!hideTour && <Row icon={<Compass size={17} />} title={t('Guida all\'uso')} hint={t('Un giro veloce dell\'app')} testid="tour-row" action={t('Avvia')} onClick={() => window.dispatchEvent(new Event('moneyduo:tour'))} />}
        <Row icon={<SquarePlus size={17} />} title={t('Aggiungi alla schermata Home')} hint={t('Come installare l\'app sul telefono')} testid="install-row" action={t('Apri')} onClick={() => setInstall(true)} />
        <Row icon={<Globe size={17} />} title={t('Le app Duo')} hint={t('Zenitsu, Mochi e tutte le loro app')} testid="duo-apps-row" action={t('Apri')} href={DUO_APPS_URL} />
        {(ABOUT.author.trim() !== '' || links.length > 0) && (
          <div className="space-y-2.5 rounded-2xl bg-bg p-3" data-testid="app-author">
            {ABOUT.author.trim() !== '' && <div><p className="label !mb-0">{t('Creata da')}</p><p className="font-bold">{ABOUT.author}</p></div>}
            {links.length > 0 && (
              <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                {links.map((l) => (
                  <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`${l.label} · ${ABOUT.author}`} className="btn-soft !px-3" data-testid={'about-' + l.id}><BrandIcon id={l.id} />{l.label}</a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {news && <WhatsNewSheet releases={RELEASES} onClose={() => setNews(false)} />}
      {install && <InstallSheet onClose={() => setInstall(false)} />}
    </>
  )
}

/** Impostazioni → «Info sull'app» (come in Trainer Team e Marziali Trainer): versione, novità, guida all'uso, installazione e chi ha creato l'app. */
export function AppInfo({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  useLang()
  return (
    <Accordion title={t('Info sull’app')} icon={<Info size={20} />} open={open} onToggle={onToggle} summary={t('Versione {v}', { v: APP_VERSION })}>
      <AppInfoContent />
    </Accordion>
  )
}
