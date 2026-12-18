import { getSun } from '../lib/sun'
import { passage, shaft, tank } from './layout'
import type { Block } from './StoneBatch'

type Point = [number, number, number]
export const lightOrigin: Point = [-8, -32, -12]
const lightEnd: Point = [70, 12, 12]
export const sunKeys = [0, 25, 50, 75, 100] as const

export type LightGrid = { origin: Point; size: Point; step: number }
export type BakedLight = { grid: LightGrid; ao: Uint8Array<ArrayBuffer>; sun: Uint8Array<ArrayBuffer>[]; milliseconds: number }
export type LightBakeResult = { high: BakedLight; medium: BakedLight; milliseconds: number; reduced: boolean }

export function lightGrid(step: number): LightGrid {
  return {
    origin: lightOrigin,
    step,
    size: lightEnd.map((end, axis) => Math.ceil((end - lightOrigin[axis]) / step)) as Point,
  }
}

export function voxelize(blocks: readonly Block[], grid: LightGrid, includeShaft = true) {
  const { size: [nx, ny, nz], origin, step } = grid
  const occupied = new Uint8Array(nx * ny * nz)
  const halfCell = step / 2
  const center = (index: number, axis: number) => origin[axis] + (index + .5) * step
  const first = (value: number, axis: number) => Math.max(0, Math.floor((value - origin[axis]) / step))
  const last = (value: number, axis: number) => Math.min(grid.size[axis] - 1, Math.ceil((value - origin[axis]) / step) - 1)
  for (const [x, y, z, width, height, depth, roll = 0, yaw = 0] of blocks) {
    const cx = Math.cos(roll), sx = Math.sin(roll), cy = Math.cos(yaw), sy = Math.sin(yaw)
    const axes: Point[] = [[cy, sx * sy, -cx * sy], [0, cx, sx], [sy, -sx * cy, cx * cy]]
    const half = [width / 2, height / 2, depth / 2]
    const extent = [0, 1, 2].map(i => axes.reduce((sum, axis, j) => sum + Math.abs(axis[i]) * half[j], 0))
    const margin = axes.map(axis => axis.reduce((sum, value) => sum + Math.abs(value) * halfCell, 0))
    const rotated = roll !== 0 || yaw !== 0
    for (let iz = first(z - extent[2], 2); iz <= last(z + extent[2], 2); iz++) {
      for (let iy = first(y - extent[1], 1); iy <= last(y + extent[1], 1); iy++) {
        let index = (iz * ny + iy) * nx + first(x - extent[0], 0)
        const dy = center(iy, 1) - y, dz = center(iz, 2) - z
        for (let ix = first(x - extent[0], 0); ix <= last(x + extent[0], 0); ix++, index++) {
          if (rotated) {
            const dx = center(ix, 0) - x
            if (axes.some((axis, j) => Math.abs(dx * axis[0] + dy * axis[1] + dz * axis[2]) > half[j] + margin[j])) continue
          }
          occupied[index] = 1
        }
      }
    }
  }
  if (includeShaft) {
    // The shaft is a procedural ring mesh rather than a block list. Voxelize its
    // casing, floor, rim and the open passage at their authored coordinates.
    const outer = shaft.radius + .66
    for (let iz = first(-outer, 2); iz <= last(outer, 2); iz++) {
      for (let ix = first(shaft.x - outer, 0); ix <= last(shaft.x + outer, 0); ix++) {
        const dx = center(ix, 0) - shaft.x, z = center(iz, 2)
        const radius = Math.hypot(dx, z)
        if (radius > outer + halfCell) continue
        const casing = radius >= shaft.radius - halfCell
        for (let iy = first(shaft.floorY - step, 1); iy <= last(.38, 1); iy++) {
          const y = center(iy, 1)
          const door = dx < 0 && Math.abs(z) < passage.halfWidth && y > tank.floorY && y < passage.soffitY
          if (y <= shaft.floorY + halfCell || (casing && !door)) occupied[(iz * ny + iy) * nx + ix] = 1
        }
      }
    }
  }
  return occupied
}

type Ray = { direction: readonly number[]; phase: number }

