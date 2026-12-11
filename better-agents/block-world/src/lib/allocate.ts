/** Block World: exact whole-number shares, for waffles and any "each block is 1%" chart. No dependencies. */
/** Shares a total out as whole blocks: rounds down, then gives the leftovers to the largest remainders. Always sums to `total`. */
export function allocate(values: number[], total = 100): number[] {
  const sum = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (!sum) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / sum) * total);
  const whole = exact.map(Math.floor);
  let spare = total - whole.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - whole[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; spare > 0; k = (k + 1) % order.length, spare--) whole[order[k][1]]++;
  return whole;
}
