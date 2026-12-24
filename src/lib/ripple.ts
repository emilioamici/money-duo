/** Ripple di Material 3: al tocco un'onda parte dal punto premuto e si allarga fino a coprire il controllo, poi svanisce al rilascio.
    Un solo ascoltatore per tutta l'app; con «Riduci movimento» non parte (resta lo state layer). */
const CONTROLS = '.btn, .tool-btn, .icon-btn, .fab, .fab-menu-item, .chip, .pill, .seg > button, .md-segment, .nav-item, .drawer-item, .calc-key, button.section-row, .state-layer'

export function startRipple() {
  const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  document.addEventListener('pointerdown', (e) => {
    if (reduce?.matches || e.button > 0) return
    const el = (e.target as Element | null)?.closest?.(CONTROLS) as HTMLElement | null
    if (!el || (el as HTMLButtonElement).disabled) return
    // nella barra di navigazione l'onda sta dentro l'indicatore
    const host = (el.classList.contains('nav-item') ? el.querySelector<HTMLElement>('.nav-indicator') : el) ?? el
    const r = host.getBoundingClientRect()
    if (!r.width || !r.height) return
    const box = document.createElement('span'); box.className = 'md-ripple'; box.setAttribute('aria-hidden', 'true')
    const wave = document.createElement('span')
    const size = Math.hypot(r.width, r.height) * 2
    const x = Math.min(Math.max(e.clientX - r.left, 0), r.width), y = Math.min(Math.max(e.clientY - r.top, 0), r.height)
    Object.assign(wave.style, { width: `${size}px`, height: `${size}px`, left: `${x - size / 2}px`, top: `${y - size / 2}px` })
    box.appendChild(wave); host.appendChild(box)
    const started = performance.now()
    const end = () => {
      window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end)
      // l'onda finisce di allargarsi (almeno 225 ms) e poi svanisce
      setTimeout(() => { wave.classList.add('out'); setTimeout(() => box.remove(), 320) }, Math.max(0, 225 - (performance.now() - started)))
    }
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end)
  }, { passive: true, capture: true })
}
