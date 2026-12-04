import { describe, expect, it } from 'vitest'
import { aboutLinks } from './about'

describe('aboutLinks', () => {
  it('mostra solo i collegamenti https impostati', () => {
    expect(aboutLinks({ author: 'X', linkedin: '', instagram: '', github: '' })).toEqual([])
    expect(aboutLinks({ author: 'X', linkedin: 'https://example.com/a', instagram: 'javascript:alert(1)', github: '' }).map((l) => l.id)).toEqual(['linkedin'])
    expect(aboutLinks({ author: 'X', linkedin: ' https://example.com/a ', instagram: 'https://example.com/b', github: '' })).toHaveLength(2)
  })
})
