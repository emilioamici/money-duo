# Money Duo: regole per chi lavora sul codice

## Versioni e «Cosa c'è di nuovo» (obbligatorio a ogni pull request)
- Dalla 4.0.0 (design Liquid Glass di iOS 27) la versione è **4.0.N**: ogni pull request che porta novità per chi usa l'app sale di uno l'ultimo numero (4.0.1, 4.0.2…); si cambiano gli altri numeri solo quando lo decide il proprietario. (Dalla 2.0 alla 3.36 si saliva di versione minore; la 3.0.0 era il primo design Liquid Glass.) (Fino alla 1.0.64 la versione era 1.0.N con N il numero della pull request.)
- Ogni pull request che cambia qualcosa per chi usa l'app aggiunge **in cima** a `RELEASES` in `src/lib/releases.ts` una voce con la versione, la data e le novità **in italiano e in inglese** (stesso numero di righe, scritte per chi usa l'app, non per chi sviluppa).
- Nella stessa pull request porta `package.json` e `package-lock.json` (campo `version`, due punti) alla stessa versione. Un test (`src/lib/releases.test.ts`) controlla che coincidano con l'ultima voce.
- Le PR di Dependabot (solo dipendenze) non cambiano versione né novità: non seguono questa regola. A ogni merge su `main` un workflow crea il tag `v<versione>` e la GitHub Release con le novità della voce corrispondente (se manca la voce, il workflow fallisce).
- Dopo il deploy, l'app mostra le novità una sola volta a ogni utente (`moneyduo:seenVersion` in localStorage) e le tiene in Impostazioni → «Novità e versione».

## Altro
- Testi dell'app in italiano nel codice con `t('…')`; l'inglese sta in `src/i18n/en.ts` (un test controlla che non manchi nulla).
- Nessun dato personale nel repository.
