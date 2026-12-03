# Money Duo: regole per chi lavora sul codice

## Versioni e «Cosa c'è di nuovo» (obbligatorio a ogni pull request)
- La versione è **1.0.N**, dove **N è il numero della pull request**. Si passa alla 2.0 solo quando lo decide il proprietario.
- Ogni pull request che cambia qualcosa per chi usa l'app aggiunge **in cima** a `RELEASES` in `src/lib/releases.ts` una voce con la versione, la data e le novità **in italiano e in inglese** (stesso numero di righe, scritte per chi usa l'app, non per chi sviluppa).
- Nella stessa pull request porta `package.json` e `package-lock.json` (campo `version`, due punti) alla stessa versione. Un test (`src/lib/releases.test.ts`) controlla che coincidano con l'ultima voce.
- Il numero della pull request si conosce solo quando la si apre: prima di aprirla controlla il numero successivo (le pull request e le issue condividono la numerazione) e, se la voce non coincide, correggila con un commit prima di avvisare l'utente.
- Le PR di Dependabot (solo dipendenze) non cambiano versione né novità: non seguono questa regola. A ogni merge su `main` un workflow crea il tag `v<versione>` e la GitHub Release con le novità della voce corrispondente (se manca la voce, il workflow fallisce).
- Dopo il deploy, l'app mostra le novità una sola volta a ogni utente (`moneyduo:seenVersion` in localStorage) e le tiene in Impostazioni → «Novità e versione».

## Altro
- Testi dell'app in italiano nel codice con `t('…')`; l'inglese sta in `src/i18n/en.ts` (un test controlla che non manchi nulla).
- Nessun dato personale nel repository.
