export type BinaryResult = {
  bits: string
  unsigned: number
  signed: number
  carry: boolean
  overflow: boolean
}

const modulus = (width: number) => 2 ** width

export const normalizeUnsigned = (value: number, width: number) => {
  const mod = modulus(width)
  return ((Math.trunc(value) % mod) + mod) % mod
}

export const toSigned = (value: number, width: number) => {
  const unsigned = normalizeUnsigned(value, width)
  return unsigned >= 2 ** (width - 1) ? unsigned - modulus(width) : unsigned
}

export const toBits = (value: number, width: number) =>
  normalizeUnsigned(value, width).toString(2).padStart(width, '0')

export const parseBits = (bits: string) => {
  if (!/^[01]+$/.test(bits) || bits.length > 32) throw new Error('请输入 1–32 位二进制位模式')
  const unsigned = Number.parseInt(bits, 2)
  return { unsigned, signed: toSigned(unsigned, bits.length) }
}

export const addBinary = (a: number, b: number, width: number): BinaryResult => {
  const unsignedA = normalizeUnsigned(a, width)
  const unsignedB = normalizeUnsigned(b, width)
  const sum = unsignedA + unsignedB
  const unsigned = sum % modulus(width)
  const signedA = toSigned(a, width)
  const signedB = toSigned(b, width)
  const signed = toSigned(unsigned, width)
  const overflow = ((signedA >= 0 && signedB >= 0 && signed < 0) || (signedA < 0 && signedB < 0 && signed >= 0))
  return { bits: toBits(unsigned, width), unsigned, signed, carry: sum >= modulus(width), overflow }
}
