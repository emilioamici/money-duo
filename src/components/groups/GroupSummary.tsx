import { useState } from 'react'
import { Share2 } from 'lucide-react'
import type { Db } from '../../types'
import { formatMoney } from '../../lib/format'
import { groupCategory } from '../../groups/categories'
import { dateRangeLabel, statsOf, type GroupStats } from '../../groups/model'
import { Sheet } from '../ui'
import { locale, t } from '../../i18n'

const dayLabel = (d: string) => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(new Date(d + 'T12:00:00')).replace(/\./g, '')

/** Righe di testo del riepilogo (per la schermata e per l'immagine da condividere). */
export function summaryLines(db: Db, s: GroupStats): Array<[string, string]> {
  const name = (id: string) => db.members.find((m) => m.id === id)?.name ?? '?'
  const lines: Array<[string, string]> = [
    [t('Totale speso'), formatMoney(s.total)],
    [t('Numero di spese'), String(s.count)],
    [t('Spesa media a persona'), formatMoney(s.perPerson)],
  ]
  if (s.topPayer) lines.push([t('Ha anticipato di più'), `${name(s.topPayer.member)} (${formatMoney(s.topPayer.amount)})`])
  if (s.biggest) lines.push([t('Spesa più grande'), `${s.biggest.title} (${formatMoney(s.biggest.amount)})`])
  return lines
}

/** Disegna il riepilogo in un'immagine PNG (titolo, cifre, categorie) da condividere a fine viaggio. */
export async function summaryImage(db: Db, s: GroupStats): Promise<Blob | null> {
  const W = 1080, pad = 64
  const lines = summaryLines(db, s)
  const cats = s.byCategory.slice(0, 6)
  const H = 300 + lines.length * 96 + (cats.length ? 90 + cats.length * 72 : 0) + 100
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d'); if (!x) return null
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H)
  x.fillStyle = '#0f766e'; x.fillRect(0, 0, W, 16)
  x.fillStyle = '#111827'; x.font = '800 64px system-ui, sans-serif'; x.fillText(db.family.name.slice(0, 28), pad, 140)
  const range = dateRangeLabel(db.group?.startsAt, db.group?.endsAt, locale())
  x.fillStyle = '#6b7280'; x.font = '500 36px system-ui, sans-serif'; x.fillText(range || t('Riepilogo del gruppo'), pad, 200)
  let y = 300
  for (const [k, v] of lines) {
    x.fillStyle = '#6b7280'; x.font = '500 34px system-ui, sans-serif'; x.fillText(k, pad, y)
    x.fillStyle = '#111827'; x.font = '700 40px system-ui, sans-serif'; x.textAlign = 'right'; x.fillText(v.slice(0, 34), W - pad, y); x.textAlign = 'left'; y += 96
  }
  if (cats.length) {
    y += 20; x.fillStyle = '#111827'; x.font = '700 40px system-ui, sans-serif'; x.fillText(t('Per categoria'), pad, y); y += 56
    const max = cats[0].amount || 1
    for (const k of cats) {
      x.fillStyle = '#e5e7eb'; x.fillRect(pad, y - 28, W - pad * 2, 40)
      x.fillStyle = '#0f766e'; x.fillRect(pad, y - 28, Math.max(8, ((W - pad * 2) * k.amount) / max), 40)
      x.fillStyle = '#111827'; x.font = '600 28px system-ui, sans-serif'; x.fillText(`${groupCategory(k.id)?.label() ?? t('Senza categoria')} · ${formatMoney(k.amount)}`, pad + 14, y + 2); y += 72
    }
  }
  x.fillStyle = '#9ca3af'; x.font = '500 28px system-ui, sans-serif'; x.fillText('Money Duo', pad, H - 48)
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'))
}

/** Riepilogo del gruppo: totale, media a persona, chi ha anticipato di più, andamento per giorno e per categoria. */
export function GroupSummary({ db, onClose }: { db: Db; onClose: () => void }) {
  const s = statsOf(db)
  const [msg, setMsg] = useState('')
  const maxDay = Math.max(1, ...s.byDay.map((d) => d.amount))
  const maxCat = Math.max(1, ...s.byCategory.map((d) => d.amount))

  const share = async () => {
    setMsg('')
    const blob = await summaryImage(db, s)
    if (!blob) return setMsg(t('Non sono riuscito a creare l\'immagine.'))
    const file = new File([blob], 'riepilogo.png', { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: db.family.name }); return }
    } catch (e) { if ((e as Error).name === 'AbortError') return }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'riepilogo.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    setMsg(t('Immagine salvata sul dispositivo.'))
  }

  return (
    <Sheet open onClose={onClose} title={t('Riepilogo del gruppo')} footer={<button className="btn-primary w-full" data-testid="gx-share" onClick={() => void share()}><Share2 size={18} />{t('Condividi come immagine')}</button>}>
      {s.count === 0 ? <p className="py-6 text-center text-sm text-muted" data-testid="gx-summary-empty">{t('Nessuna spesa da riepilogare.')}</p> : (
        <div className="space-y-4" data-testid="gx-summary-sheet">
          <dl className="divide-y divide-line/60 rounded-2xl bg-bg px-3">
            {summaryLines(db, s).map(([k, v]) => <div key={k} className="flex items-center justify-between gap-3 py-2 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold tabular-nums" data-testid="gx-summary-row">{v}</dd></div>)}
          </dl>
          {s.byDay.length > 1 && (
            <section>
              <h3 className="mb-2 text-sm font-bold">{t('Giorno per giorno')}</h3>
              <ul className="space-y-1" data-testid="gx-by-day">
                {s.byDay.map((d) => (
                  <li key={d.day} className="flex items-center gap-2 text-xs"><span className="w-14 shrink-0 text-muted">{dayLabel(d.day)}</span><span className="h-3 rounded-full bg-brand" style={{ width: `${Math.max(3, (d.amount / maxDay) * 62)}%` }} /><span className="tabular-nums">{formatMoney(d.amount)}</span></li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h3 className="mb-2 text-sm font-bold">{t('Per categoria')}</h3>
            <ul className="space-y-1.5" data-testid="gx-by-category">
              {s.byCategory.map((k) => {
                const cat = groupCategory(k.id)
                return (
                  <li key={k.id || 'none'} className="text-xs"><span className="mb-0.5 flex items-center justify-between"><span className="flex items-center gap-1.5">{cat && <cat.icon size={13} />}{cat?.label() ?? t('Senza categoria')}</span><span className="tabular-nums">{formatMoney(k.amount)}</span></span><span className="block h-2 rounded-full bg-line/50"><span className="block h-2 rounded-full bg-brand" style={{ width: `${(k.amount / maxCat) * 100}%` }} /></span></li>
                )
              })}
            </ul>
          </section>
        </div>
      )}
      {msg && <p className="mt-3 text-sm text-muted" data-testid="gx-share-msg">{msg}</p>}
    </Sheet>
  )
}
