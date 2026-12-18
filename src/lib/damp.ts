export function damp(current: number, target: number, dt: number, rate: number) {
  return current + (target - current) * -Math.expm1(-dt * rate)
}

export function dampScroll(current: number, target: number, dt: number, velocity: number, stepSize: number) {
  const distance = Math.abs(target - current)
  const near = Math.max(.0001, Math.min(.04, stepSize * .1))
  const urgency = Math.min(1, Math.max(distance / near, Math.abs(velocity) / .4))
  return damp(current, target, dt, 7 + 4 * urgency)
}
