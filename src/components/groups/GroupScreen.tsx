import { useMemo, useState, type ReactNode } from 'react'
import { Archive, ArrowLeft, BarChart3, Camera, Check, Cloud, CloudAlert, CloudOff, Eye, History, Loader2, LogOut, MessageCircle, Pencil, Plus, Settings as GearIcon, Settings2, Share2, Trash2, UserPlus, Users, Wallet } from 'lucide-react'
import type { Db, Member, Transaction } from '../../types'
import { dayKey, dayParts, formatMoney, parseAmount, centsToInput } from '../../lib/format'
import { engine } from '../../sync/engine'
import * as drive from '../../sync/drive'
import { ensureRegistered, retireOldCodes } from '../../sync/bridge'
import { quickSplitLink } from '../../sync/invite'
import { useAppIfAny } from '../../store/AppProvider'
import { forgetGroupSync, useGroup, type GroupStatus } from '../../groups/sync'
import { shrinkToGroupIcon } from '../../lib/groupIcon'
import { getGroups, markLeft, removeGroup, updateGroup } from '../../groups/registry'
import { addPerson, buildSettlement, withLog, canDeleteGroup, dateRangeLabel, debtsOf, isClosed, memberByEmail, removePerson, renamePerson, totalSpent, totalsOf } from '../../groups/model'
import { GroupExpenseForm } from './GroupExpenseForm'
import { GroupHistory } from './GroupHistory'
import { GroupStats } from './GroupStats'
import { GroupSummary } from './GroupSummary'
import { groupCategory } from '../../groups/categories'
import { parsePaypalHandle, paypalPageUrl } from '../../lib/paypal'
import { nowIso, uid } from '../../lib/ids'
import { SwipeRow } from '../SwipeRow'
import { Accordion, Field, GroupAvatar, MemberAvatar, Segmented, Sheet, Toggle } from '../ui'
import { ask } from '../dialogs'
import { showUndo } from '../UndoToast'
import { locale, t } from '../../i18n'

type Tab = 'spese' | 'saldi' | 'statistiche' | 'impostazioni'

const STATUS: Record<GroupStatus, { icon: ReactNode; label: string; cls: string }> = {
  loading: { icon: <Loader2 size={14} className="animate-spin" />, label: 'Apro…', cls: 'text-muted' },
  syncing: { icon: <Loader2 size={14} className="animate-spin" />, label: 'Sync…', cls: 'text-brand' },
  synced: { icon: <Cloud size={14} />, label: 'Sincronizzato', cls: 'text-inc' },
  pending: { icon: <Cloud size={14} />, label: 'Da inviare', cls: 'text-brand' },
  offline: { icon: <CloudOff size={14} />, label: 'Offline', cls: 'text-muted' },
  auth: { icon: <CloudAlert size={14} />, label: 'Riconnetti', cls: 'text-exp' },
  error: { icon: <CloudAlert size={14} />, label: 'Errore', cls: 'text-exp' },
}

