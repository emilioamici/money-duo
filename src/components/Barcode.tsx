import { useEffect, useRef, useState } from 'react'
import type { LoyaltyFormat } from '../types'
import { t } from '../i18n'

const JSBARCODE: Record<Exclude<LoyaltyFormat, 'qr'>, string> = {
  ean13: 'EAN13', ean8: 'EAN8', upca: 'UPC', upce: 'UPCE', code128: 'CODE128', code39: 'CODE39', itf: 'ITF', codabar: 'codabar',
}

/**
 * Disegna un codice a barre (o un QR) nero su bianco, grande e con il margine di quiete: così lo scanner di una cassa lo legge.
 * Le librerie si caricano solo quando serve. `onInvalid` scatta se il codice non è scrivibile nel formato scelto.
 */
export function Barcode({ code, format, onInvalid }: { code: string; format: LoyaltyFormat; onInvalid?: (invalid: boolean) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const [qr, setQr] = useState('')
  const [bad, setBad] = useState(false)

  useEffect(() => {
    let alive = true
    const fail = (v: boolean) => { if (alive) { setBad(v); onInvalid?.(v) } }
    setQr('')
    if (format === 'qr') {
      void import('qrcode').then((m) => m.toString(code, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } }))
        .then((s) => { if (alive) { setQr(s); fail(false) } }).catch(() => fail(true))
    } else {
      void import('jsbarcode').then((m) => {
        const el = svg.current
        if (!alive || !el) return
        try {
          m.default(el, code, { format: JSBARCODE[format], width: 3, height: 120, margin: 14, background: '', lineColor: '#000000', displayValue: false, valid: (ok: boolean) => { if (!ok) throw new Error('invalid') } })
          // si adatta alla larghezza del riquadro mantenendo le proporzioni, con le barre esattamente al centro (margine di quiete uguale ai due lati)
          const h = parseFloat(el.getAttribute('height') ?? '') || 150, w = parseFloat(el.getAttribute('width') ?? '') || 300
          let box = { x: 0, width: w }
          try { const b = el.getBBox(); if (b.width > 0) box = { x: b.x, width: b.width } } catch { /* senza misure: si usa tutta la larghezza */ }
          const quiet = 36
          el.setAttribute('viewBox', `${box.x - quiet} 0 ${box.width + 2 * quiet} ${h}`)
          el.removeAttribute('width'); el.removeAttribute('height')
          fail(false)
        } catch { fail(true) }
      }).catch(() => fail(true))
    }
    return () => { alive = false }
  }, [code, format]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="rounded-2xl bg-white p-3 text-center" data-testid="barcode" data-format={format}>
      {bad
        ? <p className="py-8 text-sm font-medium text-[#b3261e]" data-testid="barcode-invalid">{t('Questo codice non si può scrivere nel formato scelto.')}</p>
        : format === 'qr'
          ? <div className="mx-auto aspect-square w-full max-w-[16rem] [&>svg]:h-full [&>svg]:w-full" role="img" aria-label={t('Codice QR')} dangerouslySetInnerHTML={{ __html: qr }} />
          : <svg ref={svg} role="img" aria-label={t('Codice a barre')} className="mx-auto block h-auto w-full" preserveAspectRatio="xMidYMid meet" />}
    </div>
  )
}
