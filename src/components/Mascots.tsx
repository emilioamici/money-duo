/** I due gattini dell'icona: sempre sorridenti, compaiono nei momenti che contano (benvenuto, stati vuoti, conti saldati, fine della guida), non nelle schermate di ogni giorno. Zenitsu è il gatto scuro, Mochi quello bianco e arancione. */
export type Mascot = 'zenitsu' | 'mochi' | 'pair'
  /** pose dei due insieme: ciao (benvenuto), festa (conti saldati), arrivederci (fine guida), dormono (nulla da mostrare),
      lente (nessun risultato), nuvoletta (connessione da rifare), lucchetto (app bloccata) */
  | 'hello' | 'party' | 'bye' | 'sleep' | 'search' | 'offline' | 'lock'
const SRC = (k: Mascot): string => `./cats/${k}.png`

export function MascotImg({ kind, className = '' }: { kind: Mascot; className?: string }) {
  // immagine decorativa: nessun testo alternativo e non trascinabile
  return <img src={SRC(kind)} alt="" draggable={false} decoding="async" data-mascot={kind} className={`pointer-events-none select-none ${className}`} />
}