/** Un gruppo: spese, saldi tra le persone e persone. */
export function GroupScreen({ id, onBack, embedded = false, initialShareMsg }: { id: string; onBack: () => void; /** dentro l'app con la barra delle schede in basso: il pulsante «Aggiungi spesa» sta sopra la barra */ embedded?: boolean; initialShareMsg?: string }) {
  const { state, commit: rawCommit, syncNow, me } = useGroup(id)
  // ogni modifica alle spese finisce anche nella cronologia del gruppo (chi, cosa, quando)
  const commit = (fn: (d: Db) => Db) => rawCommit((d) => withLog(d, fn(d), me?.id ?? null))
  const [tab, setTab] = useState<Tab>('spese')
  const [form, setForm] = useState<{ tx?: Transaction } | null>(null)
  const [copied, setCopied] = useState(false)
  const db = state.db
  const st = STATUS[state.status]
  const closed = db ? isClosed(db) : false
  const readOnly = !!state.readOnly
  const canEdit = !!me && !readOnly
  const copyQuickLink = async () => {
    const link = quickSplitLink(id)
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { window.prompt(t('Copia link'), link) }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      {/* riga in alto: indietro, a destra condivisione link, impostazioni (ingranaggio) e stato della sincronizzazione; il titolo sta sotto, su tutta la larghezza, così si legge per intero */}
      <div className="top-app-bar flex items-center gap-2 px-4 pb-2 pt-safe">
        <button className="tool-btn" aria-label={t('Torna ai gruppi')} data-testid="group-back" onClick={onBack}><ArrowLeft size={22} /></button>
        <span className="flex-1" />
        <button className={`tool-btn ${copied ? 'text-inc' : ''}`} aria-label={copied ? t('Copiato') : t('Copia link')} title={t('Link sola lettura per chiunque')} data-testid="quick-copy-link" onClick={() => void copyQuickLink()}>{copied ? <Check size={20} /> : <Share2 size={20} />}</button>
        <button className={`tool-btn ${tab === 'impostazioni' ? 'pill-on' : ''}`} aria-label={t('Impostazioni')} aria-pressed={tab === 'impostazioni'} data-testid="seg-impostazioni" onClick={() => setTab(tab === 'impostazioni' ? 'spese' : 'impostazioni')}><GearIcon size={22} /></button>
        <button className={`flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold ${st.cls}`} onClick={syncNow}>{st.icon}{t(st.label)}</button>
      </div>
      <div className="px-4 pb-3 pt-2">
        <div className="flex items-center gap-3">
          {db && <GroupAvatar name={db.family.name} icon={db.group?.icon} size={48} />}
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-headline-small font-semibold" data-testid="group-title">{db?.family.name ?? '…'}</h1>
            {db && dateRangeLabel(db.group?.startsAt, db.group?.endsAt, locale()) && <p className="text-sm text-muted" data-testid="group-dates">{dateRangeLabel(db.group?.startsAt, db.group?.endsAt, locale())}</p>}
          </div>
        </div>
        {copied && <p className="mt-2 rounded-xl bg-inc/15 px-3 py-1.5 text-xs font-medium text-inc" data-testid="quick-copy-toast">{t('Copiato')}</p>}
        {initialShareMsg && <p className="mt-2 rounded-xl bg-warn/15 p-2.5 text-xs text-warn">{initialShareMsg}</p>}
      </div>
      {/* Spese, Saldi e Statistiche: selettore a segmenti con la «lente» di vetro (Impostazioni si apre dall'ingranaggio) */}
      <div className="px-4">
        <Segmented<'spese' | 'saldi' | 'statistiche'> value={tab as 'spese' | 'saldi' | 'statistiche'} onChange={setTab} options={[{ value: 'spese', label: t('Spese') }, { value: 'saldi', label: t('Saldi') }, { value: 'statistiche', label: t('Statistiche') }]} />
      </div>

      <div className={`flex-1 space-y-3 px-4 pt-3 ${embedded ? 'pb-48' : 'pb-32'}`}>
        {state.status === 'auth' && (
          <div className="rounded-xl bg-warn/15 p-3 text-sm text-warn">
            <p>{state.error ?? t('Per sincronizzare accedi di nuovo con Google.')}</p>
            <button className="btn-soft mt-2 !text-xs" data-testid="group-login" onClick={() => void engine.signIn()}>{t('Accedi con Google')}</button>
          </div>
        )}
        {state.status === 'error' && state.error && <p className="rounded-xl bg-exp/10 p-3 text-sm text-exp" data-testid="group-error">{state.error}</p>}
        {readOnly && <p className="flex items-center gap-1.5 rounded-xl bg-line/40 p-3 text-sm text-muted" data-testid="group-readonly"><Eye size={16} className="shrink-0" />{t('Gruppo condiviso in sola lettura: solo chi l\'ha creato può modificarlo.')}</p>}
        {closed && <p className="rounded-xl bg-line/40 p-3 text-sm text-muted" data-testid="group-closed">{t('Gruppo chiuso: resta leggibile ma non si aggiungono più spese.')}</p>}
        {!db && state.status !== 'error' && state.status !== 'auth' && <div className="flex justify-center py-10 text-muted"><Loader2 className="animate-spin" /></div>}

        {db && tab === 'spese' && <Expenses db={db} me={me} onOpen={(tx) => { if (canEdit) setForm({ tx }) }} onDelete={canEdit ? (tx) => {
          commit((d) => ({ ...d, transactions: d.transactions.filter((x) => x.id !== tx.id), deleted: { ...d.deleted, [tx.id]: new Date().toISOString() } }))
          showUndo(tx.type === 'transfer' ? t('Pagamento eliminato') : t('Spesa eliminata'), () => {
            commit((d) => {
              const { [tx.id]: _drop, ...rest } = d.deleted
              const restored = { ...tx, updatedAt: new Date().toISOString() }
              return { ...d, transactions: [...d.transactions.filter((x) => x.id !== tx.id), restored], deleted: rest }
            })
          })
        } : undefined} />}
        {db && tab === 'saldi' && <Balances db={db} me={me} owner={state.canShare} closed={closed || readOnly} commit={commit} />}
        {db && tab === 'statistiche' && <GroupStats db={db} />}
        {db && tab === 'impostazioni' && <Settings id={id} db={db} me={me} owner={state.canShare} commit={commit} onGone={onBack} />}
      </div>

      {db && canEdit && tab !== 'impostazioni' && tab !== 'statistiche' && !closed && (
        <div className={`fixed inset-x-0 z-30 mx-auto max-w-lg px-4 ${embedded ? 'bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:bottom-6' : 'bottom-0 pb-6'}`}>
          <button className="btn-primary w-full !py-3.5" data-testid="gx-add" onClick={() => setForm({})}><Plus size={20} />{t('Aggiungi spesa')}</button>
        </div>
      )}
      {db && canEdit && form && (
        <GroupExpenseForm onComment={form.tx ? (text) => commit((d) => ({ ...d, group: { ...d.group, comments: [...(d.group?.comments ?? []), { id: uid(), tx: form.tx!.id, by: me.id, at: nowIso(), text }] } })) : undefined}
          onDeleteComment={(cid) => commit((d) => ({ ...d, group: { ...d.group, comments: (d.group?.comments ?? []).filter((c) => c.id !== cid) }, deleted: { ...d.deleted, [cid]: nowIso() } }))} groupId={id} groupName={db.family.name} db={db} me={me} tx={form.tx} onClose={() => setForm(null)}
          onSave={(tx) => commit((d) => ({ ...d, transactions: d.transactions.some((x) => x.id === tx.id) ? d.transactions.map((x) => (x.id === tx.id ? tx : x)) : [...d.transactions, tx] }))}
          onDelete={form.tx ? () => commit((d) => ({ ...d, transactions: d.transactions.filter((x) => x.id !== form.tx!.id), deleted: { ...d.deleted, [form.tx!.id]: new Date().toISOString() } })) : undefined} />
      )}
    </div>
  )
}

