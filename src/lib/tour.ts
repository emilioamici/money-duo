/** Guida all'uso: quale piattaforma sei, se l'app è già nella schermata Home e se la guida è già stata vista. */
export type Platform = 'ios' | 'android' | 'desktop'

/** iPhone e iPad (compreso l'iPad che si presenta come Mac: ha lo schermo tattile), poi Android, altrimenti computer. */
export function detectPlatform(ua: string, touchPoints = 0): Platform {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

/** True se l'app è aperta dalla schermata Home (modalità «standalone»), non da una scheda del browser. */
export function isInstalled(): boolean {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  } catch { return false }
}

export type StepId = 'welcome' | 'install' | 'notifications' | 'home' | 'add' | 'accounts' | 'stats' | 'extras' | 'groups' | 'settings'
export interface TourStep {
  id: StepId
  /** scheda da aprire per questo passo */
  tab?: 'home' | 'stats' | 'accounts' | 'groups' | 'settings'
  /** elemento da evidenziare (attributo data-tour) */
  target?: string
}

export const TOUR_STEPS: TourStep[] = [
  { id: 'welcome' },
  { id: 'install' },
  { id: 'notifications' },
  { id: 'home', tab: 'home', target: 'tab-home' },
  { id: 'add', tab: 'home', target: 'add' },
  { id: 'accounts', tab: 'accounts', target: 'tab-accounts' },
  { id: 'stats', tab: 'stats', target: 'tab-stats' },
  { id: 'extras', tab: 'home', target: 'pills' },
  { id: 'groups', tab: 'groups', target: 'tab-groups' },
  { id: 'settings', tab: 'settings', target: 'tab-settings' },
]

const KEY = 'moneyduo:tourSeen'
export const tourSeen = (): boolean => { try { return localStorage.getItem(KEY) !== null } catch { return false } }
export const markTourSeen = (): void => { try { localStorage.setItem(KEY, '1') } catch { /* noop */ } }
