import { useSyncExternalStore } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Undo2, X } from 'lucide-react'
import { t } from '../i18n'

interface UndoEntry {
  id: number
  message: string
  onUndo: () => void
}

let seq = 0
let current: UndoEntry | null = null
let timer: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((l) => l())

/** Mostra una barra temporanea con «Annulla» (es. dopo eliminazione o approvazione rapida). */
export function showUndo(message: string, onUndo: () => void, ms = 6000): void {
  if (timer) clearTimeout(timer)
  current = { id: ++seq, message, onUndo }
  emit()
  timer = setTimeout(() => {
    current = null
    timer = null
    emit()
  }, ms)
}

export function clearUndo(): void {
  if (timer) { clearTimeout(timer); timer = null }
  if (!current) return
  current = null
  emit()
}

function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

export function UndoToast() {
  const entry = useSyncExternalStore(subscribe, () => current)
  const undo = () => {
    if (!entry) return
    const fn = entry.onUndo
    clearUndo()
    fn()
  }
  return (
    <AnimatePresence>
      {entry && (
        <m.div
          key={entry.id}
          role="status"
          aria-live="polite"
          data-testid="undo-toast"
          className="fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[65] flex justify-center px-4 md:bottom-6"
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        >
          <div className="glass-strong flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{entry.message}</span>
            <button type="button" data-testid="undo-btn" onClick={undo} className="flex shrink-0 items-center gap-1 rounded-full bg-brand/15 px-3 py-1 text-xs font-bold text-brand active:scale-95">
              <Undo2 size={14} />{t('Annulla')}
            </button>
            <button type="button" aria-label={t('Chiudi')} onClick={clearUndo} className="shrink-0 rounded-full p-1 text-muted hover:bg-line/50">
              <X size={16} />
            </button>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
