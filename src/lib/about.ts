/**
 * Riferimenti di chi ha creato l'app, mostrati in Impostazioni → Info App.
 * Un campo vuoto non compare (i collegamenti devono iniziare con https://). Sono stati inseriti a richiesta del proprietario dell'app.
 */
export const ABOUT = {
  author: '',
  linkedin: 'https://www.linkedin.com/in/emilioamici',
  instagram: 'https://www.instagram.com/emilioamici',
}

export type AboutLinkId = 'linkedin' | 'instagram'
export const aboutLinks = (a: typeof ABOUT = ABOUT): { id: AboutLinkId; label: string; url: string }[] =>
  ([
    { id: 'linkedin', label: 'LinkedIn', url: a.linkedin },
    { id: 'instagram', label: 'Instagram', url: a.instagram },
  ] as const).filter((l) => /^https:\/\//.test(l.url.trim())) as { id: AboutLinkId; label: string; url: string }[]
