/**
 * Riferimenti di chi ha creato l'app, mostrati in Impostazioni → Info sull'app (come in Trainer Team e Marziali Trainer).
 * Un campo vuoto non compare (i collegamenti devono iniziare con https://). Nome e collegamenti sono stati inseriti a richiesta del proprietario dell'app.
 */
export const ABOUT = {
  author: 'Emilio Amici',
  linkedin: 'https://www.linkedin.com/in/emilioamici',
  instagram: 'https://www.instagram.com/emilioamici',
  github: 'https://github.com/emilioamici',
}

export type AboutLinkId = 'linkedin' | 'instagram' | 'github'
export const aboutLinks = (a: typeof ABOUT = ABOUT): { id: AboutLinkId; label: string; url: string }[] =>
  ([
    { id: 'linkedin', label: 'LinkedIn', url: a.linkedin },
    { id: 'instagram', label: 'Instagram', url: a.instagram },
    { id: 'github', label: 'GitHub', url: a.github },
  ] as const).filter((l) => /^https:\/\//.test(l.url.trim())) as { id: AboutLinkId; label: string; url: string }[]
