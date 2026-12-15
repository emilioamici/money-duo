import { describe, expect, it } from 'vitest'
import { evalAmount, hasOperation, pressKey, type CalcKey } from './calcExpr'

const type = (keys: CalcKey[], from = '') => keys.reduce(pressKey, from)

describe('calcolatrice del campo importo', () => {
  it('un importo semplice si legge come prima', () => {
    expect(evalAmount('12,50')).toBe(1250)
    expect(evalAmount('')).toBeNull()
    expect(hasOperation('-3')).toBe(false)
  })
  it('le quattro operazioni, con × e ÷ prima di + e −', () => {
    expect(evalAmount('12,50+7,50')).toBe(2000)
    expect(evalAmount('20−4,5')).toBe(1550)
    expect(evalAmount('3×4,20')).toBe(1260)
    expect(evalAmount('10÷3')).toBe(333)
    expect(evalAmount('2+3×4')).toBe(1400)
    expect(evalAmount('10-2*3/2')).toBe(700)
    expect(evalAmount('0,1+0,2')).toBe(30)
    expect(evalAmount('5×−2')).toBe(-1000)
  })
  it('operazione a metà in fondo ignorata, divisione per zero o testo strano non validi', () => {
    expect(evalAmount('12+')).toBe(1200)
    expect(evalAmount('5÷0')).toBeNull()
    expect(evalAmount('5+abc')).toBeNull()
  })
  it('i tasti compongono l\'espressione', () => {
    expect(type(['1', '2', 'sep', '5', '+', '3'])).toBe('12,5+3')
    expect(type(['sep', '5'])).toBe('0,5')
    expect(type(['1', 'sep', '2', '3', '4'])).toBe('1,23')
    expect(type(['1', 'sep', 'sep', '2'])).toBe('1,2')
    expect(type(['5', '+', '*', '2'])).toBe('5×2')
    expect(type(['5', '*', '-', '2'])).toBe('5×−2')
    expect(type(['+'])).toBe('')
    expect(type(['0', '0', '7'])).toBe('7')
    expect(type(['9', 'back'], '1')).toBe('1')
    expect(type(['clear'], '12+3')).toBe('')
    expect(evalAmount(type(['8', 'sep', '4', '0', '/', '2']))).toBe(420)
  })
})
