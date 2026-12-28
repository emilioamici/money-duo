import { useMemo, useState } from 'react'
import type { Account, AccountGroup } from '../types'
import { useApp } from '../store/AppProvider'
import { centsToInput, parseAmount } from '../lib/format'
import { nowIso, uid } from '../lib/ids'
import { accountInUse, deleteAccount, nextOrder, saveAccount, saveTransaction } from '../lib/mutations'
import { accountBalances, sortedAccounts, visibleTo } from '../lib/calc'
import { Field, MemberChips, Sheet, Toggle } from './ui'
import { AccountIconPicker } from './AccountBadge'
import { AccountField } from './formParts'
import { ask } from './dialogs'
import { vouchersLabel } from '../lib/vouchers'
import { t } from '../i18n'

export const GROUP_LABEL: Record<AccountGroup, string> = {
  cash: 'Contanti', bank: 'Conto corrente', card: 'Carta', voucher: 'Buoni pasto', credit: 'Carta di credito', savings: 'Risparmi', investment: 'Investimenti', other: 'Altro',
}

export function AccountForm({ account, onClose }: { account?: Account; onClose: () => void }) {
  const { db, commit, me } = useApp()
  const [name, setName] = useState(account?.name ?? '')
  const [group, setGroup] = useState<AccountGroup>(account?.group ?? 'bank')
  const [everyone, setEveryone] = useState(account ? account.members.length === 0 : false)
  const [ids, setIds] = useState<string[]>(account ? account.members : me ? [me.id] : [])
  // «Modifica saldo attuale»: si scrive il saldo reale e l'app registra la differenza come «Rettifica saldo»
  const currentBalance = useMemo(() => (account ? accountBalances(db)[account.id] ?? 0 : 0), [db, account])
  const [balance, setBalance] = useState(account ? centsToInput(currentBalance) : '')
  const [look, setLook] = useState<{ logo?: string; color?: string; icon?: string }>({ logo: account?.logo, color: account?.color, icon: account?.icon })
  const [exclude, setExclude] = useState(account?.excludeFromTotal ?? false)
  const [hidden, setHidden] = useState(account?.hidden ?? false)
  const [split, setSplit] = useState(account?.splitAccount ?? false)
  const [payments, setPayments] = useState(account?.forPayments ?? false)
  const [settleFrom, setSettleFrom] = useState<string[]>(account?.settleFrom ?? [])
  // «Buoni pasto»: il taglio di un buono
  const [voucher, setVoucher] = useState(account?.voucherValue ? centsToInput(account.voucherValue) : '')
  const unit = group === 'voucher' ? parseAmount(voucher) : null
  const vouchers = unit && unit > 0 ? Math.floor((parseAmount(balance) ?? 0) / unit) : 0
  const [error, setError] = useState('')
  const used = account ? accountInUse(db, account.id) : false

  const save = () => {
    if (!name.trim()) return setError(t('Inserisci un nome.'))
    if (!everyone && ids.length === 0) return setError(t('Scegli almeno un membro oppure «Tutta la famiglia».'))
    if (group === 'voucher' && (!unit || unit <= 0)) return setError(t('Inserisci il taglio dei buoni pasto.'))
    const target = balance.trim() ? parseAmount(balance) : currentBalance
    if (target === null) return setError(t('Saldo non valido.'))
    const isSplit = split && !everyone && ids.length === 1
    const diff = isSplit ? 0 : target - currentBalance
    const now = nowIso()
    const accId = account?.id ?? uid()
    commit((d) => {
      const withAcc = saveAccount(d, {
      id: accId, name: name.trim(), group, members: everyone ? [] : ids, initialBalance: account?.initialBalance ?? 0, excludeFromTotal: exclude, splitAccount: split && !everyone && ids.length === 1, ...(payments ? { forPayments: true } : {}), ...(unit ? { voucherValue: unit } : {}), ...(look.logo ? { logo: look.logo } : { ...(look.color ? { color: look.color } : {}), ...(look.icon ? { icon: look.icon } : {}) }), ...(group === 'credit' && settleFrom.length ? { settleFrom } : {}), hidden,
      order: account?.order ?? nextOrder(d.accounts), by: me?.id ?? null, createdAt: account?.createdAt ?? now, updatedAt: now,
      })
      if (diff === 0) return withAcc
      const owner = !everyone && ids.length === 1 ? ids[0] : null
      return saveTransaction(withAcc, {
        id: uid(), type: diff > 0 ? 'income' : 'expense', amount: Math.abs(diff), date: now, accountId: accId, toAccountId: null, categoryId: null,
        title: t('Rettifica saldo'), note: '', paidBy: owner, participants: [], splitMode: 'equal', splitValues: null, payments: null, tags: [], adjustment: true,
        by: me?.id ?? null, createdAt: now, updatedAt: now,
      })
    })
    onClose()
  }

  const remove = async () => {
    if (account && (await ask({ title: t('Eliminare il conto?'), message: t('Il conto non ha storico, quindi può essere eliminato.'), ok: t('Elimina'), danger: true }))) {
      commit((d) => deleteAccount(d, account.id))
      onClose()
    }
  }

  return (
    <Sheet open onClose={onClose} title={account ? t('Modifica conto') : t('Nuovo conto')} onSave={save} footer={
      account && !used ? <button className="btn-danger w-full" onClick={remove}>{t('Elimina')}</button> : undefined
    }>
      <Field label={t('Nome')}><input className="input" autoFocus={!account} placeholder={t('Es. Conto corrente')} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <AccountIconPicker name={name} group={group} {...look} onChange={setLook} />
      <Field label={t('Gruppo / tipologia')}>
        <select className="input" value={group} onChange={(e) => { const g = e.target.value as AccountGroup; setGroup(g); if (!account && g === 'investment') setExclude(true) }}>
          {Object.entries(GROUP_LABEL).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
        </select>
      </Field>
      {group === 'voucher' && (
        <Field label={t('Taglio del buono')} hint={t('Il valore di un buono: su questo conto si usano solo importi multipli del taglio.')}>
          <input className="input" inputMode="decimal" data-testid="voucher-value" placeholder={t('Es. 8,00')} value={voucher} onChange={(e) => { setVoucher(e.target.value); setError('') }} />
        </Field>
      )}
      <Field label={t('Condiviso con')} hint={t('Un solo membro = conto personale. Chi non è selezionato non lo vede nell\'app (il file su Drive resta però leggibile da tutta la famiglia).')}>
        <div className="mb-2"><Toggle checked={everyone} onChange={setEveryone} label={t('Tutta la famiglia')} hint={t('Include anche i membri che verranno aggiunti in futuro')} /></div>
        {!everyone && <MemberChips multi value={ids} onChange={setIds} includeIds={account?.members ?? []} />}
      </Field>
      {group === 'credit' && (
        <Field label={t('Conto da cui pareggiare')} hint={t('Il conto da cui versare per saldare la carta: toccando «Pareggia» lo trovi già scelto.')}>
          <AccountField testId="settle-from" className="input" ariaLabel={t('Conto da cui pareggiare')}
            value={settleFrom[0] ?? ''} onChange={(id) => setSettleFrom(id ? [id] : [])} nameOf={(id) => (id ? db.members.find((m) => m.id === id)?.name ?? t('Ex membro') : t('Conto condiviso'))}
            emptyLabel={t('Nessuno')}
            accounts={sortedAccounts(db).filter((a) => a.id !== account?.id && a.group !== 'credit' && a.group !== 'voucher' && !a.splitAccount && (settleFrom.includes(a.id) || (!a.hidden && visibleTo(db, a, me?.id ?? null))))} />
        </Field>
      )}
      {!(split && !everyone && ids.length === 1) && (
        <Field label={account ? t('Modifica saldo attuale') : t('Saldo attuale (opzionale)')} hint={t('Scrivi il saldo reale del conto: l\'app registra la differenza come «Rettifica saldo» (non conta nelle statistiche).')}>
          <input className="input" inputMode="decimal" data-testid="account-balance" placeholder={t('0,00')} value={balance} onChange={(e) => setBalance(e.target.value)} />
          {unit && vouchers > 0 ? <p className="mt-1 text-xs font-semibold text-muted" data-testid="voucher-count">{vouchersLabel(vouchers, unit)}</p> : null}
        </Field>
      )}
      <div className="form-list mb-4">
      {!everyone && ids.length === 1 && (
        <Toggle checked={split} onChange={setSplit} label={t('Conto Split')} hint={t('Il conto che si usa per dividere le spese: uno solo per persona, preselezionato quando paghi uno split. Il suo saldo è sempre zero, qualunque spesa ci finisca.')} />
      )}
      <Toggle checked={payments} onChange={setPayments} label={t('Disponibile per i pagamenti')} hint={t('Nelle nuove uscite compaiono solo i conti segnati così. Se non ne segni nessuno, compaiono tutti.')} />
      <Toggle checked={exclude} onChange={setExclude} label={t('Escludi dal totale liquidità')} hint={t('Per investimenti o fondi vincolati')} />
      <Toggle checked={hidden} onChange={setHidden} label={t('Nascondi conto')} hint={t('Lo storico resta salvato; riattivabile da Conti → Mostra nascosti')} />
      </div>
      {used && account && <p className="text-xs text-muted">{t('Il conto ha transazioni collegate: non può essere eliminato, ma solo nascosto.')}</p>}
      {error && <p className="mt-2 text-sm font-medium text-exp">{error}</p>}
    </Sheet>
  )
}
