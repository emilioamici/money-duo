/**
 * Riferimenti di chi ha creato l'app, mostrati in Impostazioni → Info App.
 * Un campo vuoto non compare: il repository non contiene dati personali, quindi chi pubblica l'app li imposta qui (https://…) se vuole mostrarli.
 */
export const ABOUT = {
  author: '',
  linkedin: '',
  instagram: '',
}

export type AboutLinkId = 'linkedin' | 'instagram'
export const aboutLinks = (a: typeof ABOUT = ABOUT): { id: AboutLinkId; label: string; url: string }[] =>
  ([
    { id: 'linkedin', label: 'LinkedIn', url: a.linkedin },
    { id: 'instagram', label: 'Instagram', url: a.instagram },
  ] as const).filter((l) => /^https:\/\//.test(l.url.trim())) as { id: AboutLinkId; label: string; url: string }[]
