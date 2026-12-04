import type { Db } from '../../types'
import { dateTimeLabel, formatMoney } from '../../lib/format'
import { t } from '../../i18n'

const WHAT = { add: () => t('ha aggiunto'), edit: () => t('ha modificato'), delete: () => t('ha eliminato'), pay: () => t('ha registrato un pagamento') } as const

/** Cronologia delle modifiche alle spese: chi ha fatto cosa e quando, dalla più recente. */
export function GroupHistory({ db }: { db: Db }) {
  const log = [...(db.group?.log ?? [])].reverse()
  if (!log.length) return <p className="text-sm text-muted" data-testid="gx-history-empty">{t('Ancora nessuna modifica registrata. Da ora in poi qui vedrai chi aggiunge, cambia o elimina le spese.')}</p>
  return (
    <ul className="divide-y divide-line/60" data-testid="gx-history">
      {log.map((e) => {
        const who = db.members.find((m) => m.id === e.by)?.name ?? t('Qualcuno')
        return (
          <li key={e.id} className="py-2 text-sm" data-testid="gx-history-row">
            <p><b>{who}</b> {WHAT[e.kind]()}{e.title ? ` «${e.title}»` : ''} · <span className="tabular-nums">{formatMoney(e.amount)}</span></p>
            <p className="text-xs text-muted">{dateTimeLabel(e.at)}</p>
          </li>
        )
      })}
    </ul>
  )
}
