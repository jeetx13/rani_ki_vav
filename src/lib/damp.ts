export function damp(current: number, target: number, dt: number, rate: number) {
  return current + (target - current) * -Math.expm1(-dt * rate)
}
