import { useEffect, useState } from 'react'
import { ArrowLeft, Eye, Info, Loader2 } from 'lucide-react'
import type { Db } from '../../types'
import { parseDb } from '../../lib/merge'
import * as drive from '../../sync/drive'
import { engine } from '../../sync/engine'
import { dateRangeLabel, debtsOf, isGroupDb, totalSpent, totalsOf } from '../../groups/model'
import { GroupStats } from './GroupStats'
import { formatMoney } from '../../lib/format'
import { AppInfoContent } from '../AppInfo'
import { GroupAvatar, MemberAvatar, Segmented, Sheet } from '../ui'
import { locale, t } from '../../i18n'

type Tab = 'spese' | 'saldi' | 'statistiche'

/** Visualizzatore in sola lettura per i gruppi split rapidi aperti da un link `#split=<id>`. */
export function QuickGroupViewer({ id, onClose }: { id: string; onClose: () => void }) {
  const [db, setDb] = useState<Db | null>(null)
  const [error, setError] = useState('')
  const [authDetail, setAuthDetail] = useState('')
  const [needAuth, setNeedAuth] = useState(false)
  const [loading, setLoading] = useState(true)
  const [infoOpen, setInfoOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('saldi')

  const load = async () => {
    setLoading(true)
    setError('')
    setAuthDetail('')
    setNeedAuth(false)
    try {
      const token = engine.currentToken()
      const raw = token ? await drive.download(token, id) : await drive.downloadPublic(id)
      const parsed = parseDb(raw)
      if (!isGroupDb(parsed)) throw new Error(t('Questo link non corrisponde a un gruppo Money Duo.'))
      if (parsed.group?.closed) throw new Error(t('Questo gruppo è stato chiuso da chi l\'ha creato e non è più accessibile tramite link.'))
      setDb(parsed)
    } catch (e) {
      if (e instanceof drive.DriveError && (e.status === 401 || e.status === 403)) {
        setNeedAuth(true)
        if (e.status === 403) setAuthDetail(e.message)
      } else if (e instanceof drive.DriveError && e.status === 404) {
        setError(t('Gruppo non trovato o non condiviso in sola lettura.'))
      } else {
        setError(e instanceof Error ? e.message : String(e))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const signIn = async () => {
    try {
      await engine.signIn()
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const nameOf = (mid: string | null | undefined) => db?.members.find((m) => m.id === mid)?.name ?? '?'

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-bg">
      <div className="top-app-bar flex items-center gap-2 px-4 pb-2 pt-safe">
        <button className="tool-btn" aria-label={t('Chiudi')} onClick={onClose}><ArrowLeft size={22} /></button>
        <span className="flex-1" />
        <button type="button" className="btn-soft shrink-0 !gap-1 !px-2.5 !py-1 !text-[11px]" data-testid="quick-info-btn" onClick={() => setInfoOpen(true)}>
          <Info size={13} />{t('Info App')}
        </button>
        <span className="inline-flex items-center gap-1 rounded-full bg-line/60 px-2.5 py-1 text-[11px] font-semibold text-muted" data-testid="quick-readonly-badge">
          <Eye size={13} />{t('Sola lettura')}
        </span>
      </div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center py-12 text-muted"><Loader2 className="animate-spin" /></div>
      ) : needAuth ? (
        <div className="px-4 py-10 text-center">
          <p className="mb-3 text-sm text-muted">{t('Accedi con Google per aprire questo gruppo in sola lettura.')}</p>
          <button className="btn-primary" onClick={() => void signIn()}>{t('Accedi con Google')}</button>
          {authDetail && <p className="mt-4 break-words text-xs text-muted/80" data-testid="quick-auth-detail">{authDetail}</p>}
        </div>
      ) : error ? (
        <div className="px-4 py-10 text-center">
          <p className="rounded-xl bg-exp/10 p-4 text-sm text-exp">{error}</p>
        </div>
      ) : db ? (
        <>
          <div className="px-4 pb-3 pt-2">
            <div className="flex items-center gap-3">
              <GroupAvatar name={db.family.name} icon={db.group?.icon} size={48} />
              <div className="min-w-0 flex-1">
                <h1 className="break-words text-headline-small font-semibold">{db.family.name}</h1>
                {dateRangeLabel(db.group?.startsAt, db.group?.endsAt, locale()) && (
                  <p className="text-sm text-muted">{dateRangeLabel(db.group?.startsAt, db.group?.endsAt, locale())}</p>
                )}
              </div>
            </div>
            <p className="mt-2 text-xs text-muted">{t('Gruppo condiviso in sola lettura: solo chi l\'ha creato può modificarlo.')}</p>
          </div>
          <div className="px-4">
            <Segmented<Tab> value={tab} onChange={setTab} options={[
              { value: 'spese', label: t('Spese') },
              { value: 'saldi', label: t('Saldi') },
              { value: 'statistiche', label: t('Statistiche') },
            ]} />
          </div>
          <div className="flex-1 space-y-3 px-4 pb-10 pt-3">
            {tab === 'saldi' && (
              <>
                <div className="card p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t('Totale speso dal gruppo')}</p>
                  <p className="text-3xl font-extrabold tabular-nums">{formatMoney(totalSpent(db))}</p>
                </div>
                <div className="card p-4">
                  <h2 className="mb-2 text-sm font-bold">{t('Chi deve a chi')}</h2>
                  {debtsOf(db).length === 0 ? (
                    <p className="text-sm text-muted">{t('Siete tutti in pari')}</p>
                  ) : (
                    <ul className="space-y-2">
                      {debtsOf(db).map((d) => (
                        <li key={d.debtor + d.creditor} className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2 text-sm">
                          <span>{t('{a} deve a {b}', { a: nameOf(d.debtor), b: nameOf(d.creditor) })}</span>
                          <b className="tabular-nums">{formatMoney(d.amount)}</b>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="card p-4">
                  <h2 className="mb-2 text-sm font-bold">{t('Per persona')}</h2>
                  <ul className="divide-y divide-line/60">
                    {totalsOf(db).filter((x) => db.members.find((m) => m.id === x.member)?.active || x.paid || x.share).map((x) => (
                      <li key={x.member} className="flex items-center gap-3 py-2 text-sm">
                        <MemberAvatar name={nameOf(x.member)} color={db.members.find((m) => m.id === x.member)?.color ?? '#999'} size={28} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{nameOf(x.member)}</span>
                          <span className="block text-xs text-muted">{t('Ha pagato {paid} · quota {share}', { paid: formatMoney(x.paid), share: formatMoney(x.share) })}</span>
                        </span>
                        <b className={`tabular-nums ${x.net > 0 ? 'text-inc' : x.net < 0 ? 'text-exp' : 'text-muted'}`}>
                          {x.net > 0 ? '+' : x.net < 0 ? '−' : ''}{formatMoney(Math.abs(x.net))}
                        </b>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
            {tab === 'spese' && (
              <div className="card divide-y divide-line/50 overflow-hidden">
                {db.transactions.filter((x) => x.type === 'expense').length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted">{t('Nessuna spesa')}</p>
                ) : (
                  db.transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{tx.title}</p>
                        <p className="truncate text-xs text-muted">
                          {tx.type === 'transfer'
                            ? t('Pagamento tra persone')
                            : tx.paidBy
                              ? t('Pagata da {name} · divisa tra {n}', { name: nameOf(tx.paidBy), n: tx.participants.length })
                              : t('Pagata da più persone · divisa tra {n}', { n: tx.participants.length })}
                        </p>
                      </div>
                      <b className={`shrink-0 tabular-nums ${tx.type === 'transfer' ? 'text-trf' : 'text-exp'}`}>{formatMoney(tx.amount)}</b>
                    </div>
                  ))
                )}
              </div>
            )}
            {tab === 'statistiche' && <GroupStats db={db} />}
          </div>
        </>
      ) : null}
      {infoOpen && (
        <Sheet open onClose={() => setInfoOpen(false)} title={t('Info sull’app')}>
          <AppInfoContent hideTour />
        </Sheet>
      )}
    </div>
  )
}
