import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, m } from 'framer-motion'
import { t } from '../i18n'

/** Dialogo di conferma imperativo: `await ask({...})` -> 'ok' | 'alt' | null (annullato). */
export interface AskOptions {
  title: string
  message: string
  ok: string
  alt?: string
  danger?: boolean
}

type Pending = AskOptions & { resolve: (v: 'ok' | 'alt' | null) => void }
let show: ((p: Pending) => void) | null = null

export function ask(opts: AskOptions): Promise<'ok' | 'alt' | null> {
  return new Promise((resolve) => {
    if (!show) return resolve(window.confirm(`${opts.title}\n\n${opts.message}`) ? 'ok' : null)
    show({ ...opts, resolve })
  })
}

/** Dialog M3 di base: centrato, titolo headline-small, testo di supporto, azioni allineate a destra (Annulla · alternativa · conferma). */
export function DialogHost() {
  const [p, setP] = useState<Pending | null>(null)
  useEffect(() => { show = setP; return () => { show = null } }, [])
  const done = (v: 'ok' | 'alt' | null) => { p?.resolve(v); setP(null) }
  useEffect(() => {
    if (!p) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); p.resolve(null); setP(null) } }
    document.addEventListener('keydown', esc, true)
    return () => document.removeEventListener('keydown', esc, true)
  }, [p])
  return createPortal(
    <AnimatePresence>
      {p && (
        <div key="dlg" className="fixed inset-0 z-[90] flex items-center justify-center p-6">
          <m.div className="md-scrim absolute inset-0" onClick={() => done(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
          <m.div role="alertdialog" aria-modal="true" aria-labelledby="md-dialog-title" aria-describedby="md-dialog-text" className="md-dialog relative w-full"
            style={{ transformOrigin: '50% 0%' }} initial={{ opacity: 0, scaleY: 0.8, y: -12 }} animate={{ opacity: 1, scaleY: 1, y: 0 }} exit={{ opacity: 0, scaleY: 0.9, transition: { duration: 0.15, ease: [0.3, 0, 0.8, 0.15] } }}
            transition={{ duration: 0.4, ease: [0.05, 0.7, 0.1, 1] }}>
            <h2 id="md-dialog-title" className="md-dialog-headline">{p.title}</h2>
            <p id="md-dialog-text" className="md-dialog-content whitespace-pre-line">{p.message}</p>
            <div className="md-dialog-actions">
              <button className="btn-ghost" onClick={() => done(null)}>{t('Annulla')}</button>
              {p.alt && <button className="btn-ghost" onClick={() => done('alt')}>{p.alt}</button>}
              <button autoFocus className={p.danger ? 'btn-ghost !text-error' : 'btn-ghost'} onClick={() => done('ok')}>{p.ok}</button>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
