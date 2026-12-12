import { mix, clamp } from './mesh.js'

// Dolly shots, each with a pair of camera and gaze endpoints. Coordinates are
// in world space, so the tour sees the same fortress and unlocks as the player.
export const tour = [
  [6, [29, 3.24, 43, -4, 12, 7], [15, 1.06, 39, -4, 12, 7]],
  [6, [-43, 38, 72, 2, 16, -5], [-17, 23, 59, 2, 15, -5]],
  [5, [-61, 6.8, 44, -53, 8, 30], [-54, 1.58, 36, -52, 7, 30]],
  [5, [48, 19, 18, 63, 15, -5], [56, 13, 8, 63, 16, -5]],
  [5, [3, 20, 82, 0, 16, 105], [-1, 10, 96, 0, 15, 106]],
  [5, [3, 11, -90, 0, 13, -108], [-2, 8.34, -100, 0, 13, -108]],
  [5, [-69, 18, 3, -89, 9, -14], [-79, 8, 1, -89, 9, -14]],
  [5, [65, 30, 21, 89, 22, 5], [82, 19, 23, 89, 22, 5]],
  [5, [-12, 21, 118, 12, 14, 142], [-8, 12, 139, 12, 17, 142]],
  [5, [17, 32, -119, 0, 25, -149], [-3, 22, -129, 0, 25, -149]],
  [5, [1.33, 2.29, 46, -1, 5, 14], [1.18, 3.46, 28, -1, 6, 14]],
  [5, [9.6, 34, 9, 0, 33, -31], [-8.3, 40, -1, 0, 36, -31]],
  [6, [-3.6, 0.62, 8, 0, 3, -22], [2.71, 1.28, -5, 0, 4.3, -24]],
  [5, [9, 4, -9, 12, 5, -18], [4, 2.73, -12, 11, 6, -18]],
  [6, [0, 4, -37.44, 0, 8, -62], [1.31, 5.53, -49, 0, 6, -64]],
  [6, [4, 11, 29, -1, 16, 1], [-6, 15, 61, 0, 16, 1]],
]
export function dolly(cam, elapsed) {
  for (const [duration, from, to] of tour) {
    if (elapsed < duration) {
      const k = elapsed / duration
      const [x, y, z, u, v, w] = from.map((a, i) => mix(a, to[i], k))
      cam.position.set(x, y, z)
      cam.lookAt(u, v, w)
      return clamp(Math.min(elapsed, duration - elapsed) * 5)
    }
    elapsed -= duration
  }
  return -1
}
