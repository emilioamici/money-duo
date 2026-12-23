import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Delete } from 'lucide-react'
import { centsToInput } from '../lib/format'
import { evalAmount, hasOperation, pressKey, OP_SYMBOL, type CalcKey, type CalcOp } from '../lib/calcExpr'
import { lang, t } from '../i18n'

/**
 * Campo dell'importo grande in cima ai moduli, con la calcolatrice al posto del tastierino del telefono:
 * cifre, virgola e le quattro operazioni; sotto il campo si vede il risultato mentre si scrive.
 * Il tastierino si apre toccando l'importo e si chiude con «OK», toccando altrove o passando a un altro campo:
 * in quel momento un'espressione («12+8,50») diventa il suo risultato («20,5»).
 */
export function AmountField({ value, onChange, autoFocus, className, hint, testId }: {
  value: string; onChange: (v: string) => void; autoFocus?: boolean; className: string; hint: string; testId?: string
}) {
  const [open, setOpen] = useState(!!autoFocus)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const valueRef = useRef(value)
  valueRef.current = value

  const commit = () => {
    const v = valueRef.current
    if (!hasOperation(v)) return
    const cents = evalAmount(v)
    if (cents !== null) onChange(centsToInput(cents))
  }
  const close = () => { commit(); setOpen(false) }
  const closeRef = useRef(close)
  closeRef.current = close

  // si chiude quando si passa a un altro campo o si tocca fuori (a clic avvenuto, così nulla si sposta sotto il dito)
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) closeRef.current() }
    // il fuoco conta solo se va su un altro campo (non sul foglio che si apre)
    const field = (e: Event) => { if ((e.target as Element).matches?.('input, textarea, select, [contenteditable="true"]')) outside(e) }
    // dopo un giro: il clic che ha aperto il foglio (o il campo) sta ancora risalendo fino al documento
    const id = setTimeout(() => { document.addEventListener('focusin', field); document.addEventListener('click', outside) })
    return () => { clearTimeout(id); document.removeEventListener('focusin', field); document.removeEventListener('click', outside) }
  }, [open])

  const press = (k: CalcKey) => onChange(pressKey(valueRef.current, k))
  const preview = hasOperation(value) ? evalAmount(value) : null
  const sep = lang() === 'en' ? '.' : ','

  // i tasti non prendono il fuoco: il campo resta attivo e il tastierino del telefono non compare
  const keep = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault()
  const key = (k: CalcKey, label: React.ReactNode, aria: string, cls = '') => (
    <button key={k} type="button" className={`calc-key ${cls}`} aria-label={aria} data-calc={k} onPointerDown={keep} onMouseDown={keep} onClick={() => press(k)}>{label}</button>
  )
  const op = (o: CalcOp, aria: string) => key(o, OP_SYMBOL[o], aria, 'calc-op')
  const digit = (d: CalcKey) => key(d, d, d)

  return (
    <div ref={box}>
      <input ref={input} inputMode="none" autoFocus={autoFocus} placeholder={t('0,00')} value={value} data-testid={testId} aria-label={t('Importo')}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); close() } }}
        className={`w-full bg-transparent text-center font-rounded text-4xl font-bold outline-none placeholder:text-line ${className}`} />
      <span className="block text-xs text-muted" data-testid="calc-preview">
        {preview !== null ? <>= <b className="tabular-nums">{centsToInput(preview)}</b></> : hasOperation(value) ? t('Operazione non valida') : hint}
      </span>
      {open && (
        <div className="mt-3 grid grid-cols-4 gap-1.5" role="group" aria-label={t('Calcolatrice')} data-testid="calculator">
          {digit('7')}{digit('8')}{digit('9')}{op('/', t('Diviso'))}
          {digit('4')}{digit('5')}{digit('6')}{op('*', t('Moltiplicato'))}
          {digit('1')}{digit('2')}{digit('3')}{op('-', t('Meno'))}
          {key('sep', sep, t('Virgola'))}{digit('0')}{key('back', <Delete size={20} />, t('Cancella'))}{op('+', t('Più'))}
          {key('clear', 'C', t('Azzera'), 'calc-op')}
          <button type="button" className="calc-key calc-op" aria-label={t('Uguale')} onPointerDown={keep} onMouseDown={keep} onClick={commit}>=</button>
          <button type="button" className="calc-key calc-ok col-span-2" aria-label={t('Chiudi la calcolatrice')} onPointerDown={keep} onMouseDown={keep}
            onClick={() => { close(); input.current?.blur() }}><ChevronDown size={20} />{t('OK')}</button>
        </div>
      )}
    </div>
  )
}
