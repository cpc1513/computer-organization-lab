export const ops = {
  AND: (a: number, b: number) => a & b,
  OR: (a: number, b: number) => a | b,
  NOT: (a: number) => 1 - a,
  XOR: (a: number, b: number) => a ^ b,
  NAND: (a: number, b: number) => 1 - (a & b),
  NOR: (a: number, b: number) => 1 - (a | b),
  XNOR: (a: number, b: number) => 1 - (a ^ b),
}
