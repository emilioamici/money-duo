import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : p.endsWith('.tsx') ? [p] : [] })

describe('campi di testo su iPhone', () => {
  it('nessun input/textarea/select forza un testo sotto i 16 px (Safari ingrandirebbe la pagina)', () => {
    const bad = files('src').filter((f) => /<(input|textarea|select)\b[^>]*className="[^"]*!text-(xs|sm|\[\d+px\])/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })
})
