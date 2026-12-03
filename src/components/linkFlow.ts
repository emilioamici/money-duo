import type { Db } from '../types'
import { isPristine } from '../lib/defaults'
import { t } from '../i18n'
import { engine } from '../sync/engine'
import { isGroupDb, isGroupFile } from '../groups/model'
import { rememberGroup } from '../groups/join'
import { ask } from './dialogs'

/**
 * Collega il database Drive indicato. Se sul dispositivo ci sono dati propri (non i dati di esempio)
 * chiede se unirli al file o usare solo il file. Ritorna false se l'utente annulla.
 */
export async function linkDatabase(db: Db, fileId: string): Promise<boolean | 'group'> {
  const { file, remote } = await engine.inspect(fileId)
  // un invito a un GRUPPO (non a una famiglia): si aggiunge ai gruppi di questo dispositivo, senza collegare nessuna famiglia
  if (isGroupFile(file) || isGroupDb(remote)) { rememberGroup(file, remote); return 'group' }
  let mode: 'merge' | 'replace' = 'replace'
  if (!isPristine(db)) {
    const r = await ask({
      title: t('Collegare «{name}»', { name: file.name }),
      message: t('Su questo dispositivo ci sono dati non ancora presenti nel file ({n} transazioni locali). Vuoi unirli ai dati del file Drive o usare solo il file Drive? In quel caso i dati locali verranno scartati.', { n: db.transactions.length }),
      ok: t('Unisci ai dati del file'),
      alt: t('Usa solo il file Drive'),
    })
    if (!r) return false
    mode = r === 'ok' ? 'merge' : 'replace'
  }
  await engine.link(file, remote, mode)
  return true
}
