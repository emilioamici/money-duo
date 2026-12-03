import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { LoyaltyFormat } from '../types'
import { t } from '../i18n'

/**
 * Inquadra il codice di una carta con la fotocamera e lo legge da solo. Il lettore (ZXing) funziona anche su iPhone,
 * dove la lettura nativa dei codici a barre del browser non c'è; si carica solo quando si apre la fotocamera.
 */
export function CardScanner({ onResult }: { onResult: (code: string, format: LoyaltyFormat) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const done = useRef(onResult)
  done.current = onResult

  useEffect(() => {
    let alive = true
    let stop: (() => void) | undefined
    void (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')])
        const MAP: Record<number, LoyaltyFormat> = {
          [BarcodeFormat.EAN_13]: 'ean13', [BarcodeFormat.EAN_8]: 'ean8', [BarcodeFormat.UPC_A]: 'upca', [BarcodeFormat.UPC_E]: 'upce',
          [BarcodeFormat.CODE_128]: 'code128', [BarcodeFormat.CODE_39]: 'code39', [BarcodeFormat.ITF]: 'itf', [BarcodeFormat.CODABAR]: 'codabar', [BarcodeFormat.QR_CODE]: 'qr',
        }
        // solo i formati che l'app sa poi rappresentare
        const hints = new Map<number, unknown>([[DecodeHintType.POSSIBLE_FORMATS, Object.keys(MAP).map(Number)], [DecodeHintType.TRY_HARDER, true]])
        const reader = new BrowserMultiFormatReader(hints as Map<never, never>, { delayBetweenScanAttempts: 120 })
        const controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }, video.current!, (result, _err, c) => {
          if (!result || !alive) return
          alive = false
          c.stop()
          done.current(result.getText(), MAP[result.getBarcodeFormat()] ?? 'code128')
        })
        if (!alive) controls.stop(); else { stop = () => controls.stop(); setReady(true) }
      } catch (e) {
        const name = e instanceof Error ? e.name : ''
        setError(name === 'NotAllowedError' || name === 'SecurityError' ? t('Non posso usare la fotocamera: consenti l\'accesso nelle impostazioni del telefono, oppure inserisci il codice a mano.')
          : name === 'NotFoundError' || name === 'OverconstrainedError' ? t('Non trovo nessuna fotocamera su questo dispositivo: inserisci il codice a mano.')
            : t('Non riesco ad avviare la fotocamera: inserisci il codice a mano.'))
      }
    })()
    return () => { alive = false; stop?.() }
  }, [])

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-black" data-testid="scanner">
        <video ref={video} muted playsInline autoPlay className="aspect-[4/3] w-full object-cover" />
        {!error && <div className="pointer-events-none absolute inset-x-[10%] inset-y-[28%] rounded-xl border-2 border-white/80" aria-hidden />}
        {!error && !ready && <div className="absolute inset-0 flex items-center justify-center text-white"><Loader2 className="animate-spin" /></div>}
      </div>
      {error
        ? <p className="mt-3 rounded-xl bg-warn/15 p-3 text-sm text-warn" data-testid="scanner-error">{error}</p>
        : <p className="mt-3 text-center text-sm text-muted">{t('Inquadra il codice a barre (o il QR) della carta: si legge da solo.')}</p>}
    </div>
  )
}
