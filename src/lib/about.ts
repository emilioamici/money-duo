/**
 * Riferimenti di chi ha creato l'app, mostrati in Impostazioni → Info sull'app (come in Trainer Team e Marziali Trainer).
 * Un campo vuoto non compare (i collegamenti devono iniziare con https://). Nome e collegamenti sono stati inseriti a richiesta del proprietario dell'app.
 */
export const ABOUT = {
  author: 'Emilio Amici',
  linkedin: 'https://www.linkedin.com/in/emilioamici',
  github: 'https://github.com/emilioamici',
}

export type AboutLinkId = 'linkedin' | 'github'
export const aboutLinks = (a: typeof ABOUT = ABOUT): { id: AboutLinkId; label: string; url: string }[] =>
  ([
    { id: 'linkedin', label: 'LinkedIn', url: a.linkedin },
    { id: 'github', label: 'GitHub', url: a.github },
  ] as const).filter((l) => /^https:\/\//.test(l.url.trim())) as { id: AboutLinkId; label: string; url: string }[]

/** Pagina iniziale delle app Duo (Zenitsu, Mochi e le loro app), collegata da «Info sull'app». */
export const DUO_APPS_URL = 'https://duoapps.it'
