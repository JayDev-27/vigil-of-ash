// Navigation uses the same world-space hull pose as the rendered deck and wake.
import { sin, cos, pi, clamp, mix } from './mesh.js'
import { moorings, waveHeight } from './tide.js'
export const ships = [
  { name: 'Sunward', cabin: 'sunCabin', hold: 'sunHold', masts: [-0.7, 7.61] },
  { name: 'Pale Meridian', cabin: 'moonCabin', hold: 'moonHold', masts: [3.15, -6] },
]
export const islands = [
  { name: 'Cairn of Embers', x: -72, z: 310, castle: 'emberCourt', dungeon: 'emberCrypt', side: -1 },
  { name: 'Isle of Glass', x: 81, z: 355, castle: 'glassCourt', dungeon: 'glassCrypt', side: 1 },
]
export function harbors(i) {
  const [x, z] = moorings[i]
  return [{ name: 'Salt Strand', x, z }, ...islands.map((a) => ({ name: a.name, x: a.x, z: a.z - 56 }))]
}
export function newFleet() {
  return moorings.map(([x, z, yaw, k], i) => ({ x, z, yaw, k, i, v: 0, port: 0, rudder: 0 }))
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function worldPoint(b, u, v) {
  return {
    x: b.x + b.k * (u * cos(b.yaw) + v * sin(b.yaw)),
    z: b.z + b.k * (v * cos(b.yaw) - u * sin(b.yaw)),
  }
}
export function localPoint(b, p) {
  const x = (p.x - b.x) / b.k,
    z = (p.z - b.z) / b.k
  return { u: x * cos(b.yaw) - z * sin(b.yaw), v: z * cos(b.yaw) + x * sin(b.yaw) }
}
export function deckPose({ x, z, yaw }, t) {
  const dx = 9 * cos(yaw),
    dz = -9 * sin(yaw),
    sx = 3 * sin(yaw),
    sz = 3 * cos(yaw)
  const sample = (a, b) => waveHeight(x + a, z + b, t)
  const bow = sample(dx, dz),
    stern = sample(-dx, -dz)
  return {
    heave: 0.37 * sample(0, 0) + 0.315 * (bow + stern),
    pitch: (bow - stern) / 18,
    roll: (sample(-sx, -sz) - sample(sx, sz)) * 0.097,
  }
}
export const deckWidth = (u, i) =>
  (i ? 3.68 : 4.24) * Math.max(0, sin((pi * (u + 14)) / 28)) ** 0.55 * (1.2 - (0.42 * (u + 14)) / 28)
export function deckY(b, u, v, t) {
  const { heave, pitch, roll } = deckPose(b, t)
  const floor = 3.33 + (b.i ? 1.1 : 1.78) * (u / 14) ** 4
  const steps = u < -6.49 ? 1 : clamp((-u - 2.67) / 3.83) * clamp((v - 0.43) * 4)
  return heave + b.k * (mix(floor, 6.09, steps) + u * pitch - v * roll)
}
export function islandHeight(x, z) {
  const r = Math.hypot(x, z)
  return 1.45 + 4.95 * clamp((z + 34) / 25) * clamp((42 - r) / 10) - 2.78 * clamp((r - 36) / 7)
}
export function sights(a) {
  return [
    { x: a.x, z: a.z - 6, id: a.castle },
    { x: a.x + a.side * 22, z: a.z + 6, id: a.dungeon },
  ]
}
export function pierAt(p) {
  if (p.z < 142 || p.z > 158.5) return -1
  return moorings.findIndex(([x]) => Math.abs(p.x - x) < 1.85)
}
export function floorSea(g, p) {
  const s = g.sea
  if (!s) return 1.95 + Math.max(0, p.z - 145) * 0.068
  if (s.mode === 'island') {
    const a = islands[s.port - 1],
      x = p.x - a.x,
      z = p.z - a.z
    if (Math.abs(x) < 2 && z < -35) return 1.45 + (-35 - z) * 0.102
    return islandHeight(x, z)
  }
  const b = g.vessels[s.ship],
    { u, v } = localPoint(b, p)
  return deckY(b, u, v, g.oceanTime || 0)
}
function place(g, x, z, yaw) {
  Object.assign(g.p, {
    x,
    z,
    yaw,
    prevX: x,
    prevZ: z,
    inv: 1,
    level: 0,
    vx: 0,
    vz: 0,
    speed: 0,
    act: '',
    running: false,
    block: false,
    crouch: false,
  })
  g.lock = g.queue = g.boss = null
  g.curses = []
  if (g.sea) g.p.y = floorSea(g, g.p)
}
export function aboard(g, i, u = 1.75, v = -1.21) {
  const b = g.vessels[i]
  g.sea = { ship: i, port: b.port, mode: 'deck', auto: null }
  g.enemies = []
  const p = worldPoint(b, u, v)
  place(g, p.x, p.z, b.yaw + pi / 2)
}
export function ashore(g, where) {
  const s = g.sea,
    b = g.vessels[s.ship]
  if (s.port === 0) {
    g.sea = null
    g.enemies = g.roster
    place(g, b.x, 154, 0)
    g.p.y = floorSea(g, g.p)
  } else {
    const a = islands[s.port - 1]
    s.mode = 'island'
    const q = where ?? { x: a.x, z: a.z - 46 }
    place(g, q.x, q.z, where ? 0 : pi)
  }
}
export function seaExit(g, room) {
  if (room.ship != null) aboard(g, room.ship, -4.84, -0.73)
  else
    ashore(
      g,
      sights(islands[g.sea.port - 1]).find((q) => q.id === room.id),
    )
}
export function shipPrompt(g) {
  const s = g.sea,
    p = g.p
  if (!s) {
    const i = pierAt(p)
    if (i >= 0 && p.z >= 146) return ['Board ' + ships[i].name, 'board', i]
    return null
  }
  const b = g.vessels[s.ship]
  if (s.mode === 'island') {
    const a = islands[s.port - 1]
    if (dist(p, { x: a.x, z: a.z - 46 }) < 4) return ['Board ' + ships[s.ship].name, 'board', s.ship]
    for (const q of sights(a))
      if (dist(p, q) < 2.85)
        return ['Enter ' + (q.id === a.castle ? 'the castle' : 'the dungeon'), 'landfall', q.id]
    return null
  }
  if (s.mode === 'helm') {
    const j = harbors(b.i).findIndex((h, index) => dist(b, h) < 22 && b.port !== index)
    if (j >= 0 && s.auto == null) return ['Moor at ' + harbors(b.i)[j].name, 'moor', j]
    return ['Drop anchor and walk deck', 'anchor']
  }
  const { u, v } = localPoint(b, p)
  if (u < -4.68 && v < 0.73) return ['Enter captain’s cabin', 'landfall', ships[b.i].cabin]
  if (u < -2.04 && u > -4.68 && Math.abs(v) < 1.86) return ['Take the helm', 'helm']
  if (b.port !== null && Math.abs(u - 1.75) < 2.06 && Math.abs(v) < 3.91)
    return ['Go ashore at ' + harbors(b.i)[b.port].name, 'ashore']
  if (u > 6 && u < 10 && g.s.passages[ships[b.i].cabin])
    return ['Descend into the hold', 'landfall', ships[b.i].hold]
  return null
}
function moor(g, j) {
  const b = g.vessels[g.sea.ship],
    h = harbors(b.i)[j]
  Object.assign(b, { x: h.x, z: h.z, v: 0, rudder: 0, yaw: moorings[b.i][2], port: j })
  if (j) g.s.ports[j] = b.i + 1
  aboard(g, b.i)
  g.event('save')
  g.event('threshold', g.p)
}
export function returnPort(g, j) {
  const i = g.s.ports[j] === 2 ? 1 : 0,
    b = g.vessels[i],
    h = harbors(i)[j]
  Object.assign(b, { x: h.x, z: h.z, port: j })
  aboard(g, i)
  ashore(g)
  g.event('save')
  g.event('threshold', g.p)
}
export function useSea(g, key, i) {
  if (key === 'landfall') {
    g.changeZone('enter', i)
    return true
  }
  if (key === 'moor') {
    moor(g, i)
    return true
  }
  if (key === 'board') aboard(g, i, 1.75, -1.21)
  else if (key === 'ashore') ashore(g)
  else if (key === 'helm') {
    const b = g.vessels[g.sea.ship]
    g.sea.mode = 'helm'
    const h = worldPoint(b, -4.23, 0)
    place(g, h.x, h.z, b.yaw - pi / 2)
  } else if (key === 'anchor') {
    const b = g.vessels[g.sea.ship]
    b.v = b.rudder = 0
    aboard(g, b.i, -3.76, -0.7)
  } else return false
  g.event('threshold', g.p)
  g.event('save')
  return true
}
export function courses(g) {
  const b = g.vessels[g.sea.ship]
  return [b.i + 1, 2 - b.i, 0].filter((i) => b.port !== i)
}
export function chooseCourse(g) {
  const s = g.sea,
    b = g.vessels[s.ship],
    order = courses(g)
  s.auto = order[(order.indexOf(s.auto) + 1) % order.length]
  b.rudder = 0
}
function steer(g, dt, x, y, sprint) {
  const s = g.sea,
    b = g.vessels[s.ship],
    speed = b.i ? 12.6 : 11.4
  if (Math.abs(x) > 0.16 || Math.abs(y) > 0.15) s.auto = null
  if (s.auto != null) {
    const target = harbors(b.i)[s.auto]
    const d = dist(b, target)
    if (d < 5.4) {
      moor(g, s.auto)
      return
    }
    let desired = Math.atan2(b.z - target.z, target.x - b.x)
    // If the destination is directly beyond a headland, take a tangent
    // until the helmsman can steer straight at the harbor again.
    for (const a of islands) {
      const r = dist(b, a)
      if (r > 58) continue
      const inward = Math.atan2(b.z - a.z, a.x - b.x)
      const offset = Math.atan2(sin(desired - inward), cos(desired - inward))
      if (Math.abs(offset) < 1.31) desired = inward + (offset >= 0 ? 1 : -1) * 1.5
    }
    const delta = Math.atan2(sin(desired - b.yaw), cos(desired - b.yaw))
    x = -clamp(delta * 1.85, -1, 1)
    y = clamp(cos(delta) * 1.55 - 0.37) * clamp(d / 19, 0.3, 1)
  }
  b.rudder = mix(b.rudder, x, 1 - Math.exp(-dt * 4.1))
  b.yaw -= b.rudder * dt * (b.i ? 1.08 : 0.92)
  b.v = mix(b.v, y * speed * (y < 0 ? 0.49 : sprint ? 1.36 : 1), 1 - Math.exp(-dt * (y ? 1.04 : 1.76)))
  if (Math.abs(b.v) < 0.02 && !y) b.v = 0
  const q = {
    x: clamp(b.x + cos(b.yaw) * dt * b.v, -169, 169),
    z: clamp(b.z - sin(b.yaw) * dt * b.v, 171, 448),
  }
  for (const a of [...islands, g.vessels[1 - b.i]]) {
    const d = dist(a, q),
      r = a.i == null ? 54 : 32
    if (d < r) {
      q.x = a.x + ((q.x - a.x) * r) / d
      q.z = a.z + ((q.z - a.z) * r) / d
    }
  }
  Object.assign(b, q)
  if (b.port !== null && dist(b, harbors(b.i)[b.port]) > 5.5) {
    b.port = null
    s.port = null
  }
  const h = worldPoint(b, -4.23, 0)
  Object.assign(g.p, { x: h.x, z: h.z, yaw: b.yaw - pi / 2, speed: 0 })
  g.p.y = floorSea(g, g.p)
}
export function helmUpdate(g, dt, x, y, sprint) {
  if (!g.room && g.sea?.mode === 'helm') {
    steer(g, dt, x, y, sprint)
    return true
  }
  return false
}
export function boundSea(g, p) {
  const s = g.sea,
    b = g.vessels[s.ship]
  if (s.mode === 'island') {
    const a = islands[s.port - 1]
    function allowed(x, z) {
      const u = x - a.x,
        v = z - a.z
      if (Math.abs(u) < 1.57 && v >= -49 && v < -31) return true
      if (Math.hypot(u, v) > 38.2) return false
      if (Math.abs(u) < 14.9 && v > -4.12 && v < 16.7) return false
      if (Math.abs(u - 22 * a.side) < 4.33 && v > 7.38 && v < 17) return false
      return true
    }
    if (!allowed(p.x, p.prevZ)) p.x = p.prevX
    if (!allowed(p.x, p.z)) p.z = p.prevZ
  } else {
    let { u, v } = localPoint(b, p)
    u = clamp(u, -11.31, 11.63)
    const limit = deckWidth(u, b.i) - 0.45
    v = clamp(v, -limit, limit)
    const last = localPoint(b, { x: p.prevX, z: p.prevZ })
    if (u < -5.8 && v < 0.55 && last.u > -6.49) u = -5.8
    if (last.u < -6.49 && u >= -6.49 && v < 0.56) u = -6.51
    if (u < -5.8 && u > -6.49) v = Math.max(0.56, v)
    for (let m of [...ships[b.i].masts, -3.47]) {
      const d = Math.hypot(u - m, v)
      if (d < 0.54) {
        u = m + ((u - m) * 0.54) / (d || 1)
        v *= 0.54 / (d || 1)
      }
    }
    Object.assign(p, worldPoint(b, u, v))
  }
  p.y = floorSea(g, p)
}
export function seaGoals(g) {
  const s = g.sea,
    b = g.vessels[s.ship]
  if (s.mode === 'island') return sights(islands[s.port - 1])
  if (s.mode === 'helm') return (s.auto == null ? courses(g) : [s.auto]).map((i) => harbors(b.i)[i])
  return [worldPoint(b, -3.47, 0), worldPoint(b, -5.9, -0.62)]
}
export function seaTask(g) {
  const s = g.sea
  if (s.mode === 'island') return 'Explore the castle and dungeon · Return to the north pier'
  if (s.mode === 'helm') return 'W/S speed · A/D steer · Q cycle course assist'
  return 'Wheel at the stern · Cabin beneath the aft stairs'
}
