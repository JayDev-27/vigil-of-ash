// Run this in the browser console on the Vite dev page once the knight appears.
// (await import('/scripts/inspect-world.mjs')).inspectWorld()
import { bounds, flames, wildRoads, shrines } from '../src/paths.js'
import { outside, blocked } from '../src/land.js'
import { Campaign, angle, distance } from '../src/combat.js'
import { obs, seals } from '../src/world.js'
import { rooms } from '../src/rooms.js'
import { relics } from '../src/relics.js'

export function inspectWorld() {
  if (!obs.length) throw new Error('Wait for the scene to load before checking routes')
  const playerRadius = 0.38,
    cell = 0.25
  const w = (bounds.east - bounds.west) / cell,
    h = (bounds.south - bounds.north) / cell
  const grid = new Uint8Array(w * h)
  const col = (x) => Math.floor((x - bounds.west) / cell)
  const row = (z) => Math.floor((z - bounds.north) / cell)
  const index = (x, z) => row(z) * w + col(x)
  const east = (i) => bounds.west + (i + 0.5) * cell
  const south = (j) => bounds.north + (j + 0.5) * cell
  // Check the fully unlocked world. Apply the controller's interior limits.
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = east(i),
        z = south(j)
      if (
        blocked(x, z, true) ||
        (!outside(x, z) &&
          (z < -68.8 || Math.abs(x) > (z < -36 ? 11.78 : z < -31.5 ? 2.56 : z < -26 ? 6.35 : 16.45)))
      )
        grid[j * w + i] = 1
    }
  for (let [x, z, r] of obs) {
    r += playerRadius
    for (let j = Math.max(0, row(z - r)); j <= Math.min(h - 1, row(z + r)); j++)
      for (let i = Math.max(0, col(x - r)); i <= Math.min(w - 1, col(x + r)); i++)
        if (Math.hypot(east(i) - x, south(j) - z) < r) grid[j * w + i] = 1
  }
  const start = index(...flames[2].spawn)
  const queue = [start]
  grid[start] = 2
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k]
    for (const next of [i - 1, i + 1, i - w, i + w]) {
      if (grid[next] === 0 && Math.abs((i % w) - (next % w)) <= 1) {
        grid[next] = 2
        queue.push(next)
      }
    }
  }
  const g = new Campaign()
  const checks = [
    ...flames,
    ...rooms,
    ...relics,
    ...shrines,
    ...seals.map(([x, z]) => ({ x, z, name: 'Seal' })),
    { x: 0, z: -66, name: 'Altar' },
    ...g.enemies,
  ]
  for (const { x, z, name } of checks) {
    let accessible = false
    for (let j = row(z - 2); j <= row(z + 2); j++)
      for (let i = col(x - 2); i <= col(x + 2); i++) {
        if (grid[j * w + i] === 2 && Math.hypot(east(i) - x, south(j) - z) < 1.97) accessible = true
      }
    if (!accessible) throw new Error('Unreachable destination ' + (name || [x, z]))
  }
  for (const r of rooms) {
    if (grid[index(r.x, r.z)] !== 2) throw Error('Blocked door ' + r.name)
  }
  const routes = [
    ...wildRoads,
    [
      [0, 69],
      [0, 48],
      [0, 26],
      [0, 13],
      [0, 0],
    ],
    [
      [12, 54],
      [12, 23],
    ],
    [
      [-54, 48],
      [-54, 30],
      [-54, 19],
    ],
  ]
  for (let side of [-1, 1])
    routes.push([
      [0, 69],
      [side * 10, 56],
      [side * 31, 50],
      [side * 32, 15],
      [side * 32, -74],
      [side * 29, -81],
      [0, -82],
    ])
  // Simulate the controller with the live world colliders. This campaign is
  // isolated from the player's save and ignores combat interruptions.
  g.s.open = true
  g.s.won[0] = true
  for (let route of routes) {
    for (let path of [route, [...route].reverse()]) {
      g.reset()
      g.enemies.forEach((e) => (e.hidden = true))
      const [x, z] = path[0]
      Object.assign(g.p, { x, z })
      for (let [x, z] of path.slice(1)) {
        const target = { x, z }
        let ticks = 0
        while (distance(g.p, target) > 0.47) {
          if (++ticks > 1300)
            throw new Error('Road obstructed on approach to ' + [x, z] + ' from ' + [g.p.x, g.p.z])
          g.update(1 / 60, { y: 1, sprint: true, yaw: angle(g.p, target) })
        }
      }
    }
  }
  return {
    obstacles: obs.length,
    targets: checks.length,
    routePasses: routes.length * 2,
    connectedArea: queue.length * cell ** 2,
  }
}
