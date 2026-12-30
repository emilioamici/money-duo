import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseDb } from '../lib/merge'
import { downloadPublic, downloadShared, DriveError, unshareAnyone } from '../sync/drive'
import { parseQuickSplitHash } from '../sync/invite'
import { accountIdOf, createQuickGroupDb, debtsOf, renamePerson, totalSpent, totalsOf } from './model'

describe('gruppo split rapido', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('crea membri senza inviti, una spesa per chi ha pagato e calcola i saldi come un gruppo normale', () => {
    const db = createQuickGroupDb('Cena sabato', { name: 'Anna', email: 'anna@example.com' }, [
      { name: 'Anna', paid: 6000 },
      { name: 'Luca', paid: 3000 },
      { name: 'Marco', paid: 0 },
    ])
    expect(db.group?.quick).toBe(true)
    expect(db.members.map((m) => m.name)).toEqual(['Anna', 'Luca', 'Marco'])
    expect(db.members[0].email).toBe('anna@example.com')
    expect(db.members[1].email).toBeNull()
    expect(db.transactions.length).toBe(2)
    expect(totalSpent(db)).toBe(9000)

    const totals = totalsOf(db)
    expect(totals.find((t) => t.member === db.members[0].id)?.net).toBe(3000)
    expect(totals.find((t) => t.member === db.members[1].id)?.net).toBe(0)
    expect(totals.find((t) => t.member === db.members[2].id)?.net).toBe(-3000)
    expect(debtsOf(db)).toEqual([
      { debtor: db.members[2].id, creditor: db.members[0].id, amount: 3000 },
    ])

    // parseDb preserva il flag quick
    const parsed = parseDb(JSON.parse(JSON.stringify(db)))
    expect(parsed.group?.quick).toBe(true)
  })

  it('estrae correttamente fileId dai link #split=', () => {
    expect(parseQuickSplitHash('#split=1aBcDeFgHiJkLmNoPqRsTuVwXyZ')).toBe('1aBcDeFgHiJkLmNoPqRsTuVwXyZ')
    expect(parseQuickSplitHash('#join=1aBcDeFgHiJkLmNoPqRsTuVwXyZ')).toBeNull()
    expect(parseQuickSplitHash('#split=short')).toBeNull()
  })

  it('downloadPublic legge il messaggio JSON reale di Drive invece di restituire un generico Error', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      statusText: '',
      json: async () => ({ error: { message: 'Requests from referer https://example.com are blocked.' } }),
    }))
    await expect(downloadPublic('1aBcDeFgHiJkLmNoPqRsTuVwXyZ')).rejects.toMatchObject<Partial<DriveError>>({
      status: 403,
      message: 'Requests from referer https://example.com are blocked.',
    })
  })

  it('downloadShared legge senza account anche se c\'è una sessione, che serve solo di riserva', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key')
    const ok = { ok: true, json: async () => ({ a: 1 }) }
    const no = (status: number) => ({ ok: false, status, statusText: 'no', json: async () => ({}) })
    const fetchMock = vi.fn().mockResolvedValueOnce(ok)
    vi.stubGlobal('fetch', fetchMock)
    expect(await downloadShared('file-1', 'tok')).toEqual({ a: 1 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][1]?.headers).toBeUndefined()
    fetchMock.mockResolvedValueOnce(no(404)).mockResolvedValueOnce(ok)
    expect(await downloadShared('file-1', 'tok')).toEqual({ a: 1 })
    fetchMock.mockResolvedValueOnce(no(403)).mockResolvedValueOnce(no(404))
    await expect(downloadShared('file-1', 'tok')).rejects.toMatchObject({ status: 403 })
    fetchMock.mockResolvedValueOnce(no(404))
    await expect(downloadShared('file-1', null)).rejects.toMatchObject({ status: 404 })
  })

  it('unshareAnyone rimuove solo il permesso pubblico anyone su Drive', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ permissions: [{ id: 'p-owner', type: 'user' }, { id: 'p-any', type: 'anyone' }] }),
      })
      .mockResolvedValueOnce({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    await unshareAnyone('tok', 'file-123')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1][0]).toContain('/permissions/p-any')
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'DELETE' })
  })

  it('renamePerson aggiorna sia il nome del membro che il relativo conto split e ignora nomi vuoti', () => {
    const db = createQuickGroupDb('Cena', { name: 'Anna', email: 'anna@example.com' }, [
      { name: 'Anna', paid: 2000 },
      { name: 'Luca', paid: 0 },
    ])
    const lucaId = db.members[1].id
    const updated = renamePerson(db, lucaId, '  Lorenzo  ')
    expect(updated.members.find((m) => m.id === lucaId)?.name).toBe('Lorenzo')
    expect(updated.accounts.find((a) => a.id === accountIdOf(lucaId))?.name).toBe('Lorenzo')
    expect(renamePerson(updated, lucaId, '   ')).toBe(updated)
  })
})
