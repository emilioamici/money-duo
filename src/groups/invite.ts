import { useEffect } from 'react'
import { clearInvite, pendingInvite } from '../sync/invite'
import { joinGroup } from './join'

/**
 * Chi ha già la famiglia e apre un link d'invito a un GRUPPO: il link rimane in attesa (il collegamento delle famiglie parte solo da chi non ne ha una).
 * Qui, a famiglia collegata e accesso fatto, si prova a entrare nel gruppo e si apre l'elenco dei gruppi. Se il codice non è di un gruppo non si fa nulla.
 */
export function useInviteToGroup(ready: boolean): void {
  useEffect(() => {
    if (!ready) return
    const id = pendingInvite()
    if (!id) return
    void joinGroup(id).then(() => { clearInvite(); window.dispatchEvent(new Event('moneyduo:open-groups')) }).catch(() => undefined)
  }, [ready])
}
