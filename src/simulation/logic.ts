export type Bit = 0 | 1

export const evaluateGates = (a: Bit, b: Bit, c: Bit) => ({
  and: (a & b) as Bit,
  or: (a | b) as Bit,
  xor: (a ^ b) as Bit,
  mux: (c ? a : b) as Bit,
  y: ((a & b) | (b & c)) as Bit,
})

export const truthTable = () => ([0, 1] as Bit[]).flatMap((a) =>
  ([0, 1] as Bit[]).flatMap((b) =>
    ([0, 1] as Bit[]).map((c) => ({ a, b, c, ...evaluateGates(a, b, c) })),
  ),
)
