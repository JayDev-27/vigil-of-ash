import { clamp, mix, sin, cos, abs, min, max } from './mesh.js'

import { bounds } from './paths.js'
const smooth = (x) => {
  const v = clamp(x)
  return v * v * (3 - 2 * v)
}
export const outside = (x, z) => z >= 10.16 || abs(x) > 22.5 || z < -72.5
export const atArch = (x) => abs(x) < 2.83 || abs(x + 14) < 1.34
export const bridge = (x, z) => z > 27 && z < 48 && abs(x) < 4.26
export const bank = (z) => 0.13 + 1.32 * smooth((z - 15) / 11) + 0.95 * smooth((z - 49) / 17)
export const trail = (z) => 1.18 * sin((z - 48) * 0.158) * smooth((z - 48) / 8) * smooth((69 - z) / 8)
export function hillside(x, z) {
  const field = smooth((abs(x - trail(z)) - 2) / 7)
  const moor =
    sin(0.3 * x + 0.07 * z) * 0.51 +
    0.52 * cos(z * 0.26) +
    0.23 * cos(0.3 * x + 0.39 * z) +
    0.092 * sin(0.69 * x) * cos(0.94 * z)
  const wall = smooth(max((z - 14) / 10, (abs(x) - 23) / 9, (-z - 73) / 8))
  const hill = field * wall * (1.41 + 0.9 * moor + 0.86 * sin(0.14 * x + z * 0.06))
  const base = bank(z) + hill + 0.053 * wall * sin(1.3 * x + z * 0.4) * sin(0.72 * z)
  const shore =
    smooth((abs(x) - 5) / 5) * (0.77 * sin(x * 0.54) + 0.52 * cos(x * 1.8) + 0.23 * sin(x * 4.2))
  const moat =
    smooth((z - 25 + shore) / 4) *
    smooth((50 - z - shore) / 4) *
    smooth((35 - abs(x)) / 7) *
    max(smooth((abs(x) - 3.95) / 1.0), smooth((z - 27) / 1.3) * smooth((48 - z) / 1.3))
  // Shallows at the old western crossing.
  const ford = smooth((4 - abs(x + 21)) / 3)
  let h = mix(base, -0.79 + 0.18 * moor + ford * 0.99, moat)
  // Broad ridges rise beyond the village. Level the ground beneath each
  // ruin without flattening the paths leading to it.
  const east = smooth((x - 45) / 13),
    west = smooth((-x - 45) / 12)
  const north = smooth((-z - 87) / 12),
    south = smooth((z - 84) / 12)
  h += east * (5.54 + 3.1 * cos(0.077 * z) + 1.47 * moor + 1.22 * sin(x * 0.33 + z * 0.073))
  h += west * (3.34 + 1.27 * moor + 1.61 * sin(0.12 * z))
  h += north * (6.47 + 1.53 * moor + 1.46 * cos(x * 0.24))
  h += south * (4.1 + 1.7 * moor + 1.82 * cos(0.116 * x))
  if (x < -39) {
    const radius = Math.hypot((x + 57) * 0.98, (z - 32) * 0.79) + 0.85 * moor
    h = mix(-0.51 + 0.2 * moor, h, smooth((radius - 9.6) / 5.6))
  }
  if (z < -84) h = mix(6.11, h, smooth((Math.hypot(x, z + 102) - 10.75) / 7.5))
  if (z > 81) h = mix(7.26, h, smooth((Math.hypot(x, z - 102) - 10.27) / 7.16))
  if (x > 46) h = mix(9.44, h, smooth((Math.hypot(x - 60, z + 5) - 7.51) / 6.41))
  // Beyond the old escarpment the west road descends into the spring basin.
  // Four graded approaches keep each landmark level without a step at its rim.
  const westVale = smooth((-x - 69) / 13)
  const outer = max(westVale, smooth((x - 69) / 13), smooth((abs(z) - 111) / 19))
  h += outer * (2.37 * moor + 1.56 * sin(x * 0.19 + z * 0.056) + 1.17 * cos(x * 0.097 - z * 0.16))
  if (x < -70) {
    const q = Math.hypot((x + 89) * 1.08, (z + 14) * 0.78)
    h = mix(-0.48 + 0.173 * moor, h, smooth((q - 9.6) / 8.7))
    h = mix(2.46, h, smooth((Math.hypot(x + 84, z - 4) - 3) / 6.3))
  }
  if (x > 70) h = mix(11.9, h, smooth((Math.hypot(x - 89, z - 5) - 10) / 10))
  if (z < -114) {
    h += smooth((-z - 114) / 19) * (7.23 + 1.14 * cos(0.096 * x))
    h = mix(14.51, h, smooth((Math.hypot(x, z + 143) - 13) / 9))
  }
  if (z > 110) {
    const waves = 1.75 * sin(x * 0.22) + 0.91 * cos(x * 0.63)
    h = mix(h, 1.23 + 0.58 * moor, smooth((z - 110) / 21))
    h = mix(h, -0.41 + 0.136 * moor, smooth((z + waves - 143) / 7))
    h = mix(1.8, h, smooth((Math.hypot(x - 12, z - 142) - 5) / 3.67))
    // Below the break the sand must stay beneath the deepest wave trough.
    h -= 0.93 * smooth((z - 149) / 13)
  }
  const inMoat = z > 22 && z < 52 && abs(x) < 36
  const inLake = x < -42 && x > -73 && z >= 12 && z <= 52
  const inSpring = x < -71 && z < 10 && z > -41
  if (!inMoat && !inLake && !inSpring && z < 141) h = max(0.085, h)
  return h
}
export function floor(z, x = 0) {
  if (!outside(x, z)) return clamp((-z - 26) / 6) * 2.4 + clamp((z + 2.4) / 2.4) * 0.13
  return bridge(x, z) ? 1.49 : hillside(x, z)
}
export function blocked(x, z, open = true) {
  if (z >= 10.16 && z <= 14.52 && abs(x) < 24.5) {
    if (!atArch(x)) return true
    return !open && abs(x) < 3 && abs(z - 13.86) < 0.55
  }
  if (z < 10.16 && z >= -74.64 && abs(x) > 16.46 && abs(x) < 24.46) return true
  if (z >= -74.64 && z < -69.18 && abs(x) < 24.46) return true
  if (z > 27 && z < 48 && abs(x) > 3.77 && abs(x) < 4.46) return true
  return false
}
// Sweep on each axis separately so diagonal movement slides along the walls.
export function moveOutside(a, open) {
  let x = clamp(a.x, bounds.west, bounds.east),
    z = clamp(a.z, bounds.north, bounds.south)
  let prevZ = a.prevZ ?? z,
    prevX = a.prevX ?? x
  if (blocked(x, prevZ, open)) x = prevX
  if (blocked(x, z, open)) z = prevZ
  a.x = x
  a.z = z
}
