/** Schema del database di famiglia (file JSON su Google Drive + cache locale). */

export const SCHEMA_VERSION = 2

export type MemberId = string
export type TxType = 'expense' | 'income' | 'transfer'
export type AccountGroup = 'cash' | 'bank' | 'card' | 'voucher' | 'credit' | 'savings' | 'investment' | 'other'
export type CategoryType = 'expense' | 'income'
export type SplitMode = 'equal' | 'amount' | 'percent'

export interface Family {
  name: string
  updatedAt: string
}

export interface Member {
  id: MemberId
  name: string
  /** account Google con cui la persona accede; null finché non è stato associato */
  email: string | null
  color: string
  /** false = rimosso dalla famiglia (resta nello storico) */
  active: boolean
  /** quando la persona ha aperto l'app per la prima volta (null = solo invitata) */
  joinedAt: string | null
  /** ospite di un gruppo: partecipa solo alle spese del gruppo (non ha una famiglia in Money Duo) */
  guest?: boolean
  /** nome utente PayPal.Me (es. «mario.rossi»): gli altri membri lo usano per rimborsarlo; assente = non collegato */
  paypal?: string | null
  /**
   * Carte di Apple Wallet usate da questa persona e conto a cui sono associate (null = ancora da associare).
   * Le carte si aggiungono da sole al primo pagamento; l'associazione la sceglie la persona in Impostazioni → Apple Wallet.
   */
  walletCards?: WalletCard[]
  /** Esercenti di Apple Wallet visti finora e preferito a cui sono legati (null = nessuno): le spese di quell'esercente arrivano già compilate e approvate. */
  walletMerchants?: WalletMerchant[]
  updatedAt: string
}

export interface WalletMerchant {
  /** nome dell'esercente come lo comunica Wallet */
  name: string
  favoriteId: string | null
  /** in alternativa al preferito: il modello copiato da una transazione scelta (le sue spese arrivano compilate così) */
  template?: MerchantTemplate | null
}

/** Dati di una transazione usati come modello per le spese di un esercente (l'importo e la data li decide Wallet). */
export type MerchantTemplate = Omit<Favorite, 'id' | 'by' | 'amount' | 'createdAt' | 'updatedAt'> & {
  /** la transazione da cui è stato copiato, solo per mostrarla */
  txId?: string
}

export interface WalletCard {
  /** nome della carta come lo comunica Wallet */
  name: string
  accountId: string | null
}

export interface Account {
  id: string
  name: string
  group: AccountGroup
  /** membri che vedono e usano il conto; [] = tutta la famiglia. Un solo membro = conto personale */
  members: MemberId[]
  /** centesimi (può essere negativo) */
  initialBalance: number
  /** escluso dal totale liquidità (investimenti, fondi vincolati…) */
  excludeFromTotal: boolean
  /**
   * «Conto Split»: conto personale (uno solo per membro) usato per dividere le spese. È preselezionato quando quel membro paga uno split
   * e il suo saldo è sempre zero, qualunque spesa ci finisca. Assente = conto normale.
   */
  splitAccount?: boolean
  /** solo carte di credito: conti da cui si versa per saldare la carta con «Pareggia» (scelti nelle impostazioni del conto) */
  settleFrom?: string[]
  /**
   * «Disponibile per i pagamenti»: se almeno un conto è segnato, nelle nuove uscite si scelgono solo i conti segnati
   * (chi non ne ha segnato nessuno li vede tutti). Assente = non segnato.
   */
  forPayments?: boolean
  /** solo «Buoni pasto»: taglio di un buono in centesimi; gli importi di questo conto sono multipli del taglio */
  voucherValue?: number
  /** logo del conto: immagine piccola (data URL), cercata online o caricata. Ha la precedenza su colore e icona */
  logo?: string
  /** in alternativa al logo: colore (chiave di ACCOUNT_COLORS) e icona (chiave di ACCOUNT_GLYPH_KEYS) del badge */
  color?: string
  icon?: string
  hidden: boolean
  order: number
  /** membro che ha creato / modificato per ultimo il conto (serve alle notifiche) */
  by?: MemberId | null
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  type: CategoryType
  /** null = categoria principale, altrimenti id della categoria padre */
  parentId: string | null
  icon: string
  color: string
  hidden: boolean
  order: number
  updatedAt: string
}

/** Un pagamento di una spesa: chi ha pagato, da quale conto e quanto. */
export interface Payment {
  member: MemberId | null
  accountId: string
  /** centesimi */
  amount: number
}

