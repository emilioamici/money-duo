import { describe, expect, it } from 'vitest'
import { aboutLinks } from './about'

describe('aboutLinks', () => {
  it('mostra solo i collegamenti https impostati', () => {
    expect(aboutLinks({ author: 'X', linkedin: '', github: '' })).toEqual([])
    expect(aboutLinks({ author: 'X', linkedin: 'https://example.com/a', github: 'javascript:alert(1)' }).map((l) => l.id)).toEqual(['linkedin'])
    expect(aboutLinks({ author: 'X', linkedin: ' https://example.com/a ', github: 'https://example.com/b' })).toHaveLength(2)
  })
})
