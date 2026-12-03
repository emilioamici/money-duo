import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { APP_VERSION, RELEASES, compareVersions, unseenReleases } from './releases'

describe('versioni e novità', () => {
  it('le voci sono 1.0.N, in ordine decrescente e senza doppioni', () => {
    for (const r of RELEASES) expect(r.version).toMatch(/^\d+\.\d+\.\d+$/)
    for (let i = 1; i < RELEASES.length; i++) expect(compareVersions(RELEASES[i - 1].version, RELEASES[i].version)).toBeGreaterThan(0)
  })
  it('ogni voce ha novità in italiano e in inglese, con lo stesso numero di righe', () => {
    for (const r of RELEASES) { expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(r.it.length).toBeGreaterThan(0); expect(r.en.length).toBe(r.it.length); for (const x of [...r.it, ...r.en]) expect(x.trim()).not.toBe('') }
  })
  it('package.json è alla stessa versione dell\'ultima voce', () => {
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string }
    expect(pkg.version).toBe(APP_VERSION)
  })
  it('il confronto è numerico, non alfabetico', () => {
    expect(compareVersions('1.0.10', '1.0.9')).toBeGreaterThan(0)
    expect(compareVersions('1.0.42', '1.0.42')).toBe(0)
    expect(compareVersions('2.0.0', '1.0.99')).toBeGreaterThan(0)
  })
  it('mostra solo le novità non ancora viste', () => {
    expect(unseenReleases(null).map((r) => r.version)).toEqual([APP_VERSION])
    expect(unseenReleases(APP_VERSION)).toEqual([])
    expect(unseenReleases('1.0.41').map((r) => r.version)).toEqual(RELEASES.filter((r) => compareVersions(r.version, '1.0.41') > 0).slice(0, 5).map((r) => r.version))
    expect(unseenReleases('1.0.0').length).toBe(5)
  })
})