export interface Transaction {
  id: string
  type: TxType
  /** centesimi, sempre > 0 */
  amount: number
  /** ISO 8601 (UTC) */
  date: string
  accountId: string
  /** solo per i trasferimenti */
  toAccountId: string | null
  categoryId: string | null
  title: string
  note: string
  /** chi ha pagato/incassato; null = conto condiviso (nessun debito tra membri) */
  paidBy: MemberId | null
  /** membri che si dividono la spesa; [] = spesa personale */
  participants: MemberId[]
  /** come si divide: parti uguali (predefinito), importi precisi o percentuali */
  splitMode?: SplitMode
  /**
   * valori inseriti per membro: importo in centesimi (mode 'amount') oppure percentuale in centesimi di punto,
   * 3333 = 33,33% (mode 'percent'). Assente con le parti uguali.
   */
  splitValues?: Record<MemberId, number> | null
  /**
   * Spesa pagata da più persone, ciascuna dal proprio conto. Assente (o null) = un solo pagamento:
   * `accountId` + `paidBy` + `amount`. Con più pagamenti `amount` è il totale, `accountId` il primo conto
   * e `paidBy` null; la somma dei pagamenti è uguale all'importo.
   */
  payments?: Payment[] | null
  /** rettifica del saldo di un conto («Modifica saldo attuale»): cambia il saldo ma non conta nelle statistiche né nei totali */
  adjustment?: boolean
  /**
   * Spesa legata a un gruppo (viaggio, evento…): nel gruppo la stessa spesa è registrata con l'id `tx`.
   * Il gruppo la divide con gli altri partecipanti; qui resta tra le tue spese per l'intero importo che hai pagato.
   */
  group?: { id: string; name: string; tx: string }
  /** etichette libere (es. "vacanza", "lidl") */
  tags?: string[]
  /** foto dello scontrino (solo nei gruppi): JPEG piccolo in data URL, vedi `src/lib/groupIcon.ts` */
  receipt?: string
  /**
   * Importata da Apple Wallet e non ancora controllata: 'approve' = pronta da approvare, 'complete' = il conto non è stato riconosciuto.
   * Sparisce quando l'utente approva, oppure apre la transazione e la salva.
   */
  pending?: 'approve' | 'complete' | null
  /** nome della carta come l'ha comunicato Wallet (solo informativo, per le transazioni importate) */
  walletCard?: string
  /** membro che ha aggiunto / modificato per ultimo la transazione (serve alle notifiche) */
  by?: MemberId | null
  createdAt: string
  updatedAt: string
}

/** Modello di transazione salvato tra i preferiti: scegliendolo si apre il form di copia con la data di oggi. */
export interface Favorite {
  id: string
  /** a chi appartiene: ogni membro vede solo i propri preferiti (i conti privati restano tali) */
  by: MemberId | null
  type: TxType
  amount: number
  accountId: string
  toAccountId: string | null
  categoryId: string | null
  title: string
  note: string
  paidBy: MemberId | null
  participants: MemberId[]
  splitMode?: SplitMode
  splitValues?: Record<MemberId, number> | null
  payments?: Payment[] | null
  tags?: string[]
  createdAt: string
  updatedAt: string
}

/** Formati di codice a barre che l'app sa leggere con la fotocamera e rappresentare. */
export type LoyaltyFormat = 'ean13' | 'ean8' | 'upca' | 'upce' | 'code128' | 'code39' | 'itf' | 'codabar' | 'qr'

/** Carta fedeltà: comune a tutta la famiglia, la possono aggiungere, modificare ed eliminare tutti i membri. */
export interface LoyaltyCard {
  id: string
  name: string
  /** il contenuto del codice (cifre o testo) */
  code: string
  format: LoyaltyFormat
  /** colore del riquadro nell'elenco (esadecimale) */
  color: string
  /** logo della carta: immagine piccola (data URL JPEG/PNG), trovata online e accettata da chi aggiunge la carta */
  logo?: string
  /** chi l'ha aggiunta (solo informativo) */
  by: MemberId | null
  createdAt: string
  updatedAt: string
}

/** Dati del gruppo temporaneo (viaggio, evento…) per cui il file è stato creato. */
export interface GroupInfo {
  /** chiuso: resta leggibile ma non si aggiungono più spese */
  closed?: boolean
  /** date del viaggio o dell'evento (AAAA-MM-GG), facoltative */
  startsAt?: string
  endsAt?: string
  /** «Semplifica debiti»: i saldi si riducono al minor numero di pagamenti. Lo decide il creatore. */
  simplify?: boolean
  /** gruppo split rapido: accessibile in sola lettura da chiunque abbia il link, modificabile solo dal creatore */
  quick?: boolean
  /** foto-icona del gruppo (JPEG piccolo in data URL, vedi `src/lib/groupIcon.ts`); la UI la mostra rotonda */
  icon?: string
  /** cronologia delle modifiche alle spese (le ultime), per capire chi ha cambiato cosa */
  log?: GroupLogEntry[]
  /** commenti sulle spese; si uniscono tra dispositivi per id, e si eliminano con una voce in `deleted` */
  comments?: GroupComment[]
}

export interface GroupLogEntry {
  id: string
  /** ISO 8601 */
  at: string
  /** persona che ha fatto la modifica (id del membro) */
  by: string | null
  kind: 'add' | 'edit' | 'delete' | 'pay'
  title: string
  /** centesimi */
  amount: number
}

export interface GroupComment {
  id: string
  /** id della spesa */
  tx: string
  by: string | null
  at: string
  text: string
}

export interface DbMeta {
  dbId: string
  createdAt: string
  updatedAt: string
  /** email dell'ultimo account che ha scritto (solo informativo) */
  updatedBy: string
  revision: number
}

/** Budget mensile globale (categoryId = null) o per categoria principale di spesa. */
export interface Budget {
  /** id univoco: 'budget-global' per il tetto globale, oppure `budget-<categoryId>` */
  id: string
  categoryId: string | null
  /** tetto mensile in centesimi (> 0) */
  amount: number
  updatedAt: string
}

export interface Db {
  schemaVersion: number
  meta: DbMeta
  family: Family
  members: Member[]
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  /** modelli di transazione preferiti (assente nei file creati prima di questa funzione) */
  favorites: Favorite[]
  /** carte fedeltà della famiglia (assente nei file creati prima di questa funzione) */
  loyaltyCards: LoyaltyCard[]
  /** budget mensili della famiglia (assente nei file creati prima di questa funzione) */
  budgets?: Budget[]
  /** presente solo nei file dei GRUPPI (spese divise con altre persone, anche ospiti): vedi `src/groups` */
  group?: GroupInfo
  /** tombstone: id eliminato -> data di eliminazione (serve al merge tra dispositivi) */
  deleted: Record<string, string>
}
