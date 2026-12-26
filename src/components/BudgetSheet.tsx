import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useApp } from '../store/AppProvider'
import { topCategories } from '../lib/calc'
import { deleteBudget, saveBudget } from '../lib/mutations'
import { centsToInput, formatMoney, parseAmount } from '../lib/format'
import { nowIso } from '../lib/ids'
import { CatBubble, Field, Sheet } from './ui'
import { t } from '../i18n'

/** Foglio per impostare o modificare il budget mensile globale e quelli per categoria principale di spesa. */
export function BudgetSheet({ onClose }: { onClose: () => void }) {
  const { db, commit } = useApp()
  const cats = topCategories(db, 'expense')
  const budgets = db.budgets ?? []
  const [target, setTarget] = useState<string>('global')
  const existing = budgets.find((b) => (target === 'global' ? b.categoryId === null : b.categoryId === target))
  const [value, setValue] = useState(() => (existing ? centsToInput(existing.amount) : ''))
  const [error, setError] = useState('')

  const pickTarget = (next: string) => {
    setTarget(next)
    const found = budgets.find((b) => (next === 'global' ? b.categoryId === null : b.categoryId === next))
    setValue(found ? centsToInput(found.amount) : '')
    setError('')
  }

  const save = () => {
    const cents = parseAmount(value)
    if (!cents || cents <= 0) {
      setError(t('Inserisci un importo maggiore di zero.'))
      return
    }
    const categoryId = target === 'global' ? null : target
    const id = categoryId ? `budget-${categoryId}` : 'budget-global'
    commit((d) => saveBudget(d, { id, categoryId, amount: cents, updatedAt: nowIso() }))
    setValue('')
    setError('')
    onClose()
  }

  const remove = (id: string) => {
    commit((d) => deleteBudget(d, id))
    if ((target === 'global' && id === 'budget-global') || id === `budget-${target}`) setValue('')
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={t('Budget mensili')}
      footer={
        <button className="btn-primary w-full" data-testid="budget-save" onClick={save}>
          {t('Salva budget')}
        </button>
      }
    >
      <div className="space-y-4">
        <Field label={t('Categoria')}>
          <select
            className="input"
            data-testid="budget-target"
            value={target}
            onChange={(e) => pickTarget(e.target.value)}
          >
            <option value="global">{t('Totale mensile (tutte le spese)')}</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('Tetto mensile')} hint={t('Nella vista annuale il tetto viene moltiplicato per 12.')}>
          <input
            className="input"
            inputMode="decimal"
            data-testid="budget-amount"
            placeholder="0,00"
            value={value}
            onChange={(e) => { setValue(e.target.value); setError('') }}
          />
        </Field>
        {error && <p className="text-sm font-medium text-exp">{error}</p>}

        {budgets.length > 0 && (
          <div className="border-t border-line/60 pt-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">{t('Budget attivi')}</p>
            <ul className="divide-y divide-line/50">
              {budgets.map((b) => {
                const cat = b.categoryId ? db.categories.find((c) => c.id === b.categoryId) : null
                return (
                  <li key={b.id} className="flex items-center gap-3 py-2 text-sm">
                    <CatBubble icon={cat?.icon ?? '🎯'} color={cat?.color ?? '#6366f1'} size={32} />
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => pickTarget(b.categoryId ?? 'global')}
                    >
                      <span className="block truncate font-semibold">{cat?.name ?? t('Totale mensile')}</span>
                      <span className="block text-xs text-muted tabular-nums">{t('{amount} al mese', { amount: formatMoney(b.amount) })}</span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn text-muted"
                      aria-label={t('Rimuovi budget')}
                      data-testid="budget-delete"
                      onClick={() => remove(b.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </Sheet>
  )
}
