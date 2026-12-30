import { useMemo, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { createQuickGroupDb, debtsOf, totalSpent } from '../../groups/model'
import { createQuickGroup } from '../../groups/sync'
import { engine } from '../../sync/engine'
import { formatMoney, parseAmount } from '../../lib/format'
import { Field, Sheet } from '../ui'
import { t } from '../../i18n'

interface Row {
  key: number
  name: string
  paid: string
}

let seq = 1
const mkRow = (name = '', paid = ''): Row => ({ key: seq++, name, paid })

/** Foglio per creare un «gruppo split rapido»: senza invitare nessuno, si inseriscono i nomi e quanto hanno pagato. */
export function QuickSplitSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string, shared: boolean) => void }) {
  const defaultOwner = engine.getSnapshot().name || engine.getSnapshot().email?.split('@')[0] || ''
  const [groupName, setGroupName] = useState('')
  const [rows, setRows] = useState<Row[]>(() => [mkRow(defaultOwner, ''), mkRow('', '')])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const parsedEntries = useMemo(
    () => rows.map((r) => ({ name: r.name.trim(), paid: Math.max(0, parseAmount(r.paid) ?? 0) })).filter((e) => e.name.length > 0),
    [rows],
  )
  const total = parsedEntries.reduce((s, e) => s + e.paid, 0)
  const perPerson = parsedEntries.length > 0 ? Math.round(total / parsedEntries.length) : 0

  const previewDebts = useMemo(() => {
    if (parsedEntries.length < 2 || total <= 0) return []
    const db = createQuickGroupDb(groupName || t('Split rapido'), { name: parsedEntries[0].name, email: 'preview@local' }, parsedEntries)
    return debtsOf(db).map((d) => ({
      from: db.members.find((m) => m.id === d.debtor)?.name ?? '?',
      to: db.members.find((m) => m.id === d.creditor)?.name ?? '?',
      amount: d.amount,
    }))
  }, [parsedEntries, total, groupName])

  const updateRow = (key: number, patch: Partial<Row>) => {
    setRows((cur) => cur.map((r) => (r.key === key ? { ...r, ...patch } : r)))
    setErr('')
  }
  const addRow = () => setRows((cur) => [...cur, mkRow('', '')])
  const removeRow = (key: number) => setRows((cur) => (cur.length > 2 ? cur.filter((r) => r.key !== key) : cur))

  const submit = async () => {
    if (parsedEntries.length < 2) {
      setErr(t('Inserisci almeno 2 persone con un nome.'))
      return
    }
    if (total <= 0) {
      setErr(t('Inserisci almeno un importo maggiore di zero.'))
      return
    }
    setBusy(true)
    setErr('')
    try {
      const { id, shared } = await createQuickGroup(groupName.trim() || t('Split rapido'), parsedEntries)
      onCreated(id, shared)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={t('Gruppo split rapido')}
      footer={
        <button className="btn-primary w-full" data-testid="quick-split-create" disabled={busy} onClick={() => void submit()}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : null}
          {t('Crea e genera link')}
        </button>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-muted">
          {t('Inserisci i nomi delle persone e quanto hanno pagato. Chiunque abbia il link potrà vedere i conti; solo tu potrai modificarli.')}
        </p>

        <Field label={t('Nome del gruppo')}>
          <input
            className="input"
            autoFocus={!defaultOwner}
            data-testid="quick-split-name"
            placeholder={t('Es. Cena di sabato')}
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
        </Field>

        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 text-xs font-bold text-muted">
            <span>{t('Persone e importi pagati')}</span>
            <span>€</span>
          </div>
          {rows.map((r, i) => (
            <div key={r.key} className="flex items-center gap-2" data-testid="quick-split-row">
              <input
                className="input min-w-0 flex-1"
                data-testid="quick-split-person-name"
                placeholder={t('Persona {n}', { n: i + 1 })}
                value={r.name}
                onChange={(e) => updateRow(r.key, { name: e.target.value })}
              />
              <input
                className="input w-28 shrink-0 text-right tabular-nums"
                inputMode="decimal"
                data-testid="quick-split-person-paid"
                placeholder="0,00"
                value={r.paid}
                onChange={(e) => updateRow(r.key, { paid: e.target.value })}
              />
              {rows.length > 2 && (
                <button
                  type="button"
                  className="icon-btn shrink-0 text-muted"
                  aria-label={t('Rimuovi persona')}
                  onClick={() => removeRow(r.key)}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
          <button type="button" className="btn-soft w-full" data-testid="quick-split-add" onClick={addRow}>
            <Plus size={16} />{t('Aggiungi persona')}
          </button>
        </div>

        {total > 0 && parsedEntries.length >= 2 && (
          <div className="card space-y-2 p-3.5 text-sm" data-testid="quick-split-preview">
            <div className="flex justify-between">
              <span className="text-muted">{t('Totale')}</span>
              <b className="tabular-nums">{formatMoney(totalSpent(createQuickGroupDb(groupName || t('Split rapido'), { name: parsedEntries[0].name, email: 'preview@local' }, parsedEntries)))}</b>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">{t('Quota a testa')}</span>
              <b className="tabular-nums">{formatMoney(perPerson)}</b>
            </div>
            {previewDebts.length > 0 && (
              <ul className="space-y-1 border-t border-line/60 pt-2 text-xs">
                {previewDebts.map((d, idx) => (
                  <li key={idx} className="flex justify-between gap-2">
                    <span>{t('{a} deve a {b}', { a: d.from, b: d.to })}</span>
                    <b className="tabular-nums text-exp">{formatMoney(d.amount)}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {err && <p className="text-sm font-medium text-exp" data-testid="quick-split-err">{err}</p>}
      </div>
    </Sheet>
  )
}
