import { describe, expect, it } from 'vitest'
import { GROUP_ICON_MAX_CHARS, isGroupIcon } from './groupIcon'

describe('isGroupIcon', () => {
  it('accetta una piccola immagine in data URL', () => {
    expect(isGroupIcon('data:image/jpeg;base64,/9j/4AAQSkZJRg==')).toBe(true)
    expect(isGroupIcon('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
  })
  it('rifiuta tutto il resto (script, SVG, indirizzi esterni, file enormi)', () => {
    expect(isGroupIcon('javascript:alert(1)')).toBe(false)
    expect(isGroupIcon('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(isGroupIcon('https://example.com/a.jpg')).toBe(false)
    expect(isGroupIcon('data:image/jpeg;base64,' + 'A'.repeat(GROUP_ICON_MAX_CHARS * 2))).toBe(false)
    expect(isGroupIcon(undefined)).toBe(false)
  })
})