// Sweep from the exit toward the origin of each ray. A digital line travels one
// voxel along its dominant axis per step. Each next voxel has already resolved
// visibility, so all voxels share the ray traversal instead of tracing it again.
export function visibility(occupied: Uint8Array, grid: LightGrid, rays: Ray[]) {
  const { size, step, origin } = grid
  const stride = [1, size[0], size[0] * size[1]]
  const votes = new Uint8Array(occupied.length)
  const visible = new Uint8Array(occupied.length)
  for (const { direction, phase } of rays) {
    const major = Math.abs(direction[0]) >= Math.max(Math.abs(direction[1]), Math.abs(direction[2])) ? 0
      : Math.abs(direction[1]) >= Math.abs(direction[2]) ? 1 : 2
    const [a, b] = [0, 1, 2].filter(axis => axis !== major)
    const sign = direction[major] > 0 ? 1 : -1
    const ratioA = direction[a] / direction[major], ratioB = direction[b] / direction[major]
    const extent = size[major], na = size[a], nb = size[b]
    const sm = stride[major], sa = stride[a], sb = stride[b]
    for (let plane = sign > 0 ? extent - 1 : 0; plane >= 0 && plane < extent; plane -= sign) {
      const next = plane + sign
      const da = Math.round(next * ratioA + phase) - Math.round(plane * ratioA + phase)
      const db = Math.round(next * ratioB + phase) - Math.round(plane * ratioB + phase)
      const offset = sign * sm + da * sa + db * sb
      const base = plane * sm
      const outsidePlane = next < 0 || next >= extent
      for (let ib = 0; ib < nb; ib++) {
        let index = base + ib * sb
        const outsideB = ib + db < 0 || ib + db >= nb
        for (let ia = 0; ia < na; ia++, index += sa) {
          let seen = 0
          if (!occupied[index]) {
            if (outsidePlane || outsideB || ia + da < 0 || ia + da >= na) {
              const skyY = major === 1 ? next : a === 1 ? ia + da : ib + db
              seen = Number(origin[1] + (skyY + .5) * step >= 0)
            } else seen = visible[index + offset]
          }
          visible[index] = seen
          votes[index] += seen
        }
      }
    }
  }
  const scale = 255 / rays.length
  return votes.map(vote => Math.round(vote * scale))
}

export function cosineRays(): Ray[] {
  return Array.from({ length: 24 }, (_, index) => {
    const t = (index + .5) / 24
    const angle = index * Math.PI * (3 - Math.sqrt(5))
    const radius = Math.sqrt(t)
    return { direction: [Math.cos(angle) * radius, Math.sqrt(1 - t), Math.sin(angle) * radius], phase: (index % 5) / 5 }
  })
}

function sunRays(key: number): Ray[] {
  const [x, y, z] = getSun(key).towardSun
  // Five directional jitter samples create a small penumbra at roof and stair edges.
  return [[0, 0], [-.065, 0], [.065, 0], [0, -.065], [0, .065]].map(([horizontal, vertical], index) => ({
    direction: [x + horizontal * z, Math.max(.035, y + vertical), z - horizontal * x],
    phase: (index + .5) / 5,
  }))
}

export function bakeLight(blocks: readonly Block[], step: number): BakedLight {
  const start = performance.now()
  const grid = lightGrid(step)
  const occupied = voxelize(blocks, grid)
  const ao = visibility(occupied, grid, cosineRays())
  const sun = sunKeys.map(key => visibility(occupied, grid, sunRays(key)))
  return { grid, ao, sun, milliseconds: performance.now() - start }
}

export function bakeLightTiers(blocks: readonly Block[]): LightBakeResult {
  const start = performance.now()
  const medium = bakeLight(blocks, .75)
  // Avoid an expensive high-resolution bake when the device predicts a >4s warm-up.
  const estimate = medium.milliseconds * (1 + (.75 / .5) ** 3)
  const high = estimate <= 4000 ? bakeLight(blocks, .5) : medium
  const milliseconds = performance.now() - start
  const reduced = high === medium || milliseconds > 4000
  return { high: reduced ? medium : high, medium, milliseconds, reduced }
}