const nameIn = (db: Db, id: string | null | undefined): string => db.members.find((m) => m.id === id)?.name ?? '?'

function Expenses({ db, me, onOpen, onDelete }: { db: Db; me: Member | null; onOpen: (tx: Transaction) => void; /** assente se non posso modificare (nessuna persona di questo account nel gruppo) */ onDelete?: (tx: Transaction) => void }) {
  const remove = (tx: Transaction) => {
    if (onDelete) onDelete(tx)
  }
  const days = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    for (const tx of [...db.transactions].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.createdAt < b.createdAt ? 1 : -1))) {
      const k = dayKey(tx.date); const l = map.get(k); if (l) l.push(tx); else map.set(k, [tx])
    }
    return [...map.entries()]
  }, [db.transactions])
  if (!days.length) return <div className="card p-6 text-center" data-testid="gx-empty"><p className="font-bold">{t('Nessuna spesa')}</p><p className="mt-1 text-sm text-muted">{t('Aggiungi la prima spesa: scegli chi ha pagato e con chi dividerla.')}</p></div>
  return (
    <>
      {days.map(([k, list]) => {
        const p = dayParts(k)
        return (
          <section key={k} className="card overflow-hidden">
            <header className="flex items-center gap-2 border-b border-line/60 bg-line/20 px-4 py-1.5"><span className="text-xl font-bold leading-none tabular-nums">{p.day}</span><span className="rounded bg-line px-1.5 py-0.5 text-[11px] font-semibold leading-none text-muted">{p.weekday}</span><span className="text-[11px] text-muted">{p.monthYear}</span></header>
            <ul className="divide-y divide-line/50">
              {list.map((tx) => {
                const settle = tx.type === 'transfer'
                const from = settle ? db.accounts.find((a) => a.id === tx.accountId)?.members[0] : tx.paidBy
                const to = settle ? db.accounts.find((a) => a.id === tx.toAccountId)?.members[0] : null
                const mine = me && tx.type === 'expense' && tx.participants.includes(me.id)
                const cat = groupCategory(tx.categoryId)
                const ncom = (db.group?.comments ?? []).filter((c) => c.tx === tx.id).length
                return (
                  <li key={tx.id}>
                    <SwipeRow testId="gx-row" onTap={() => onOpen(tx)} buttonClass="flex w-full items-center gap-3 px-4 py-2.5 text-left" actions={onDelete ? [
                      { label: 'Modifica', ariaLabel: 'Modifica spesa', icon: <Pencil size={18} />, className: 'bg-brand', onClick: () => onOpen(tx) },
                      { label: 'Elimina', ariaLabel: 'Elimina spesa', icon: <Trash2 size={18} />, className: 'bg-exp', onClick: () => void remove(tx) },
                    ] : []}>
                      {cat && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand" data-testid="gx-row-cat" title={cat.label()}><cat.icon size={17} /></span>}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 truncate text-[15px] font-semibold"><span className="truncate">{settle ? t('{a} ha pagato {b}', { a: nameIn(db, from), b: nameIn(db, to) }) : tx.title}</span>{tx.receipt && <Camera size={13} className="shrink-0 text-muted" aria-label={t('Con scontrino')} data-testid="gx-row-receipt" />}{ncom > 0 && <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-normal text-muted" data-testid="gx-row-comments"><MessageCircle size={12} />{ncom}</span>}</span>
                        <span className="block truncate text-xs text-muted">{settle ? t('Pagamento tra persone') : tx.paidBy ? t('Pagata da {name} · divisa tra {n}', { name: nameIn(db, tx.paidBy), n: tx.participants.length }) : t('Pagata da più persone · divisa tra {n}', { n: tx.participants.length })}{mine ? '' : ''}</span>
                      </span>
                      <span className={`text-[15px] font-semibold tabular-nums ${settle ? 'text-trf' : 'text-exp'}`}>{formatMoney(tx.amount)}</span>
                    </SwipeRow>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}

function Balances({ db, me, owner, closed, commit }: { db: Db; me: Member | null; /** solo il creatore del gruppo può cambiare «Semplifica debiti» */ owner: boolean; closed: boolean; commit: (fn: (d: Db) => Db) => void }) {
  const debts = debtsOf(db)
  const totals = totalsOf(db).filter((x) => db.members.find((m) => m.id === x.member)?.active || x.paid || x.share)
  const mine = me ? totals.find((x) => x.member === me.id) : undefined
  const [settle, setSettle] = useState<{ from: string; to: string; amount: number } | null>(null)
  const [summary, setSummary] = useState(false)
  return (
    <>
      <div className="card p-4" data-testid="gx-summary">
        <div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold text-muted">{t('Totale speso dal gruppo')}</p><button className="btn-soft !px-2.5 !py-1 !text-xs" data-testid="gx-open-summary" onClick={() => setSummary(true)}><BarChart3 size={14} />{t('Riepilogo')}</button></div>
        <p className="font-rounded text-3xl font-extrabold tabular-nums" data-testid="gx-total">{formatMoney(totalSpent(db))}</p>
        {mine && <p className={`mt-1 text-sm font-semibold ${mine.net > 0 ? 'text-inc' : mine.net < 0 ? 'text-exp' : 'text-muted'}`} data-testid="gx-mine">{mine.net > 0 ? t('Ti devono {amount} in totale', { amount: formatMoney(mine.net) }) : mine.net < 0 ? t('Devi {amount} in totale', { amount: formatMoney(-mine.net) }) : t('Sei in pari')}</p>}
      </div>
      <div className="card p-4">
        <h2 className="mb-2 text-sm font-bold">{t('Chi deve a chi')}</h2>
        {owner ? (
          <Toggle testId="gx-simplify" checked={!!db.group?.simplify} label={t('Semplifica debiti')} hint={t('Meno pagamenti: se Anna deve 10 a Luca e Luca deve 10 a Marco, Anna paga Marco e Luca è a posto.')}
            onChange={(v) => commit((d) => ({ ...d, group: { ...d.group, simplify: v ? true : undefined } }))} />
        ) : db.group?.simplify ? (
          <p className="mb-3 rounded-xl bg-bg p-3 text-xs text-muted" data-testid="gx-simplify-note">{t('Debiti semplificati dal creatore del gruppo: i pagamenti sono ridotti al minimo.')}</p>
        ) : null}
        {debts.length === 0 ? <p className="text-sm text-muted" data-testid="gx-nodebts">{t('Siete tutti in pari')}</p> : (
          <ul className="space-y-2" data-testid="gx-debts">
            {debts.map((d) => (
              <li key={d.debtor + d.creditor} className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2 text-sm" data-testid="gx-debt">
                <span>{t('{a} deve a {b}', { a: nameIn(db, d.debtor), b: nameIn(db, d.creditor) })}</span>
                <span className="flex items-center gap-2"><b className="tabular-nums">{formatMoney(d.amount)}</b>{!closed && <button className="btn-soft !px-2.5 !py-1 !text-xs" data-testid="gx-settle" onClick={() => setSettle({ from: d.debtor, to: d.creditor, amount: d.amount })}>{me?.id === d.debtor ? t('Paga') : t('Segna pagato')}</button>}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="card p-4">
        <h2 className="mb-2 text-sm font-bold">{t('Per persona')}</h2>
        <ul className="divide-y divide-line/60">
          {totals.map((x) => (
            <li key={x.member} className="flex items-center gap-3 py-2 text-sm" data-testid="gx-person-total">
              <MemberAvatar name={nameIn(db, x.member)} color={db.members.find((m) => m.id === x.member)?.color ?? '#999'} size={28} />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{nameIn(db, x.member)}</span><span className="block text-xs text-muted">{t('Ha pagato {paid} · quota {share}', { paid: formatMoney(x.paid), share: formatMoney(x.share) })}</span></span>
              <b className={`tabular-nums ${x.net > 0 ? 'text-inc' : x.net < 0 ? 'text-exp' : 'text-muted'}`}>{x.net > 0 ? '+' : x.net < 0 ? '−' : ''}{formatMoney(Math.abs(x.net))}</b>
            </li>
          ))}
        </ul>
      </div>
      {summary && <GroupSummary db={db} onClose={() => setSummary(false)} />}
      {settle && <SettleSheet db={db} from={settle.from} to={settle.to} amount={settle.amount} by={me?.id ?? null} commit={commit} onClose={() => setSettle(null)} />}
    </>
  )
}

function SettleSheet({ db, from, to, amount, by, commit, onClose }: { db: Db; from: string; to: string; amount: number; by: string | null; commit: (fn: (d: Db) => Db) => void; onClose: () => void }) {
  const [value, setValue] = useState(centsToInput(amount))
  const [error, setError] = useState('')
  const handle = db.members.find((m) => m.id === to)?.paypal
  const cents = parseAmount(value)
  const save = () => {
    const c = parseAmount(value)
    if (!c || c <= 0) return setError(t('Inserisci un importo maggiore di zero.'))
    commit((d) => ({ ...d, transactions: [...d.transactions, buildSettlement(from, to, c, by)] }))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('Segna pagato')} footer={<button className="btn-primary w-full" data-testid="gx-settle-save" onClick={save}>{t('Conferma')}</button>}>
      <p className="mb-3 text-sm">{t('{a} ha pagato {b}:', { a: nameIn(db, from), b: nameIn(db, to) })}</p>
      {handle && by === from && cents && cents > 0 && (
        <a className="btn-soft mb-3 flex w-full" data-testid="gx-paypal" href={paypalPageUrl(handle, cents)} target="_blank" rel="noopener"><Wallet size={16} />{t('Paga {name} con PayPal', { name: nameIn(db, to) })}</a>
      )}
      {handle && by === from && <p className="mb-3 text-xs text-muted">{t('Dopo aver pagato torna qui e tocca «Conferma» per segnare il pagamento.')}</p>}
      <Field label={t('Importo')} hint={t('Puoi segnare solo una parte: il resto resta da saldare.')}><input className="input" inputMode="decimal" data-testid="gx-settle-amount" value={value} onChange={(e) => { setValue(e.target.value); setError('') }} /></Field>
      {error && <p className="text-sm font-medium text-exp">{error}</p>}
    </Sheet>
  )
}

function Settings({ id, db, me, owner, commit, onGone }: { id: string; db: Db; me: Member | null; owner: boolean; commit: (fn: (d: Db) => Db) => void; onGone: () => void }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)
  const closed = isClosed(db)
  // chi ha la famiglia può scegliere l'invitato tra i suoi membri
  const family = useAppIfAny()
  const familyPeople = (family?.db.members ?? []).filter((m) => m.active && m.email && m.id !== family?.me?.id && !memberByEmail(db, m.email))

  const invite = async () => {
    const e = email.trim()
    if (!/^\S+@\S+\.\S+$/.test(e)) return setMsg({ text: t('Scrivi un indirizzo email valido.'), bad: true })
    if (memberByEmail(db, e)) return setMsg({ text: t('Questa persona è già nel gruppo.'), bad: true })
    const token = engine.currentToken()
    if (!token) return setMsg({ text: t('Accedi con Google per invitare.'), bad: true })
    setBusy(true); setMsg(null)
    try {
      await drive.shareFile(token, id, e, t('Ti ho invitato nel gruppo «{name}» su Money Duo: apri l\'app, accedi con questo account Google e accetta l\'invito nella scheda Gruppi.', { name: db.family.name }))
      commit((d) => addPerson(d, e.split('@')[0], e, { guest: true }))
      void ensureRegistered(id, token, { owner: true, force: true })
      setEmail(''); setMsg({ text: t('Invitato: {email} riceve un\'email da Google con l\'accesso al gruppo.', { email: e }) })
    } catch (err) { setMsg({ text: err instanceof Error ? err.message : String(err), bad: true }) } finally { setBusy(false) }
  }
  const remove = async (m: Member) => {
    if (!(await ask({ title: t('Togliere {name}?', { name: m.name }), message: t('Resta nello storico delle spese ma non è più nel gruppo.'), ok: t('Togli'), danger: true }))) return
    const token = engine.currentToken()
    // si spengono anche i vecchi link: chi è stato tolto non può farsi riaggiungere con quelli
    if (token && m.email) { await drive.removeShare(token, id, m.email).catch(() => false); await retireOldCodes(id, token) }
    commit((d) => removePerson(d, m.id))
  }
  const toggleClosed = () => {
    const nextClosed = !closed
    commit((d) => ({ ...d, group: nextClosed ? { ...d.group, closed: true } : { ...d.group, closed: undefined } }))
    const token = engine.currentToken()
    if (owner && token) {
      if (nextClosed) void drive.unshareAnyone(token, id).catch(() => {})
      else if (db.group?.quick) void drive.shareAnyoneRead(token, id).catch(() => {})
    }
  }
  const [editing, setEditing] = useState(false)
  const [renaming, setRenaming] = useState<Member | null>(null)
  const [renameVal, setRenameVal] = useState('')
  const openRename = (m: Member) => { setRenaming(m); setRenameVal(m.name) }
  const saveRename = () => {
    if (!renaming) return
    const clean = renameVal.trim()
    if (!clean) return
    commit((d) => renamePerson(d, renaming.id, clean))
    setRenaming(null)
  }
  const archived = !!getGroups().find((g) => g.id === id)?.archived
  // archiviare: il gruppo passa tra i «gruppi vecchi» di questo dispositivo (per gli altri non cambia nulla)
  const archive = () => { updateGroup(id, { archived: !archived }); onGone() }
  const deletable = canDeleteGroup(db)
  const deleteGroup = async () => {
    if (!canDeleteGroup(db)) return setMsg({ text: t('Il gruppo ha delle transazioni: non si può eliminare. Puoi chiuderlo.'), bad: true })
    if (!(await ask({ title: t('Eliminare il gruppo?'), message: t('Il file del gruppo va nel cestino di Drive e sparisce per tutti. Le spese che hai collegato ai tuoi conti restano dove sono.'), ok: t('Elimina'), danger: true }))) return
    const token = engine.currentToken()
    try { if (token) await drive.trashFile(token, id) } catch (err) { return setMsg({ text: err instanceof Error ? err.message : String(err), bad: true }) }
    forgetGroupSync(id); removeGroup(id); onGone()
  }
  const leave = async () => {
    if (!(await ask({ title: t('Uscire dal gruppo?'), message: t('Lo togli da questo dispositivo. Le spese restano nel gruppo per gli altri e per rientrare chiedi un nuovo invito e usa «Cerca nuovi inviti».'), ok: t('Esci') }))) return
    markLeft(id); forgetGroupSync(id); removeGroup(id); onGone()
  }

  const [open, setOpen] = useState({ people: true, invite: false, history: false, group: false })
  const flip = (k: keyof typeof open) => setOpen((o) => ({ ...o, [k]: !o[k] }))
  const people = db.members.filter((m) => m.active)

  return (
    <>
      <Accordion title={t('Persone')} icon={<Users size={20} />} open={open.people} onToggle={() => flip('people')} summary={people.length === 1 ? t('1 persona') : t('{n} persone', { n: people.length })}>
        <ul className="divide-y divide-line/60" data-testid="gx-people">
          {people.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-2" data-testid="gx-person">
              <MemberAvatar name={m.name} color={m.color} size={32} />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{m.name}{me?.id === m.id ? ' ' + t('(tu)') : ''}</span><span className="block truncate text-xs text-muted">{m.email}{!m.joinedAt ? ' · ' + t('invitato') : m.guest ? ' · ' + t('ospite') : ''}</span></span>
              {owner && <button className="icon-btn text-muted" data-testid="gx-person-edit" aria-label={t('Modifica nome di {name}', { name: m.name })} onClick={() => openRename(m)}><Pencil size={16} /></button>}
              {owner && me?.id !== m.id && <button className="icon-btn text-muted" aria-label={t('Togli {name}', { name: m.name })} onClick={() => void remove(m)}><Trash2 size={16} /></button>}
            </li>
          ))}
        </ul>
        {me && <PaypalRow key={me.id + (me.paypal ?? '')} handle={me.paypal ?? ''} onSave={(h) => commit((d) => ({ ...d, members: d.members.map((x) => (x.id === me.id ? { ...x, paypal: h, updatedAt: nowIso() } : x)) }))} />}
      </Accordion>
      {renaming && (
        <Sheet open onClose={() => setRenaming(null)} title={t('Modifica nome')} onSave={saveRename}>
          <Field label={t('Nome')}>
            <input className="input" autoFocus data-testid="gx-person-name-input" value={renameVal} onChange={(e) => setRenameVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveRename() }} />
          </Field>
        </Sheet>
      )}

      {owner && !closed && (
        <Accordion title={t('Invita')} icon={<UserPlus size={20} />} open={open.invite} onToggle={() => flip('invite')} summary={t('Con la loro email Google')}>
          <div className="space-y-3">
            <p className="text-xs text-muted">{t('Gli ospiti non hanno bisogno di una famiglia: entrano con il loro account Google e vedono solo questo gruppo.')}</p>
            <input className="input" type="email" inputMode="email" autoCapitalize="none" placeholder={t('email@gmail.com')} data-testid="gx-invite-email" value={email} onChange={(e) => { setEmail(e.target.value); setMsg(null) }} />
            <button className="btn-primary w-full" disabled={busy || !email.trim()} data-testid="gx-invite" onClick={() => void invite()}>{busy ? <Loader2 size={18} className="animate-spin" /> : <UserPlus size={18} />}{t('Invita')}</button>
            {familyPeople.length > 0 && (
              <div className="rounded-xl bg-bg p-3 text-xs text-muted" data-testid="gx-invite-family">
                <p className="mb-2 font-semibold text-ink">{t('Oppure scegli un membro della famiglia')}</p>
                <div className="flex flex-wrap gap-2">
                  {familyPeople.map((m) => <button key={m.id} className="btn-soft !px-3 !py-1.5 !text-xs" data-testid="gx-invite-pick" onClick={() => { setEmail(m.email ?? ''); setMsg(null) }}>{m.name}</button>)}
                </div>
              </div>
            )}
          </div>
        </Accordion>
      )}

      <Accordion title={t('Cronologia')} icon={<History size={20} />} open={open.history} onToggle={() => flip('history')} summary={t('Chi ha aggiunto, cambiato o eliminato le spese')}>
        <GroupHistory db={db} />
      </Accordion>

      <Accordion title={t('Gruppo')} icon={<Settings2 size={20} />} open={open.group} onToggle={() => flip('group')} summary={owner ? t('Nome e date, chiusura, archivio, eliminazione') : t('Archivio e uscita')}>
        <div className="space-y-2">
          {owner ? (
            <>
              <button className="btn-soft w-full" data-testid="gx-edit" onClick={() => setEditing(true)}><Pencil size={16} />{t('Modifica nome e date')}</button>
              <button className="btn-soft w-full" data-testid="gx-close" onClick={toggleClosed}>{closed ? t('Riapri il gruppo') : t('Chiudi il gruppo')}</button>
              <p className="text-xs text-muted">{t('Chiuso, il gruppo resta leggibile ma non si aggiungono più spese: utile a fine viaggio, dopo aver saldato i conti.')}</p>
            </>
          ) : <p className="rounded-xl bg-bg p-3 text-xs text-muted" data-testid="gx-owner-only">{t('Solo chi ha creato il gruppo può modificarne le impostazioni (nome e date, inviti, persone, chiusura, eliminazione). Tu puoi archiviarlo o uscirne.')}</p>}
          <button className="btn-soft w-full" data-testid="gx-archive" onClick={archive}><Archive size={16} />{archived ? t('Togli dall\'archivio') : t('Archivia il gruppo')}</button>
          <p className="text-xs text-muted">{archived ? t('Torna tra i gruppi di questo dispositivo.') : t('Lo sposta tra i gruppi archiviati (i gruppi vecchi) di questo dispositivo: non cambia nulla per gli altri e puoi riaprirlo quando vuoi.')}</p>
          {owner ? (
            <>
              <button className="btn-danger w-full" data-testid="gx-delete" disabled={!deletable} onClick={() => void deleteGroup()}><Trash2 size={16} />{t('Elimina il gruppo')}</button>
              {!deletable && <p className="text-xs text-muted" data-testid="gx-delete-why">{t('Si può eliminare solo un gruppo senza transazioni. Questo ha delle spese o dei pagamenti: puoi chiuderlo.')}</p>}
            </>
          ) : (
            <button className="btn-soft w-full" data-testid="gx-leave" onClick={() => void leave()}><LogOut size={16} />{t('Esci dal gruppo')}</button>
          )}
        </div>
      </Accordion>
      {msg && <p className={`text-sm ${msg.bad ? 'font-medium text-exp' : 'text-muted'}`} data-testid="gx-msg">{msg.text}</p>}
      {editing && <EditGroupSheet db={db} commit={commit} onClose={() => setEditing(false)} />}
    </>
  )
}

function EditGroupSheet({ db, commit, onClose }: { db: Db; commit: (fn: (d: Db) => Db) => void; onClose: () => void }) {
  const [name, setName] = useState(db.family.name)
  const [start, setStart] = useState(db.group?.startsAt ?? '')
  const [end, setEnd] = useState(db.group?.endsAt ?? '')
  const [icon, setIcon] = useState(db.group?.icon ?? '')
  const [error, setError] = useState('')
  const pickIcon = async (f: File | undefined) => {
    if (!f) return
    const d = await shrinkToGroupIcon(f)
    if (d) { setIcon(d); setError('') } else setError(t('Non riesco a usare questa foto: prova con un\'altra.'))
  }
  const save = () => {
    if (!name.trim()) return setError(t('Dai un nome al gruppo.'))
    if (start && end && end < start) return setError(t('La data di fine non può essere prima di quella di inizio.'))
    const now = new Date().toISOString()
    commit((d) => ({
      ...d,
      family: { name: name.trim(), updatedAt: now },
      group: { ...d.group, icon: icon || undefined, startsAt: start || undefined, endsAt: end || undefined },
    }))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('Modifica il gruppo')} onSave={save}>
      <div className="mb-3 flex items-center gap-3">
        <GroupAvatar name={name} icon={icon} size={64} />
        <div className="flex flex-wrap gap-2">
          <label className="btn-soft cursor-pointer text-sm">
            {icon ? t('Cambia foto') : t('Aggiungi una foto')}
            <input type="file" accept="image/*" className="sr-only" data-testid="gx-icon-input" onChange={(e) => { void pickIcon(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {icon && <button type="button" className="btn-soft text-sm" data-testid="gx-icon-remove" onClick={() => setIcon('')}>{t('Togli la foto')}</button>}
        </div>
      </div>
      <Field label={t('Nome del gruppo')}><input className="input" data-testid="gx-edit-name" value={name} onChange={(e) => { setName(e.target.value); setError('') }} /></Field>
      <div className="grid grid-cols-2 gap-3 [&>div]:min-w-0">
        <Field label={t('Dal')}><input type="date" className="input" data-testid="gx-edit-start" value={start} onChange={(e) => { setStart(e.target.value); setError('') }} /></Field>
        <Field label={t('Al')}><input type="date" className="input" data-testid="gx-edit-end" value={end} min={start || undefined} onChange={(e) => { setEnd(e.target.value); setError('') }} /></Field>
      </div>
      <p className="text-xs text-muted">{t('Le date sono facoltative: servono a ricordare quando si svolge il viaggio o l\'evento.')}</p>
      {error && <p className="mt-2 text-sm font-medium text-exp" data-testid="gx-edit-error">{error}</p>}
    </Sheet>
  )
}

/** Il PayPal.Me di chi usa l'app: nelle richieste di pagamento il debitore può pagare con l'importo già impostato. */
function PaypalRow({ handle, onSave }: { handle: string; onSave: (h: string | null) => void }) {
  const [text, setText] = useState(handle)
  const [error, setError] = useState('')
  const save = () => {
    const r = parsePaypalHandle(text)
    if ('error' in r) return setError(r.error)
    setError(''); onSave(r.handle)
  }
  return (
    <div className="mt-3 space-y-2 border-t border-line/60 pt-3" data-testid="gx-paypal-row">
      <p className="text-sm font-semibold">{t('Il tuo PayPal')}</p>
      <p className="text-xs text-muted">{t('Se lo indichi, chi ti deve dei soldi può pagarti con PayPal con l\'importo già impostato. Lo vedono tutte le persone del gruppo.')}</p>
      <div className="flex gap-2">
        <input className="input flex-1" data-testid="gx-paypal-input" aria-label={t('Nome PayPal.Me')} placeholder={t('Il tuo nome PayPal.Me (es. mario.rossi)')} value={text} autoCapitalize="none" autoCorrect="off" onChange={(e) => { setText(e.target.value); setError('') }} />
        <button className="btn-soft" data-testid="gx-paypal-save" onClick={save}>{t('Salva')}</button>
      </div>
      {error && <p className="text-sm font-medium text-exp">{error}</p>}
    </div>
  )
}
