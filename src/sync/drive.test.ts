import { afterEach, describe, expect, it, vi } from 'vitest'
import { ensureDefaultFolder } from './drive'

/** Un finto Drive: cartelle in memoria, interrogate per «'<padre>' in parents». */
function fakeDrive(initial: { id: string; name: string; parent: string }[] = []) {
  const folders = [...initial]
  const created: string[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const ok = (b: unknown) => new Response(JSON.stringify(b), { status: 200 })
    if (init?.method === 'POST') {
      const b = JSON.parse(String(init.body)) as { name: string; parents?: string[] }
      const f = { id: `f${folders.length + 1}`, name: b.name, parent: b.parents?.[0] ?? 'root' }
      folders.push(f); created.push(`${f.parent}/${f.name}`)
      return ok({ id: f.id, name: f.name })
    }
    const parent = /'([^']+)'\+in\+parents|'([^']+)' in parents|%27([^%]+)%27(?:\+|%20)in(?:\+|%20)parents/.exec(decodeURIComponent(url).replace(/\+/g, ' '))
    const p = parent?.[1] ?? parent?.[2] ?? parent?.[3] ?? 'root'
    return ok({ files: folders.filter((f) => f.parent === p).map(({ id, name }) => ({ id, name })) })
  }))
  return { created }
}

afterEach(() => vi.unstubAllGlobals())

describe('ensureDefaultFolder', () => {
  it('crea _duoDB e moneyduo se mancano', async () => {
    const d = fakeDrive()
    expect(await ensureDefaultFolder('t')).toBe('f2')
    expect(d.created).toEqual(['root/_duoDB', 'f1/moneyduo'])
  })

  it('riusa le cartelle che esistono già', async () => {
    const d = fakeDrive([{ id: 'a', name: '_duoDB', parent: 'root' }, { id: 'b', name: 'moneyduo', parent: 'a' }])
    expect(await ensureDefaultFolder('t')).toBe('b')
    expect(d.created).toEqual([])
  })

  it('crea solo moneyduo se _duoDB c\'è già', async () => {
    const d = fakeDrive([{ id: 'a', name: '_duoDB', parent: 'root' }])
    await ensureDefaultFolder('t')
    expect(d.created).toEqual(['a/moneyduo'])
  })

  it('due richieste insieme non duplicano le cartelle', async () => {
    const d = fakeDrive()
    const [x, y] = await Promise.all([ensureDefaultFolder('t'), ensureDefaultFolder('t')])
    expect(x).toBe(y)
    expect(d.created).toHaveLength(2)
  })
})
