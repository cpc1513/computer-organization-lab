import { addBinary, normalizeUnsigned, toBits, toSigned } from './bits.ts'

export type AluOperation = 'ADD' | 'SUB' | 'AND' | 'OR' | 'SLT'

export const runAlu = (a: number, b: number, operation: AluOperation, width = 32) => {
  if (operation === 'ADD' || operation === 'SUB') {
    const arithmetic = operation === 'ADD'
      ? addBinary(a, b, width)
      : addBinary(a, normalizeUnsigned(~b, width) + 1, width)
    return { ...arithmetic, result: arithmetic.signed, zero: arithmetic.unsigned === 0, operation }
  }

  let unsigned: number
  if (operation === 'AND') unsigned = normalizeUnsigned(a, width) & normalizeUnsigned(b, width)
  else if (operation === 'OR') unsigned = normalizeUnsigned(a, width) | normalizeUnsigned(b, width)
  else unsigned = toSigned(a, width) < toSigned(b, width) ? 1 : 0

  unsigned = normalizeUnsigned(unsigned, width)
  return {
    bits: toBits(unsigned, width),
    unsigned,
    signed: toSigned(unsigned, width),
    result: toSigned(unsigned, width),
    carry: false,
    overflow: false,
    zero: unsigned === 0,
    operation,
  }
}
