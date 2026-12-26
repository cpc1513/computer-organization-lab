import type { Bit } from './logic'

export const stepFlipFlop = (q: Bit, d: Bit, previousClock: Bit, clock: Bit): Bit =>
  previousClock === 0 && clock === 1 ? d : q

export const timingViolation = (offset: number, setup = 2, hold = 1): 'setup' | 'hold' | null => {
  if (offset > -setup && offset < 0) return 'setup'
  if (offset >= 0 && offset < hold) return 'hold'
  return null
}

export const nextFsmState = (state: 'LOCKED' | 'UNLOCKED' | 'ALARM', input: Bit) => {
  if (state === 'LOCKED') return input ? 'UNLOCKED' : 'LOCKED'
  if (state === 'UNLOCKED') return input ? 'ALARM' : 'LOCKED'
  return input ? 'LOCKED' : 'ALARM'
}
