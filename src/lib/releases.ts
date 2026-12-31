/**
 * Versioni dell'app e novità mostrate dopo ogni aggiornamento («Cosa c'è di nuovo»).
 *
 * Numerazione: 1.0.N, dove N è il numero della pull request che ha portato la modifica sul ramo principale
 * (si passa alla 2.0 solo quando lo decide il proprietario). Ogni pull request aggiunge qui una voce IN CIMA,
 * con lo stesso numero, e porta `package.json` alla stessa versione: un test controlla che le due cose coincidano.
 */
export interface Release {
  version: string
  /** data del rilascio, AAAA-MM-GG */
  date: string
  /** novità in italiano, una per riga: cosa è cambiato per chi usa l'app */
  it: string[]
  /** le stesse novità in inglese (stesso numero di righe) */
  en: string[]
}

export const RELEASES: Release[] = [
  {
    version: '4.1.29', date: '2026-12-31',
    it: [
      'In Impostazioni → «Info sull\'app» c\'è il nuovo collegamento «Le app Duo»: apre duoapps.it, la pagina di Zenitsu, Mochi e di tutte le loro app.',
    ],
    en: [
      'Settings → «App info» has a new «The Duo apps» link: it opens duoapps.it, the home of Zenitsu, Mochi and all their apps.',
    ],
  },
  {
    version: '4.1.28', date: '2026-12-30',
    it: [
      'In «Nuova transazione» il gruppo ora si sceglie da una griglia con le icone, con lo stesso stile di Conti e Categorie.',
    ],
    en: [
      'In «New transaction», the group is now chosen from a grid with icons, matching the style of Accounts and Categories.',
    ],
  },
  {
    version: '4.1.27', date: '2026-12-30',
    it: [
      'In «Nuova transazione», sotto i tag, ora puoi selezionare uno dei tuoi gruppi: la spesa viene riportata automaticamente anche in quel gruppo (divisa in parti uguali).',
    ],
    en: [
      'In «New transaction», below tags, you can now pick one of your groups: the expense is automatically added to that group too (split equally).',
    ],
  },
  {
    version: '4.1.26', date: '2026-12-30',
    it: [
      'Chi ha creato un gruppo ora può modificare il nome dei membri dalla sezione Persone nelle impostazioni del gruppo.',
    ],
    en: [
      'The group creator can now edit members\' names from the People section in group settings.',
    ],
  },
  {
    version: '4.1.25', date: '2026-12-30',
    it: [
      'Nell\'elenco delle spese aperto dal link rapido ora sono visibili anche la data (raggruppata per giorno) e la categoria di ogni spesa.',
    ],
    en: [
      'The expenses list opened from a quick link now shows the date (grouped by day) and the category of each expense.',
    ],
  },
  {
    version: '4.1.24', date: '2026-12-30',
    it: [
      'Corretto il link copiato per inviti e gruppi split rapidi: non compare più un punto prima dello slash dopo il dominio.',
    ],
    en: [
      'Fixed the copied link for invites and quick split groups: there is no longer a dot before the slash after the domain.',
    ],
  },
  {
    version: '4.1.23', date: '2026-12-30',
    it: ['Il link di un gruppo rapido non chiede più di accedere con Google: chi lo riceve vede il gruppo in sola lettura.'],
    en: ['A quick group\'s link no longer asks you to sign in with Google: whoever receives it sees the group as read-only.'],
  },
  {
    version: '4.1.22', date: '2026-12-30',
    it: [
      'Il link di condivisione di un gruppo rapido si disattiva automaticamente quando chi l\'ha creato chiude il gruppo (e si riattiva se lo riapre).',
      'Modificando nome, date o icona di un gruppo rapido ora non si perdono più le sue impostazioni.',
    ],
    en: [
      'A quick group\'s share link is automatically disabled when its creator closes the group (and re-enabled if reopened).',
      'Editing a quick group\'s name, dates, or icon no longer clears its settings.',
    ],
  },
  {
    version: '4.1.21', date: '2026-12-30',
    it: [
      'Nei gruppi condivisi tramite link ora c\'è il pulsante «Info App» in alto che apre un popup con le informazioni sull\'app.',
      'Rimosso il collegamento a Instagram dalla sezione «Info sull\'app».',
    ],
    en: [
      'Groups opened from a shared link now show an «App Info» button at the top that opens a popup with app information.',
      'Removed the Instagram link from the «App info» section.',
    ],
  },
  {
    version: '4.1.20', date: '2026-12-30',
    it: [
      'Il pulsante per copiare il link del gruppo ora è sempre presente nella barra in alto, vicino alle impostazioni e allo stato di sincronizzazione.',
    ],
    en: [
      'The button to copy the group link is now always shown in the top bar, next to settings and sync status.',
    ],
  },
  {
    version: '4.1.19', date: '2026-12-30',
    it: [
      'Nei gruppi split rapidi il pulsante «Copia link» ora è sempre visibile (anche offline o prima della sincronizzazione).',
    ],
    en: [
      'In quick split groups, the «Copy link» button is now always visible (even offline or before sync finishes).',
    ],
  },
  {
    version: '4.1.18', date: '2026-12-30',
    it: [
      'Aprendo un gruppo split rapido da un link in incognito, ora mostra il motivo reale o propone subito l\'accesso con Google invece di un generico «Error».',
    ],
    en: [
      'When opening a quick split group from a link in incognito mode, it now shows the actual reason or offers Google Sign-In instead of a generic «Error».',
    ],
  },
  {
    version: '4.1.17', date: '2026-12-30',
    it: [
      'Il tasto «+» in basso ora si adatta alla scheda: su Transazioni e Statistiche apre il menu spese/split/preferiti, su Conti crea subito un nuovo conto e su Gruppi offre «Nuovo gruppo» e «Gruppo split rapido».',
      'Nuovo «Gruppo split rapido»: inserisci i nomi delle persone e quanto hanno pagato senza invitare nessuno, con anteprima dei saldi. Il gruppo è modificabile solo da chi l\'ha creato e condivisibile in sola lettura con un link.',
    ],
    en: [
      'The bottom «+» button now adapts to the current tab: on Transactions and Statistics it opens the expenses/split/favorites menu, on Accounts it creates a new account directly, and on Groups it offers «New group» and «Quick split group».',
      'New «Quick split group»: enter people\'s names and what they paid without inviting anyone, with a live balance preview. Only the creator can edit the group, and anyone with the link can view it read-only.',
    ],
  },
  {
    version: '4.1.16', date: '2026-12-29',
    it: [
      'Scorrendo le transazioni, l\'intestazione del giorno ora resta fissa in alto sotto la barra così sai sempre quale giorno stai guardando.',
      'Anche nella pagina Conti l\'intestazione con il tipo di conto resta fissa in alto mentre scorri l\'elenco.',
    ],
    en: [
      'When scrolling through transactions, the day header now sticks below the top bar so you always know which day you are viewing.',
      'On the Accounts page, the account type header also sticks to the top as you scroll through the list.',
    ],
  },
  {
    version: '4.1.15', date: '2026-12-28',
    it: [
      'I rimborsi tra conti privati (non condivisi né Conti Split) ora entrano nel bilancio del mese e nel totale del giorno: come entrata per chi riceve e come uscita per chi paga.',
    ],
    en: [
      'Repayments between private accounts (not shared or Split accounts) now count in the monthly balance and daily totals: as income for the receiver and as an expense for the payer.',
    ],
  },
  {
    version: '4.1.14', date: '2026-12-28',
    it: [
      'Quando registri un rimborso («Rimborsa») per un altro membro, ora puoi scegliere da quale dei suoi conti escono i soldi.',
      'La scelta del conto in tutta l\'app ora ha lo stesso stile della scelta delle categorie: una griglia ordinata con l\'icona o il logo di ogni conto.',
    ],
    en: [
      'When you record a repayment («Repay») for another member, you can now choose which of their accounts the money came from.',
      'Account selection across the app now matches the category picker style: a clean grid showing each account\'s icon or logo.',
    ],
  },
  {
    version: '4.1.13', date: '2026-12-26',
    it: [
      'Il menu che si apre dal tasto «+» ora ha lo stile e l\'animazione di Meal Duo: voci più compatte, ombra più leggera e apertura a molla più reattiva.',
    ],
    en: [
      'The menu opened from the «+» button now matches Meal Duo\'s style and animation: more compact items, lighter shadow and a snappier spring opening.',
    ],
  },
  {
    version: '4.1.12', date: '2026-12-26',
    it: [
      'La barra «Annulla» ora segue lo stile Snackbar di Material 3: sfondo scuro ad alto contrasto e tasto «Annulla» ben leggibile.',
      'Rifinitura dei componenti interni e della documentazione per allinearli completamente a Material 3 Expressive.',
    ],
    en: [
      'The «Undo» bar now follows Material 3 Snackbar styling: high-contrast inverse surface and a clearly legible «Undo» action.',
      'Refined internal components and documentation to align fully with Material 3 Expressive.',
    ],
  },
  {
    version: '4.1.11', date: '2026-12-26',
    it: [
      'Avvio più veloce: le sezioni secondarie (Statistiche, Conti, Gruppi, Impostazioni, Carte fedeltà) e le traduzioni inglesi si caricano solo quando servono.',
      'Risolto un piccolo bug nelle Statistiche: passando dalla vista di gennaio a quella dell\'intero anno i dati ora si aggiornano subito.',
    ],
    en: [
      'Faster startup: secondary sections (Statistics, Accounts, Groups, Settings, Loyalty cards) and English translations now load only when needed.',
      'Fixed a small bug in Statistics: switching between January and the full year view now updates the data right away.',
    ],
  },
  {
    version: '4.1.10', date: '2026-12-26',
    it: [
      'Budget mensili: nelle Statistiche puoi impostare un tetto globale o per categoria, con barra di avanzamento e avvisi all\'80% e al superamento.',
      'Statistiche per tag: nelle Statistiche vedi quanto hai speso o incassato per ciascun tag nel periodo.',
      'Statistiche nei Gruppi: nuova scheda con totale, numero spese, media, grafico per categoria e confronto pagato vs quota per persona.',
      'Annulla rapido: eliminando una transazione o una spesa di gruppo, o approvando una spesa Wallet, compare la barra «Annulla» invece del popup di conferma.',
      'Scorciatoie dell\'app: tenendo premuta l\'icona puoi aprire subito «Nuova spesa», «Nuovo split» o «Carte fedeltà».',
    ],
    en: [
      'Monthly budgets: in Statistics you can set a global or per-category limit, with a progress bar and warnings at 80% and when exceeded.',
      'Tag statistics: in Statistics you can see how much you spent or earned per tag in the selected period.',
      'Group statistics: new tab with total, expense count, average, category chart and paid vs share comparison per person.',
      'Quick Undo: deleting a transaction or group expense, or approving a Wallet expense, shows an «Undo» bar instead of a confirmation dialog.',
      'App shortcuts: long-pressing the app icon lets you jump straight to «New expense», «New split» or «Loyalty cards».',
    ],
  },
  {
    version: '4.1.9', date: '2026-12-26',
    it: [
      'Nuovo tipo di conto «Buoni pasto»: scegli il taglio del buono e il conto accetta solo importi multipli di quel taglio.',
      'Quando usi un conto «Buoni pasto», accanto all\'importo compaiono due frecce per scegliere quanti buoni usare.',
    ],
    en: [
      'New "Meal vouchers" account type: set the voucher value and the account only accepts multiples of it.',
      'When you use a "Meal vouchers" account, two arrows next to the amount let you choose how many vouchers to use.',
    ],
  },
  {
    version: '4.1.8', date: '2026-12-26',
    it: [
      'In famiglia si entra solo con un invito via email: il codice famiglia e il link da condividere non ci sono più. Chi è già in famiglia non deve fare nulla.',
      'Chi riceve l\'invito apre il link nell\'email e accede con quell\'account Google: il link funziona solo per la persona invitata.',
    ],
    en: [
      'You now join a family only through an email invitation: the family code and the shareable link are gone. If you are already in the family there is nothing to do.',
      'Whoever is invited opens the link in the email and signs in with that Google account: the link only works for the invited person.',
    ],
  },
  {
    version: '4.1.7', date: '2026-12-24',
    it: [
      'Nuove pagine pubbliche «Che cos\'è Money Duo» e «Termini di utilizzo», raggiungibili dalla schermata di accesso.',
    ],
    en: [
      'New public pages "What Money Duo is" and "Terms of use", reachable from the sign-in screen.',
    ],
  },
  {
    version: '4.1.6', date: '2026-12-24',
    it: [
      'Nell\'elenco dei conti il logo (o l\'icona) del conto sta a sinistra del nome.',
      'Il badge «fuori dal totale» ora sta sopra al saldo del conto.',
    ],
    en: [
      'In the accounts list, the account\'s logo (or icon) now sits to the left of its name.',
      'The "outside the total" badge now sits above the account balance.',
    ],
  },
  {
    version: '4.1.5', date: '2026-12-24',
    it: [
      'La ricerca del logo di un conto (e di una carta) ora cerca anche le singole parole del nome, non solo il nome completo.',
      'Oltre al logo ufficiale, trova l\'icona dell\'app collegata (dall\'App Store), di solito più aggiornata.',
      'Più risultati tra cui scegliere, con il nome sotto a ognuno.',
    ],
    en: [
      'Looking up the logo of an account (or a card) now also searches the single words of the name, not just the full name.',
      'Besides the official logo, it finds the related app icon (from the App Store), which is usually more up to date.',
      'More results to choose from, with the name under each one.',
    ],
  },
  {
    version: '4.1.4', date: '2026-12-24',
    it: [
      'Ogni conto può avere un logo: quando lo crei o lo modifichi lo cerchi online con il nome, oppure carichi un\'immagine.',
      'In alternativa scegli un colore e un\'icona per il conto, nello stesso stile di FM Coach.',
      'Nelle transazioni, al posto del nome del conto compare il suo badge con il logo o l\'icona (i conti senza logo né icona mostrano ancora il nome).',
    ],
    en: [
      'Every account can have a logo: when you create or edit it, look it up online by name or upload an image.',
      'Alternatively, pick a colour and an icon for the account, in the same style as FM Coach.',
      'In transactions, the account name is replaced by its badge with the logo or icon (accounts with no logo or icon still show the name).',
    ],
  },
  {
    version: '4.1.3', date: '2026-12-24',
    it: [
      'Conti: il tasto + per aggiungere un conto ora è in alto, vicino alle notifiche.',
      'Puoi riordinare i conti dentro ogni gruppo con il tasto in alto (frecce su e giù).',
      'In ogni gruppo i conti personali stanno in alto e i comuni sotto, in una sezione che si può chiudere.',
      '«Fuori dal totale» ora è un piccolo badge con solo il simbolo.',
      'I nomi lunghi dei conti ora si leggono su due righe.',
    ],
    en: [
      'Accounts: the + button to add an account is now at the top, next to notifications.',
      'You can reorder accounts within each group with the button at the top (up and down arrows).',
      'In each group, personal accounts come first and shared ones below, in a collapsible section.',
      '"Outside the total" is now a small badge with just the symbol.',
      'Long account names are now readable on two lines.',
    ],
  },
  {
    version: '4.1.2', date: '2026-12-24',
    it: [
      'Nuovo aspetto in stile Material 3 Expressive: colori generati dall\'arancio di Mochi, carattere Google Sans Flex, angoli e animazioni più morbidi.',
      'Tema scuro neutro, tra il nero e l\'antracite, senza dominanti di colore.',
      'Navigazione che si adatta allo schermo: barra in basso con le etichette sul telefono, barra laterale stretta sul tablet e menu laterale sul computer.',
      'Bottoni, campi con l\'etichetta che sale quando scrivi, interruttori e selettori nuovi, con l\'onda al tocco; le conferme ora sono finestre centrate e gli avvisi compaiono in basso.',
    ],
    en: [
      'New Material 3 Expressive look: colours generated from Mochi\'s orange, Google Sans Flex typeface, softer corners and animations.',
      'Neutral dark theme, between black and anthracite, with no colour cast.',
      'Navigation that adapts to the screen: bottom bar with labels on phones, a slim side rail on tablets and a side menu on computers.',
      'New buttons, text fields with a label that floats up as you type, switches and selectors, with a ripple on tap; confirmations are now centred dialogs and notices appear at the bottom.',
    ],
  },
  {
    version: '4.1.1', date: '2026-12-23',
    it: [
      'Impostazioni non è più una scheda nella barra in basso: la apri con il pulsante a ingranaggio in alto a destra nelle Transazioni, e torni indietro con la freccia in alto a sinistra.',
    ],
    en: [
      'Settings is no longer a tab in the bottom bar: open it with the gear button at the top right of Transactions, and go back with the arrow at the top left.',
    ],
  },
  {
    version: '4.1.0', date: '2026-12-23',
    it: [
      'Gruppi: un gruppo a cui ti invitano non entra più da solo nel tuo elenco. Compare in «Inviti da accettare» nella scheda Gruppi e lo accetti (o rifiuti) con un tocco; finché non accetti, non conta nei saldi e non viene toccato.',
      'Per invitare qualcuno in un gruppo scrivi la sua email Google, oppure scegli un membro della tua famiglia: il codice e il link d\'invito dei gruppi non ci sono più.',
      'Entrando nella scheda Gruppi, gli inviti e i gruppi accettati si aggiornano da soli, così anche i saldi in alto sono quelli giusti.',
    ],
    en: [
      'Groups: a group you are invited to no longer lands in your list on its own. It shows up under “Invites to accept” in the Groups tab and you accept or decline it with a tap; until you accept, it does not count in the balances and is left untouched.',
      'To invite someone to a group, type their Google email or pick a member of your family: groups no longer have an invite code or link.',
      'When you open the Groups tab, invites and accepted groups refresh by themselves, so the balances at the top are up to date too.',
    ],
  },
  {
    version: '4.0.3', date: '2026-12-23',
    it: [
      'In alto a sinistra nella Home ora ci sono Mochi e Zenitsu insieme.',
      'Lo stato della sincronizzazione è diventato un bottone tondo accanto agli altri in alto a destra: nuvola con spunta verde se è tutto a posto, frecce gialle mentre sincronizza, avviso rosso se sei offline o c\'è un problema, puntino giallo se hai modifiche da inviare. Toccalo per sincronizzare subito.',
    ],
    en: [
      'Mochi and Zenitsu now sit together in the top left of Home.',
      'The sync status is now a round button next to the others at the top right: a cloud with a green tick when all is well, yellow arrows while syncing, a red alert when you are offline or something is wrong, a yellow dot when you have changes to send. Tap it to sync right away.',
    ],
  },
  {
    version: '4.0.2', date: '2026-12-23',
    it: [
      'Più sicurezza sulle notifiche: solo chi può modificare la famiglia o il gruppo può mandare notifiche agli altri membri.',
      'Il server rifiuta subito le richieste troppo grandi, invece di leggerle per intero prima di controllarle.',
    ],
    en: [
      'Safer notifications: only people who can edit the family or group can send notifications to the other members.',
      'The server now rejects oversized requests right away instead of reading them in full before checking them.',
    ],
  },
  {
    version: '4.0.1', date: '2026-12-23',
    it: [
      'Mochi e Zenitsu non stanno più sopra le schede di Home, Conti, dettaglio del conto, saldi e Impostazioni: più spazio ai tuoi numeri, come chiedono le linee guida Apple.',
      'I gattini restano nel benvenuto, negli stati vuoti e nella scelta del tema, con pose nuove per ogni momento: salutano all\'accesso e nella guida, dormono quando non c\'è nulla, cercano con la lente se una ricerca non trova niente, festeggiano quando i saldi tra voi sono in ordine e fanno la guardia al lucchetto quando l\'app è bloccata.',
      'Corretto: dopo aver scorso una pagina, cambiando scheda la barra delle schede non si blocca più un attimo prima di spostarsi.',
    ],
    en: [
      'Mochi and Zenitsu no longer sit on top of the Home, Accounts, account detail, balances and Settings cards: more room for your numbers, as Apple\'s guidelines suggest.',
      'The kittens stay in the welcome screen, empty states and theme picker, with new poses for each moment: they wave at sign-in and in the guide, sleep when there is nothing to show, search with a magnifying glass when a search finds nothing, celebrate when your balances are settled and guard the padlock when the app is locked.',
      'Fixed: after scrolling a page, switching tabs no longer makes the tab bar freeze for a moment before it moves.',
    ],
  },
  {
    version: '4.0.0', date: '2026-12-23',
    it: [
      'Nuovo design Liquid Glass di iOS 27: il vetro resta solo su barre, pulsanti, fogli e menu, più leggibile e con un filo di luce e un bordo che lo staccano da qualsiasi sfondo; il contenuto sta su superfici pulite.',
      'La barra delle schede si rimpicciolisce mentre scorri e torna piena quando risali; la barra in alto diventa vetro uniforme quando il contenuto le passa sotto.',
      'Carattere di sistema SF Pro come nelle app Apple, con gli importi grandi in SF Pro Rounded; schede con angoli più ampi.',
      'Filtri delle statistiche (Tutti, Condivisi, persone) e barra laterale su computer con una lente di vetro che scivola sulla voce scelta; selettore del mese in un menu di vetro.',
      'Fogli che si aprono e si chiudono con la curva fluida di iOS, sfondo scurito con delicatezza; pulsanti che si schiacciano appena quando li tocchi.',
    ],
    en: [
      'New iOS 27 Liquid Glass design: glass is kept for bars, buttons, sheets and menus, easier to read, with a rim of light and an edge that lift it off any background; content sits on clean surfaces.',
      'The tab bar shrinks while you scroll and comes back when you scroll up; the top bar turns into uniform glass when content passes under it.',
      'SF Pro system font like Apple apps, with large amounts in SF Pro Rounded; cards with wider corners.',
      'Statistics filters (All, Shared, people) and the desktop sidebar have a glass lens that slides onto the chosen item; the month picker opens in a glass menu.',
      'Sheets open and close with the fluid iOS curve over a gently dimmed background; buttons squeeze slightly when you tap them.',
    ],
  },
  {
    version: '3.36.0', date: '2026-12-23',
    it: [
      'Moduli in stile iOS 27: le righe sono raccolte in gruppi di vetro chiaro con angoli ampi, i campi non hanno più il bordo netto e si illuminano nel colore del tema quando li tocchi.',
      'Fogli più morbidi: angoli più arrotondati, staccati dai bordi dello schermo quando non sono a tutto schermo, titolo al centro e ✕ in un cerchio di vetro.',
      'Interruttori più larghi con il cursore bianco a pillola, che si allunga mentre lo tocchi; tasti della calcolatrice e categorie più chiari in modalità scura.',
    ],
    en: [
      'iOS 27-style forms: rows are grouped in light glass sections with wide corners, fields no longer have a hard border and light up in the theme colour when you tap them.',
      'Softer sheets: rounder corners, lifted off the screen edges when not full screen, centred title and ✕ in a glass circle.',
      'Wider switches with a white pill knob that stretches while you touch it; calculator keys and categories are lighter in dark mode.',
    ],
  },
  {
    version: '3.35.0', date: '2026-12-23',
    it: [
      'Pulsanti in stile Liquid Glass più fedele: vetro chiaro e trasparente, con un filo di luce sul bordo, anche in modalità scura.',
      'Animazioni più «liquide»: quando tocchi un pulsante il vetro si gonfia e si accende di luce dal punto toccato, poi torna a posto con un rimbalzo; fogli, selettori e menu del «+» si muovono con una molla elastica.',
    ],
    en: [
      'Buttons with a more faithful Liquid Glass look: light, see-through glass with a thin rim of light, in dark mode too.',
      'More "liquid" animations: tapping a button makes the glass swell and light up from where you touched, then spring back; sheets, selectors and the "+" menu move with an elastic spring.',
    ],
  },
  {
    version: '3.34.0', date: '2026-12-22',
    it: [
      'Nei moduli (nuova transazione, split, conto, categoria, spesa di gruppo, modifica gruppo) «Annulla» (✕) e «Salva» (✓) sono ora in alto, come nelle altre app. «Elimina» resta in basso.',
    ],
    en: [
      'In forms (new transaction, split, account, category, group expense, edit group) «Cancel» (✕) and «Save» (✓) are now at the top, like in other apps. «Delete» stays at the bottom.',
    ],
  },
  {
    version: '3.33.0', date: '2026-12-22',
    it: [
      'L\'app si aggiorna da sola: la versione nuova si applica all\'apertura o quando l\'app va in background, senza dover toccare «Aggiorna». Se hai un foglio aperto o stai scrivendo, aspetta e non perdi nulla.',
    ],
    en: [
      'The app now updates itself: the new version is applied when you open it or when it goes to the background, without tapping «Update». If a sheet is open or you are typing, it waits so you lose nothing.',
    ],
  },
  {
    version: '3.32.0', date: '2026-12-21',
    it: [
      'Il «Pareggia Split» dei saldi tra i membri ora comprende anche i gruppi: l\'importo proposto è il totale con la persona e il pagamento viene segnato anche in ciascun gruppo, così i saldi dei gruppi si azzerano.',
    ],
    en: [
      '«Settle Split» in the balances between members now includes the groups: the proposed amount is the total with the person and the payment is also recorded in each group, so the group balances go to zero.',
    ],
  },
  {
    version: '3.31.0', date: '2026-12-21',
    it: [
      'Quando apri la scheda Gruppi, tutti i gruppi si sincronizzano da soli: i saldi in cima sono aggiornati senza dover entrare in ogni gruppo.',
    ],
    en: [
      'When you open the Groups tab, all groups now sync on their own: the balances at the top are up to date without opening each group.',
    ],
  },
  {
    version: '3.30.0', date: '2026-12-21',
    it: [
      'Nei «Saldi tra i membri» il riepilogo in alto mostra ora il totale con la persona: saldo della famiglia più tutti i gruppi.',
    ],
    en: [
      'In «Balances between members» the summary at the top now shows the total with the person: family balance plus all groups.',
    ],
  },
  {
    version: '3.29.0', date: '2026-12-21',
    it: [
      'Se una persona con cui hai un saldo in un gruppo fa parte della tua famiglia, il saldo compare nei «Saldi tra i membri» della pagina Gruppi, con una riga per ogni gruppo.',
    ],
    en: [
      'If someone you have a balance with in a group is part of your family, the balance now shows in «Balances between members» on the Groups page, with one row per group.',
    ],
  },
  {
    version: '3.28.0', date: '2026-12-21',
    it: [
      'Nella pagina Gruppi, sopra i gruppi, ora vedi chi ti deve dei soldi e a chi ne devi tu, sommando tutti i gruppi attivi.',
    ],
    en: [
      'On the Groups page, above the groups, you now see who owes you money and who you owe, adding up all active groups.',
    ],
  },
  {
    version: '3.27.0', date: '2026-12-20',
    it: [
      'Nelle Statistiche c\'è il nuovo interruttore «Escludi importo splittato»: se attivo, per le spese divise che hai pagato conta solo la tua quota, senza la parte degli altri.',
    ],
    en: [
      'Statistics has a new «Exclude split amount» switch: when on, for split expenses you paid only your own share counts, without the other people\'s part.',
    ],
  },
  {
    version: '3.26.0', date: '2026-12-18',
    it: [
      'Le spese di Apple Wallet non si perdono più se chiudi l\'app subito dopo averle ricevute: restano sul server finché non sono salvate su Drive, e alla prossima apertura vengono importate di nuovo (senza doppioni).',
    ],
    en: [
      'Apple Wallet expenses are no longer lost if you close the app right after they arrive: they stay on the server until they are saved to Drive, and are imported again the next time you open the app (without duplicates).',
    ],
  },
  {
    version: '3.25.0', date: '2026-12-18',
    it: [
      'Pagare con PayPal: l\'importo ora arriva già compilato anche nell\'app PayPal (prima andava riscritto a mano).',
      'Dopo aver pagato con PayPal non si torna più su una pagina bianca: resta una schermata che spiega come chiuderla e tornare a Money Duo per segnare il pagamento.',
    ],
    en: [
      'Paying with PayPal: the amount is now filled in in the PayPal app too (before, you had to type it again).',
      'After paying with PayPal you no longer come back to a blank page: a screen explains how to close it and go back to Money Duo to record the payment.',
    ],
  },
  {
    version: '3.24.0', date: '2026-12-16',
    it: [
      'Nell\'elenco delle transazioni un pareggio tra membri ora si legge come un\'uscita (in rosso, con il meno) per chi paga e come un\'entrata (in verde, con il più) per chi riceve, con l\'etichetta «Pareggio». Gli altri membri continuano a vederlo come trasferimento.',
    ],
    en: [
      'In the transaction list a settlement between members now reads as an expense (red, with a minus) for the payer and as income (green, with a plus) for the receiver, labelled «Settlement». Other members still see it as a transfer.',
    ],
  },
  {
    version: '3.23.0', date: '2026-12-16',
    it: [
      'I gruppi condivisi con te tornano da soli nell\'elenco quando apri la sezione Gruppi, anche dopo essere uscito da Google, su un telefono nuovo o se il browser ha cancellato i dati. In fondo all\'elenco c\'è anche «Cerca i gruppi condivisi con me» per cercarli subito.',
    ],
    en: [
      'Groups shared with you come back to the list on their own when you open the Groups section, even after signing out of Google, on a new phone or if the browser cleared its data. At the bottom of the list there is also «Find groups shared with me» to look for them right away.',
    ],
  },
  {
    version: '3.22.0', date: '2026-12-16',
    it: [
      'Nuovo design della parte alta della pagina iniziale, nello stile Liquid Glass di Apple: in alto i pulsanti raggruppati (Cerca e Filtri, Carte fedeltà e Notifiche), il mese come titolo grande da toccare per scegliere il periodo, con le frecce accanto, e Tutti / Condivisi / persone come selettore a segmenti.',
      'Il bilancio del mese ora è in grande, con entrate e uscite sotto e il confronto delle uscite con il mese prima (fino allo stesso giorno, se guardi il mese in corso).',
      'Sotto il bilancio vedi subito cosa c\'è da fare: le spese arrivate da Apple Wallet da sistemare (toccando si apre la prima) e quanto devi o ti devono gli altri membri.',
    ],
    en: [
      'New design for the top of the home page, in Apple\'s Liquid Glass style: grouped buttons at the top (Search and Filters, Loyalty cards and Notifications), the month as a large title you tap to choose the period, with arrows next to it, and All / Shared / people as a segmented control.',
      'The month balance is now large, with income and expenses below it and a comparison of expenses with the previous month (up to the same day, if you are looking at the current month).',
      'Below the balance you see right away what needs doing: Apple Wallet expenses to review (tap to open the first one) and how much you owe or are owed by the other members.',
    ],
  },
  {
    version: '3.20.0', date: '2026-12-16',
    it: [
      'I pareggi verso un Conto Split ora compaiono tra le transazioni sia di chi paga sia di chi riceve, così chi riceve può aprirli e mettere il conto su cui sono arrivati davvero i soldi. Restano fuori dai totali del mese e dalle statistiche.',
    ],
    en: [
      'Settlements to a Split account now show up in the transactions of both the payer and the receiver, so the receiver can open them and set the account the money actually arrived on. They stay out of the monthly totals and the statistics.',
    ],
  },
  {
    version: '3.19.0', date: '2026-12-16',
    it: [
      'Pareggiare i «Saldi tra i membri» con «Rimborsa» (o PayPal) ora prepara un trasferimento dal tuo conto, che puoi scegliere, verso il Conto Split di chi riceve i soldi. Chi riceve poi lo modifica e mette il conto su cui li ha davvero ricevuti. Se non ha ancora un Conto Split, si propone il suo conto personale.',
    ],
    en: [
      'Settling «Balances between members» with «Repay» (or PayPal) now prepares a transfer from your account, which you can choose, to the receiver\'s Split account. The receiver then edits it and picks the account the money actually arrived on. If they don\'t have a Split account yet, their personal account is suggested.',
    ],
  },
  {
    version: '3.18.0', date: '2026-12-16',
    it: [
      'Più sicurezza per famiglie e gruppi: il codice e il link d\'invito ora contengono una chiave segreta. Quando togli qualcuno, la chiave cambia da sola e chi è stato tolto non può rientrare con il vecchio codice. Il capofamiglia può anche cambiarla a mano da Impostazioni → Famiglia → «Cambia codice». I vecchi codici fatti solo dall\'ID del file non bastano più per entrare: condividi quello nuovo.',
      'Accesso persistente più sicuro: l\'app accetta il ritorno dal login solo se l\'accesso è partito da questo dispositivo, così un link preparato da altri non può collegarla al loro account Google.',
    ],
    en: [
      'More security for families and groups: the invite code and link now include a secret key. When you remove someone the key changes on its own, so whoever was removed cannot rejoin with the old code. The family owner can also change it by hand from Settings → Family → «Change code». Old codes made of just the file ID are no longer enough to join: share the new one.',
      'Safer persistent sign-in: the app accepts the return from sign-in only if the sign-in started on this device, so a link prepared by someone else cannot connect it to their Google account.',
    ],
  },
  {
    version: '3.17.0', date: '2026-12-15',
    it: [
      'Quando scrivi l\'importo di una transazione o di una spesa da dividere, al posto del tastierino del telefono compare una calcolatrice: cifre, virgola e le quattro operazioni (+ − × ÷). Sotto l\'importo vedi subito il risultato; con «=», con «OK» o passando a un altro campo il conto diventa l\'importo.',
    ],
    en: [
      'When you enter the amount of a transaction or of an expense to split, a calculator replaces the phone keypad: digits, decimal point and the four operations (+ − × ÷). The result shows right under the amount; with «=», «OK» or by moving to another field the calculation becomes the amount.',
    ],
  },
  {
    version: '3.16.0', date: '2026-12-17',
    it: [
      'Informativa sulla privacy rinnovata, in italiano e in inglese: chi è il titolare, quali dati usa l\'app e perché, per quanto tempo li tiene il server, a quali servizi arrivano (Google, GitHub, Cloudflare, Wikimedia), i tuoi diritti e la sezione sui cookie (l\'app non usa cookie di profilazione né statistiche, quindi niente banner).',
      'La schermata di accesso ha il collegamento all\'informativa, così la puoi leggere prima di entrare.',
    ],
    en: [
      'Renewed privacy notice, in Italian and English: who the controller is, what data the app uses and why, how long the server keeps it, which services receive it (Google, GitHub, Cloudflare, Wikimedia), your rights and the cookie section (the app uses no profiling cookies or analytics, so no banner).',
      'The sign-in screen links to the notice, so you can read it before you sign in.',
    ],
  },
  {
    version: '3.15.0', date: '2026-12-17',
    it: [
      'Apple Wallet, esercenti associati: la spesa che arriva prende i dati della transazione scelta ma resta sulla carta con cui hai pagato davvero (il suo conto), non su quella della transazione scelta. Se quella carta non è ancora associata a un conto, la spesa arriva «da completare» e va al conto giusto appena associ la carta.',
    ],
    en: [
      'Apple Wallet, linked merchants: the incoming expense takes the details of the chosen transaction but stays on the card you actually paid with (its account), not the chosen transaction\'s one. If that card is not linked to an account yet, the expense arrives «to complete» and moves to the right account as soon as you link the card.',
    ],
  },
  {
    version: '3.14.0', date: '2026-12-17',
    it: [
      'Apple Wallet, «I tuoi esercenti»: ora associ un esercente a qualsiasi transazione, non solo ai preferiti. Tocca «Da associare» e si apre l\'elenco delle transazioni come in Transazioni, con ricerca e filtri: scegline una e le spese di quell\'esercente arriveranno compilate come quella (con l\'importo pagato) e già approvate. Gli esercenti già legati a un preferito restano come sono.',
    ],
    en: [
      'Apple Wallet, «Your merchants»: you can now link a merchant to any transaction, not just favourites. Tap «To link» and the list of transactions opens like in Transactions, with search and filters: pick one and that merchant\'s expenses will arrive filled in like it (with the amount paid) and already approved. Merchants already linked to a favourite stay as they are.',
    ],
  },
  {
    version: '3.13.0', date: '2026-12-17',
    it: [
      'I «Saldi tra i membri» si spostano dalle Statistiche alla scheda Gruppi: in cima trovi chi deve cosa a chi (con Rimborsa, Pareggia Split e PayPal), e sotto, in «I tuoi gruppi», l\'elenco dei gruppi.',
    ],
    en: [
      'The «Balances between members» move from Statistics to the Groups tab: at the top you see who owes what to whom (with Repay, Settle Split and PayPal), and below, under «Your groups», the list of groups.',
    ],
  },
  {
    version: '3.12.0', date: '2026-12-16',
    it: [
      'Impostazioni: la sezione «Info App» diventa «Info sull\'app», fatta come in Trainer Team e Marziali Trainer: logo, nome e versione, la riga «Novità» con il tasto «Apri», e la scheda «Creata da» con il tuo nome e i pulsanti LinkedIn, Instagram e GitHub.',
    ],
    en: [
      'Settings: the «App Info» section becomes «App info», built like in Trainer Team and Marziali Trainer: logo, name and version, the «What\'s new» row with an «Open» button, and the «Created by» card with your name and the LinkedIn, Instagram and GitHub buttons.',
    ],
  },
  {
    version: '3.11.0', date: '2026-12-15',
    it: [
      'Aggiornamenti: quando esce una versione nuova, in cima all\'app compare «È disponibile una nuova versione» con il tasto «Aggiorna». Lo tocchi quando vuoi (così non perdi ciò che stai scrivendo) e l\'app si ricarica con la versione nuova.',
      'L\'app controlla da sola se c\'è un aggiornamento quando la riapri o torni su di essa, e ogni mezz\'ora mentre resta aperta.',
    ],
    en: [
      'Updates: when a new version is released, «A new version is available» appears at the top of the app with an «Refresh» button. Tap it whenever you like (so you do not lose what you are typing) and the app reloads with the new version.',
      'The app checks for updates by itself when you reopen it or come back to it, and every half hour while it stays open.',
    ],
  },
  {
    version: '3.10.0', date: '2026-12-14',
    it: [
      'Info App: i tasti LinkedIn, Instagram e GitHub ora stanno tutti sulla stessa riga, di uguale larghezza, con l\'icona sopra il nome.',
    ],
    en: [
      'App info: the LinkedIn, Instagram and GitHub buttons now sit on one row, all the same width, with the icon above the name.',
    ],
  },
  {
    version: '3.9.0', date: '2026-12-13',
    it: [
      'Info App: i tasti LinkedIn e Instagram ora hanno la loro icona e c\'è anche il collegamento a GitHub.',
      'Gruppi, scorrimento: scorrendo una spesa verso sinistra compaiono «Modifica» ed «Elimina»; scorrendo un gruppo nell\'elenco compaiono «Fissa» (o «Stacca») e «Archivia» (o «Ripristina»). Il gruppo fissato ora si riconosce dalla puntina accanto al nome.',
    ],
    en: [
      'App info: the LinkedIn and Instagram buttons now have their icons, and there is a GitHub link too.',
      'Groups, swiping: swiping an expense to the left shows «Edit» and «Delete»; swiping a group in the list shows «Pin» (or «Unpin») and «Archive» (or «Restore»). A pinned group is now recognised by the pin next to its name.',
    ],
  },
  {
    version: '3.8.0', date: '2026-12-12',
    it: [
      'Sistemato su iPhone: toccando «Ho un codice» (nei Gruppi) o il campo del codice famiglia, la pagina si ingrandiva e la scheda restava tagliata a destra. Ora il campo ha la dimensione giusta e la schermata resta intera.',
    ],
    en: [
      'Fixed on iPhone: tapping «I have a code» (in Groups) or the family code field zoomed the page in and left the sheet cut off on the right. The field now has the right size and the screen stays whole.',
    ],
  },
  {
    version: '3.7.0', date: '2026-12-11',
    it: [
      'Gruppi, pagare un debito: in Saldi, dove sei tu a dover dei soldi, il pulsante diventa «Paga». Se chi deve ricevere ha indicato il suo PayPal (Impostazioni del gruppo → Persone → «Il tuo PayPal»), puoi pagarlo con PayPal con l\'importo già impostato; poi torni nell\'app e confermi il pagamento.',
      'Gruppi, elenco: puoi fissare un gruppo in alto con la puntina, gli altri sono ordinati dall\'attività più recente, e in ogni gruppo vedi subito quanto ti devono o quanto devi (si aggiorna quando il gruppo si sincronizza).',
      'Gruppi, cronologia: in Impostazioni del gruppo → Cronologia vedi chi ha aggiunto, modificato o eliminato una spesa o un pagamento, e quando (le ultime 200 modifiche, a partire da ora).',
      'Gruppi, commenti: aprendo una spesa puoi scrivere dei commenti visibili a tutte le persone del gruppo, ad esempio a cosa si riferisce. Puoi eliminare solo i tuoi.',
      'Gruppi, categoria e scontrino: ogni spesa può avere una categoria (cibo, trasporti, alloggio, svago, shopping, altro) e la foto dello scontrino, ridotta per non appesantire il gruppo. Si vedono nell\'elenco delle spese.',
      'Gruppi, riepilogo: in Saldi, il pulsante «Riepilogo» mostra totale, spesa media a persona, chi ha anticipato di più, la spesa più grande, l\'andamento giorno per giorno e per categoria, e puoi condividerlo come immagine a fine viaggio.',
      'Sistemato: la foto-icona di un gruppo non veniva mantenuta quando il gruppo si riapriva da Drive su un altro dispositivo; ora resta.',
    ],
    en: [
      'Groups, paying a debt: in Balances, where you are the one who owes money, the button becomes «Pay». If the person to be paid has added their PayPal (group settings → People → «Your PayPal»), you can pay them with PayPal with the amount already set; then you come back to the app and confirm the payment.',
      'Groups, list: you can pin a group to the top with the pin, the others are sorted by most recent activity, and each group shows right away how much you are owed or you owe (it updates when the group syncs).',
      'Groups, history: in group settings → History you see who added, edited or deleted an expense or a payment, and when (the last 200 changes, starting from now).',
      'Groups, comments: opening an expense you can write comments visible to everyone in the group, for example what it refers to. You can only delete your own.',
      'Groups, category and receipt: every expense can have a category (food, transport, lodging, fun, shopping, other) and a photo of the receipt, shrunk so it does not weigh the group down. They show in the expenses list.',
      'Groups, summary: in Balances, the «Summary» button shows the total, average spend per person, who paid the most upfront, the biggest expense, the day-by-day trend and the split by category, and you can share it as an image at the end of the trip.',
      'Fixed: a group\'s photo icon was not kept when the group was reopened from Drive on another device; it now stays.',
    ],
  },
  {
    version: '3.6.0', date: '2026-12-10',
    it: [
      'Gruppi: ora ogni gruppo può avere una foto-icona. Chi ha creato il gruppo la sceglie da «Modifica il gruppo» (Impostazioni del gruppo → Gruppo): la foto viene ritagliata al centro e mostrata rotonda, nell\'elenco dei gruppi e in cima al gruppo, e la vedono tutti i partecipanti. Puoi cambiarla o toglierla quando vuoi.',
      'Sistemato: modificando nome o date di un gruppo, «Semplifica debiti» restava spento; ora l\'impostazione viene mantenuta.',
    ],
    en: [
      'Groups: every group can now have a photo icon. The group\'s creator picks it from «Edit the group» (group settings → Group): the photo is cropped to the centre and shown round, in the groups list and at the top of the group, and every participant sees it. You can change or remove it any time.',
      'Fixed: editing a group\'s name or dates used to turn «Simplify debts» off; the setting is now kept.',
    ],
  },
  {
    version: '3.5.0', date: '2026-12-09',
    it: [
      'I nuovi database (della famiglia e dei gruppi) non finiscono più nella pagina principale del tuo Google Drive: l\'app li crea nella cartella «_duoDB/moneyduo» e, se non c\'è, la crea lei.',
      'I database che hai già restano dove sono: non vengono spostati. Quando crei una famiglia puoi ancora toccare «Cambia» per scegliere un\'altra cartella o il tuo Drive principale.',
    ],
    en: [
      'New databases (for your family and for groups) no longer land in the main page of your Google Drive: the app creates them in the «_duoDB/moneyduo» folder and creates the folder if it is missing.',
      'Databases you already have stay where they are: they are not moved. When you create a family you can still tap «Change» to pick another folder or your main Drive.',
    ],
  },
  {
    version: '3.4.0', date: '2026-12-08',
    it: [
      'Gruppi: nuovo interruttore «Semplifica debiti» in Saldi, che solo chi ha creato il gruppo può attivare o spegnere. Di solito i saldi mostrano chi deve a chi per ogni spesa: Anna deve 10 a Luca, Luca deve 10 a Marco. Con «Semplifica debiti» l\'app guarda quanto ognuno deve dare o ricevere in tutto il gruppo e propone il minor numero di pagamenti: Anna paga 10 direttamente a Marco e Luca non deve più niente.',
      'Con «Semplifica debiti» nessuno paga o riceve una cifra diversa da prima: cambiano solo le coppie, quindi i pagamenti sono al massimo uno in meno delle persone (con 4 persone, al massimo 3). Puoi spegnerlo quando vuoi e tornare ai saldi spesa per spesa; vale per tutto il gruppo, e chi non l\'ha creato vede solo un avviso.',
      'Gruppi: le impostazioni del gruppo (nome e date, inviti, persone, chiusura, eliminazione) si cambiano solo da chi l\'ha creato; gli altri possono archiviarlo o uscirne, e la scheda lo spiega.',
    ],
    en: [
      'Groups: new «Simplify debts» switch in Balances, which only the group\'s creator can turn on or off. Normally the balances show who owes whom for each expense: Anna owes Luca 10, Luca owes Marco 10. With «Simplify debts» the app looks at how much each person has to pay or receive across the whole group and suggests the fewest payments: Anna pays Marco 10 directly and Luca owes nothing.',
      'With «Simplify debts» nobody pays or receives a different total than before: only the pairs change, so there are at most one fewer payments than people (with 4 people, at most 3). You can turn it off any time and go back to expense-by-expense balances; it applies to the whole group, and members who did not create it only see a notice.',
      'Groups: the group\'s settings (name and dates, invitations, people, closing, deletion) can only be changed by its creator; the others can archive it or leave, and the tab says so.',
    ],
  },
  {
    version: '3.3.0', date: '2026-12-07',
    it: [
      'Gruppi: in alto, a destra, c\'è ora il pulsante con l\'ingranaggio per le impostazioni del gruppo, vicino allo stato della sincronizzazione. Spese e Saldi sono un selettore a segmenti.',
      'Gruppi: il titolo sta sotto, su tutta la larghezza, così i nomi lunghi si leggono per intero.',
    ],
    en: [
      'Groups: at the top right there is now a gear button for the group\'s settings, next to the sync status. Expenses and Balances are a segmented control.',
      'Groups: the title sits below, across the full width, so long names can be read in full.',
    ],
  },
  {
    version: '3.2.0', date: '2026-12-07',
    it: [
      'I Gruppi sono ora una sezione dell\'app: li trovi nella barra in basso, insieme a Transazioni, Statistiche, Conti e Impostazioni (sul computer, nel menu a sinistra). Non c\'è più il pulsante «Gruppi» sopra le Transazioni.',
      'Nella guida all\'uso c\'è un passo dedicato ai Gruppi.',
      'Nuova icona di Money Duo: i due gattini su sfondo blu notte e oro. Su iPhone, per vederla nella schermata Home, togli l\'icona vecchia e aggiungi di nuovo l\'app.',
      'In Impostazioni la scheda «Info App» è ora l\'ultima.',
    ],
    en: [
      'Groups are now a section of the app: you find them in the bottom bar, together with Transactions, Statistics, Accounts and Settings (on a computer, in the left menu). The «Groups» button above Transactions is gone.',
      'The user guide has a step dedicated to Groups.',
      'New Money Duo icon: the two kittens on a midnight-blue and gold background. On iPhone, to see it on your Home Screen, remove the old icon and add the app again.',
      'In Settings the «App Info» section is now the last one.',
    ],
  },
  {
    version: '3.1.0', date: '2026-12-06',
    it: [
      'Effetto vetro più trasparente, come nelle linee guida Apple: barra delle schede, pulsanti, fogli e avvisi lasciano vedere e sfocare ciò che hanno dietro, con più luce sui bordi. Lo sfondo ha macchie di colore più vive da rifrangere. Il testo resta ben leggibile; con «Riduci trasparenza» il vetro diventa pieno come prima.',
    ],
    en: [
      'A more transparent glass effect, as in Apple\'s guidelines: the tab bar, buttons, sheets and alerts let you see and blur what is behind them, with more light on the edges. The background has livelier colour blobs to refract. Text stays easy to read; with «Reduce Transparency» the glass becomes solid as before.',
    ],
  },
  {
    version: '3.0.0', date: '2026-12-05',
    it: [
      'Nuovo design «Liquid Glass» in tutta l\'app, seguendo le linee guida di Apple: il vetro è solo lo strato che galleggia sopra il contenuto (barra delle schede, pulsanti in alto, tasto +, selettori, fogli e avvisi); carte ed elenchi restano superfici normali, così si leggono bene.',
      'Pulsanti a capsula con una risposta al tocco a molla; il colore è riservato all\'azione principale e alla scelta attiva. L\'interruttore ha un cursore di vetro, e il tasto + fa uscire le sue voci con un\'animazione fluida.',
      'La pagina sfuma sotto la barra in alto quando scorri e sotto la barra delle schede. Con «Riduci trasparenza» o «Aumenta contrasto» il vetro diventa pieno e ben visibile; con «Riduci movimento» niente rimbalzi, solo dissolvenze.',
      'La guida all\'uso ora chiede anche se vuoi ricevere le notifiche; chi non ha mai deciso se riceverle se lo sente chiedere una volta, al prossimo accesso.',
      'Nuova sezione Impostazioni → «Info App»: versione, cronologia delle novità, guida all\'uso da rifare quando vuoi, come aggiungere l\'app alla schermata Home e i link LinkedIn e Instagram di chi l\'ha creata.',
    ],
    en: [
      'New «Liquid Glass» design across the whole app, following Apple\'s guidelines: glass is only the layer floating above the content (tab bar, top buttons, the + button, pickers, sheets and alerts); cards and lists stay normal surfaces so they read well.',
      'Capsule buttons with a springy response to touch; colour is reserved for the main action and the active choice. The switch has a glass knob, and the + button brings its items out with a fluid animation.',
      'The page fades under the top bar as you scroll and under the tab bar. With «Reduce Transparency» or «Increase Contrast» the glass becomes solid and clearly outlined; with «Reduce Motion» there are no bounces, only fades.',
      'The user guide now also asks whether you want notifications; if you have never decided about them, you will be asked once, the next time you open the app.',
      'New Settings section → «App Info»: version, the changelog, the user guide to redo whenever you like, how to add the app to the Home Screen, and the LinkedIn and Instagram links of its creator.',
    ],
  },
  {
    version: '2.3.0', date: '2026-12-06',
    it: [
      'Nuovo stile «Liquid Glass» più marcato: carte, pulsanti, campi, fogli e barre sono di vetro traslucido con luce sul bordo e ombre morbide, su uno sfondo con macchie di colore che si muovono piano (chiaro e scuro). Con «Riduci trasparenza» attivo sul telefono tornano superfici piene.',
    ],
    en: [
      'A more pronounced «Liquid Glass» look: cards, buttons, fields, sheets and bars are translucent glass with a light edge and soft shadows, over a background of slowly moving colour blobs (light and dark). With «Reduce Transparency» on, solid surfaces come back.',
    ],
  },
  {
    version: '2.2.0', date: '2026-12-05',
    it: [
      'Gruppi: sistemati i campi data e ora che su iPhone sbordavano dal modulo (modifica del gruppo e nuova spesa).',
      'Gruppi: la scheda «Persone» ora si chiama «Impostazioni» e le sue sezioni (Persone, Invita, Gruppo) si aprono e si chiudono toccandole. Le schede del gruppo (Spese, Saldi, Impostazioni) hanno ora lo stile a pillole, come i pulsanti Carte fedeltà e Gruppi.',
      'Nuova guida all\'uso: la prima volta che apri l\'app ti accompagna per le schede principali, e include come aggiungere Money Duo alla schermata Home (iPhone, Android o computer). La rivedi quando vuoi da Impostazioni → «Guida all\'uso»; i soli passi dell\'installazione sono in «Aggiungi alla schermata Home».',
    ],
    en: [
      'Groups: fixed the date and time fields that overflowed the form on iPhone (edit group and new expense).',
      'Groups: the «People» tab is now called «Settings» and its sections (People, Invite, Group) open and close when tapped. The group tabs (Expenses, Balances, Settings) now have the pill style, like the Loyalty cards and Groups buttons.',
      'New user guide: the first time you open the app it walks you through the main tabs, and includes how to add Money Duo to your Home Screen (iPhone, Android or computer). You can see it again any time from Settings → «User guide»; just the installation steps are under «Add to Home Screen».',
    ],
  },
  {
    version: '2.1.0', date: '2026-12-04',
    it: [
      'Gruppi: il nome di ogni persona è il nome completo del suo account Google (per esempio «Emilio Amici», non più «emilio.amici95»). Chi ha già un gruppo lo vede corretto alla prossima sincronizzazione; un nome scelto a mano non viene cambiato.',
      'Gruppi: il creatore può modificare il nome e le date del gruppo (per esempio quelle del viaggio), da Persone → «Modifica nome e date». Le date compaiono sotto il nome e nell\'elenco dei gruppi.',
      'Gruppi: un gruppo si può eliminare solo se non ha nessuna transazione; se ha spese o pagamenti si può solo chiudere.',
      'Gruppi: puoi archiviare i gruppi vecchi (Persone → «Archivia il gruppo»): spariscono dall\'elenco e compaiono nella sezione «Archiviati», da cui li apri o li riporti tra i gruppi attivi. L\'archivio è solo di questo dispositivo: per gli altri non cambia nulla.',
    ],
    en: [
      'Groups: each person\'s name is the full name of their Google account (for example «Emilio Amici», no longer «emilio.amici95»). If you already have a group, it is corrected at the next sync; a name chosen by hand is not changed.',
      'Groups: the creator can edit the group\'s name and dates (for example the trip\'s), from People → «Edit name and dates». The dates appear under the name and in the groups list.',
      'Groups: a group can only be deleted if it has no transactions; if it has expenses or payments it can only be closed.',
      'Groups: you can archive old groups (People → «Archive the group»): they leave the list and appear in the «Archived» section, from which you open them or bring them back to the active groups. The archive is only on this device: nothing changes for the others.',
    ],
  },
  {
    version: '2.0.0', date: '2026-12-04',
    it: [
      'Money Duo 2.0: i Gruppi. Dal pulsante «Gruppi» (sotto le persone, nella pagina Transazioni) crei un gruppo temporaneo, per esempio per un viaggio o un evento, e dividi le spese con altre persone.',
      'Gli ospiti non hanno bisogno di una famiglia in Money Duo: li inviti con la loro email Google (o con un link) e fanno l\'accesso con il loro account Google. Vedono solo il gruppo, con le spese, i saldi («chi deve a chi») e i pagamenti.',
      'Chi ha la famiglia può registrare una spesa del gruppo dal proprio conto, oppure scegliere una spesa già presente nei suoi conti e portarla nel gruppo: la spesa resta tra le sue e mostra l\'etichetta del gruppo.',
      'Un gruppo si può chiudere a fine viaggio (resta leggibile) o eliminare; chi non è il creatore può uscirne. Il gruppo è un file nel Drive di chi lo crea.',
    ],
    en: [
      'Money Duo 2.0: Groups. From the «Groups» button (below the people tabs, on the Transactions page) you create a temporary group, for example for a trip or an event, and split expenses with other people.',
      'Guests don\'t need a family in Money Duo: you invite them with their Google email (or with a link) and they sign in with their Google account. They only see the group, with the expenses, the balances («who owes whom») and the payments.',
      'If you have a family, you can record a group expense from your own account, or pick an expense already on your accounts and bring it into the group: the expense stays among yours and shows the group label.',
      'A group can be closed at the end of the trip (it stays readable) or deleted; anyone who isn\'t the creator can leave it. The group is a file in the creator\'s Drive.',
    ],
  },
  {
    version: '1.0.64', date: '2026-12-04',
    it: [
      'Carte fedeltà: aprendo una carta si apre un foglio a tutta altezza, con il codice a barre in alto, grande e centrato (con lo stesso spazio bianco ai due lati), il numero sotto e i pulsanti in basso.',
    ],
    en: [
      'Loyalty cards: opening a card now shows a full-height sheet with the barcode at the top, large and centred (with the same white space on both sides), the number below and the buttons at the bottom.',
    ],
  },
  {
    version: '1.0.63', date: '2026-12-04',
    it: [
      'Carte fedeltà: il pulsante ora è una pillola nel colore dell\'app, nella pagina Transazioni sotto le persone, accanto al gattino (non è più un\'icona in alto).',
      'Carte fedeltà: 20 colori tra cui scegliere, più un colore a piacere con il selettore del telefono.',
      'Carte fedeltà: se il codice letto è un UPC-A (12 cifre), ora si salva come EAN-13 con lo 0 davanti, come è stampato su molte carte: il numero coincide e le barre sono identiche.',
    ],
    en: [
      'Loyalty cards: the button is now a pill in the app\'s accent colour, in the Transactions page below the people tabs, next to the kitten (no longer an icon at the top).',
      'Loyalty cards: 20 colours to choose from, plus any colour you like with the phone\'s colour picker.',
      'Loyalty cards: when the code read is a UPC-A (12 digits), it is now saved as an EAN-13 with a leading 0, as printed on many cards: the number matches and the bars are identical.',
    ],
  },
  {
    version: '1.0.62', date: '2026-12-03',
    it: [
      'Carte fedeltà: nuova terza via per aggiungerle, «Da una foto». Scegli una foto dalla galleria (per esempio lo screenshot di una carta digitale) e l\'app legge il QR o il codice a barre che c\'è nella foto.',
      'Carte fedeltà: quando salvi una carta nuova, l\'app cerca online il logo (per esempio «Coop») e te lo propone in un popup, da accettare oppure no. Online va solo il nome della carta. Il logo si può anche cercare, cambiare o togliere dalla modifica della carta.',
      'Aggiornamento tecnico: React 19.',
    ],
    en: [
      'Loyalty cards: a new third way to add them, «From a photo». Pick a photo from your gallery (for example a screenshot of a digital card) and the app reads the QR or barcode in the photo.',
      'Loyalty cards: when you save a new card, the app looks up its logo online (for example «Coop») and offers it in a popup, to accept or not. Only the card name is sent online. You can also look up, change or remove the logo when editing a card.',
      'Technical update: React 19.',
    ],
  },
  {
    version: '1.0.59', date: '2026-12-03',
    it: [
      'Nuove «Carte fedeltà»: in alto, nella pagina Transazioni, il pulsante con il codice a barre apre l\'elenco delle carte, comune a tutta la famiglia (le possono aggiungere, modificare ed eliminare tutti). Aprendo una carta compare il codice a barre grande da mostrare alla cassa.',
      'Per aggiungere una carta la inquadri con la fotocamera: il codice si legge da solo (barre e QR). Se la fotocamera non va, puoi scrivere il codice a mano.',
      'In alto a sinistra non c\'è più il quadrato dell\'icona: ci sono solo le mascotte, più grandi e senza sfondo.',
    ],
    en: [
      'New «Loyalty cards»: at the top of the Transactions page, the barcode button opens the list of cards, shared by the whole family (anyone can add, edit and delete them). Opening a card shows a large barcode to show at the checkout.',
      'To add a card, point the camera at it: the code is read by itself (bars and QR). If the camera doesn\'t work, you can type the code by hand.',
      'The square icon at the top left is gone: only the mascots remain, bigger and without a background.',
    ],
  },
  {
    version: '1.0.53', date: '2026-12-03',
    it: [
      'In Impostazioni c\'è la nuova voce «Privacy e contatti», che apre l\'informativa: dove stanno i tuoi dati, che l\'esportazione si crea sul dispositivo e come contattarmi (LinkedIn, Instagram o una segnalazione su GitHub).',
      'La barra in basso torna a essere una pillola flottante di vetro, solo con le icone e una «goccia» più chiara sulla voce attiva.',
    ],
    en: [
      'Settings has a new «Privacy and contact» entry that opens the privacy notice: where your data lives, that the export is created on your device and how to reach me (LinkedIn, Instagram or a GitHub issue).',
      'The bottom bar is a floating glass pill again, with icons only and a lighter «drop» on the active item.',
    ],
  },
  {
    version: '1.0.52', date: '2026-12-02',
    it: [
      'Nelle carte di credito, il conto da cui pareggiare si sceglie ora da un menu a tendina e ne basta uno solo (prima era un elenco di pulsanti con più scelte).',
    ],
    en: [
      'On credit cards, the account to settle from is now picked from a dropdown and only one is needed (before it was a list of buttons allowing several).',
    ],
  },
  {
    version: '1.0.51', date: '2026-12-02',
    it: [
      'Nuovo tipo di conto «Carta di credito». Nelle impostazioni della carta scegli i conti da cui pareggiare; poi, dall\'elenco conti (scorrendo la riga) o dal dettaglio della carta, «Pareggia» ti fa inserire l\'importo da trasferire da uno di quei conti per saldare la carta (l\'importo parte dal debito della carta). Le carte che avevi già restano di tipo «Carta»: per usare il pareggio cambia il tipo in Modifica conto.',
    ],
    en: [
      'New account type «Credit card». In the card\'s settings choose the accounts to settle from; then, from the accounts list (swipe the row) or from the card\'s detail, «Settle» lets you enter the amount to transfer from one of those accounts to pay off the card (the amount starts at the card\'s debt). Cards you already had stay as «Card»: to use settling, change the type in Edit account.',
    ],
  },
  {
    version: '1.0.50', date: '2026-11-30',
    it: [
      'Nelle transazioni il simbolo di Wallet sta sempre all\'estrema destra, dopo i badge dello split e i tag.',
    ],
    en: [
      'In transactions, the Wallet symbol is now always at the far right, after the split and tag badges.',
    ],
  },
  {
    version: '1.0.49', date: '2026-11-30',
    it: [
      'Transazioni più compatte: i badge dello split e i tag stanno in alto a destra, sopra l\'importo e accanto al simbolo di Wallet (se c\'è), invece che sotto il titolo.',
    ],
    en: [
      'More compact transactions: the split and tag badges now sit at the top right, above the amount and next to the Wallet symbol (if any), instead of under the title.',
    ],
  },
  {
    version: '1.0.48', date: '2026-11-30',
    it: [
      'Nella sezione Liquidità dei Conti, sopra il grafico c\'è solo l\'anno con le frecce: totale e variazione da inizio anno non sono più ripetuti.',
    ],
    en: [
      'In the Liquidity section of Accounts, above the chart there is now just the year with the arrows: the total and the change since the start of the year are no longer repeated.',
    ],
  },
  {
    version: '1.0.47', date: '2026-11-30',
    it: [
      'La liquidità nelle Statistiche ora torna con quella in Conti anche dopo un «Pareggia Split»: i soldi usciti dal tuo conto abbassano il grafico. Le spese, le entrate e le categorie continuano a ignorare i pareggi.',
      'Una sola sezione «Liquidità» in Conti, con totale, andamento da inizio anno, ripartizione per persona e grafico; la sezione Liquidità è stata tolta da Statistiche.',
    ],
    en: [
      'Liquidity in the Statistics now matches the one in Accounts even after a «Settle Split»: the money that left your account lowers the chart. Expenses, income and categories still ignore settlements.',
      'A single «Liquidity» section in Accounts, with the total, the trend since the start of the year, the split by person and the chart; the Liquidity section has been removed from Statistics.',
    ],
  },
  {
    version: '1.0.46', date: '2026-11-30',
    it: [
      'Il «Pareggia Split» non compare più tra le transazioni né nei conteggi, e non muove più il grafico della liquidità nelle statistiche. Lo ritrovi nel dettaglio dei conti coinvolti.',
      'La selezione delle persone in alto (Tutti, Condivisi, nomi) è più minimal: solo testo con una sottolineatura sulla voce scelta.',
      'Nuovo flag «Disponibile per i pagamenti» nei conti: se ne segni almeno uno, nelle nuove uscite compaiono solo i conti segnati (nelle entrate e nei trasferimenti restano tutti). Se non ne segni nessuno, tutto resta come prima.',
      'Nei conti, al posto di «Saldo iniziale» c\'è «Modifica saldo attuale»: scrivi il saldo reale e l\'app registra la differenza come «Rettifica saldo». Le rettifiche cambiano il saldo ma non contano nelle statistiche né nei totali.',
    ],
    en: [
      '«Settle Split» no longer shows up among the transactions or in the counts, and no longer moves the liquidity chart in the statistics. You can still find it in the details of the accounts involved.',
      'The people selector at the top (All, Shared, names) is more minimal: text only, with an underline on the selected one.',
      'New «Available for payments» flag on accounts: if you mark at least one, new expenses only list the marked accounts (income and transfers still list all of them). If you mark none, everything stays as before.',
      'On accounts, «Opening balance» is replaced by «Edit current balance»: enter the real balance and the app records the difference as a «Balance adjustment». Adjustments change the balance but do not count in the statistics or the totals.',
    ],
  },
  {
    version: '1.0.45', date: '2026-11-30',
    it: [
      'L\'icona dell\'app ha lo sfondo arancione (come Claude). Su iPhone, per vederla, elimina l\'app dalla schermata Home e aggiungila di nuovo da Safari.',
      'La lista delle transazioni è più compatta e leggibile: categoria e sottocategoria a sinistra, titolo e conto al centro, importo a destra; ogni giorno ha il numero in grande, il giorno della settimana e i totali di entrate e uscite.',
    ],
    en: [
      'The app icon now has an orange background (like Claude). On iPhone, to see it, delete the app from the Home Screen and add it again from Safari.',
      'The transaction list is more compact and readable: category and subcategory on the left, title and account in the middle, amount on the right; each day shows a large day number, the weekday and the totals of income and expenses.',
    ],
  },
  {
    version: '1.0.44', date: '2026-11-29',
    it: [
      'Nelle statistiche non compaiono più le spese divise pagate da altri: contano solo quelle che hai pagato tu (anche in parte). Scegliendo un\'altra persona nei filtri vedi le sue.',
      'Lo stesso vale per il riepilogo in cima alle Transazioni e per il totale di ogni giorno: le spese divise pagate da altri restano in elenco ma non vengono sommate.',
      'Nuovo pulsante «Pareggia Split» nei saldi tra i membri: scegli da quale tuo conto personale versare e quanto (anche solo una parte). I soldi vanno nel Conto Split di chi ricevi, quindi riducono il debito senza finire nelle statistiche.',
      'Scelta della categoria più comoda: una griglia a tre colonne; toccando una categoria si aprono subito sotto le sue sottocategorie e, scelta quella, il foglio si chiude da solo.',
      'Grafica più minimal su tutte le schermate: schede e pulsanti piatti, niente sfondo animato né effetti vetro, barra di navigazione piatta in basso, elenchi più compatti.',
    ],
    en: [
      'Split expenses paid by someone else no longer show up in the statistics: only the ones you paid for (even in part) count. Choose another person in the filters to see theirs.',
      'The same goes for the summary at the top of Transactions and each day\'s total: split expenses paid by someone else stay in the list but are not added up.',
      'New «Settle Split» button in the balances between members: choose which of your personal accounts to pay from and how much (even just part). The money goes to the Split account of the person you pay, so it reduces the debt without ending up in the statistics.',
      'More convenient category picker: a three-column grid; tapping a category opens its subcategories right below it and, once you pick one, the sheet closes by itself.',
      'More minimal look on every screen: flat cards and buttons, no animated background or glass effects, a flat navigation bar at the bottom, more compact lists.',
    ],
  },
  {
    version: '1.0.43', date: '2026-11-29',
    it: [
      'Dopo ogni aggiornamento compare «Cosa c\'è di nuovo» con le modifiche, e le trovi sempre in Impostazioni → Novità e versione.',
      'L\'app ora ha un numero di versione (1.0.43).',
    ],
    en: [
      'After every update, «What\'s new» shows the changes, and you can always find them in Settings → What\'s new and version.',
      'The app now has a version number (1.0.43).',
    ],
  },
  {
    version: '1.0.42', date: '2026-11-27',
    it: [
      'Le transazioni sui Conti Split non contano più nelle statistiche, nel riepilogo in cima alle Transazioni e nel totale di ogni giorno. I debiti tra i membri restano calcolati come prima.',
    ],
    en: [
      'Transactions on Split accounts no longer count in the statistics, in the summary at the top of Transactions or in each day\'s total. Debts between members are calculated as before.',
    ],
  },
  {
    version: '1.0.41', date: '2026-11-26',
    it: [
      'Nuovo «Conto Split»: un conto personale per ognuno, usato per dividere le spese. Il suo saldo è sempre zero e viene preselezionato quando paghi uno split. Si imposta da Conti → Modifica.',
    ],
    en: [
      'New «Split account»: one personal account per person, used to split expenses. Its balance is always zero and it is preselected when you pay a split. Set it from Accounts → Edit.',
    ],
  },
  {
    version: '1.0.40', date: '2026-11-26',
    it: [
      'La ricerca è molto più leggera anche con migliaia di movimenti: mostra 100 risultati per volta, con «Mostra altre», e il conteggio dei risultati.',
    ],
    en: [
      'Search is much lighter even with thousands of transactions: it shows 100 results at a time, with «Show more», and the number of results.',
    ],
  },
  {
    version: '1.0.39', date: '2026-11-26',
    it: [
      'La ricerca in alto cerca in tutte le transazioni, di ogni mese e anno, non solo nel periodo visualizzato.',
    ],
    en: [
      'The search at the top looks through all transactions, from every month and year, not just the period on screen.',
    ],
  },
  {
    version: '1.0.38', date: '2026-11-24',
    it: [
      'Blocco dell\'app: oltre a Face ID o impronta, scegli un codice di sblocco a 6 cifre da usare se la biometria non funziona. Chi aveva già attivato il blocco deve disattivarlo e riattivarlo per impostarlo.',
    ],
    en: [
      'App lock: besides Face ID or fingerprint, choose a 6-digit unlock code to use if biometrics don\'t work. If you already turned the lock on, turn it off and on again to set the code.',
    ],
  },
  {
    version: '1.0.37', date: '2026-11-24',
    it: [
      'Nuovo blocco dell\'app con Face ID o impronta, da Impostazioni → Sicurezza: si attiva all\'apertura e dopo 1 minuto in background.',
    ],
    en: [
      'New app lock with Face ID or fingerprint, from Settings → Security: it kicks in on opening and after 1 minute in the background.',
    ],
  },
]

export const APP_VERSION = RELEASES[0].version

const parts = (v: string): number[] => v.split('.').map((x) => Number.parseInt(x, 10) || 0)

/** <0 se a precede b, 0 se uguali, >0 se a segue b (confronto numerico: 1.0.9 < 1.0.10). */
export function compareVersions(a: string, b: string): number {
  const x = parts(a), y = parts(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d }
  return 0
}

/** Quante voci al massimo mostrare insieme dopo un aggiornamento che salta più versioni. */
const MAX_SHOWN = 5

/**
 * Novità da mostrare a chi ha visto l'ultima volta la versione `seen`: tutte quelle più recenti (al massimo 5).
 * Con `seen` null (prima volta) solo l'ultima.
 */
export function unseenReleases(seen: string | null, list: Release[] = RELEASES): Release[] {
  if (seen === null) return list.slice(0, 1)
  return list.filter((r) => compareVersions(r.version, seen) > 0).slice(0, MAX_SHOWN)
}

const KEY = 'moneyduo:seenVersion'
export const readSeenVersion = (): string | null => { try { return localStorage.getItem(KEY) } catch { return null } }
export const writeSeenVersion = (v: string = APP_VERSION): void => { try { localStorage.setItem(KEY, v) } catch { /* noop */ } }
