import { pierAt, floorSea, ships, islands, harbors } from './voyage.js'
import { layout, relativeHeight, fits, roster, guardianFor, waypoint } from './architecture.js'
// Each entrance has a stable save id. Local chamber coordinates live above
// the landscape, so effects and graves cannot leak between the two spaces.
import { floor, blocked, outside } from './land.js'
import { sin, cos, pi, abs, clamp, mix } from './mesh.js'
export const BASE = 96,
  WALK = 15.25,
  rail = 28.8,
  back = -78
export const rooms = [],
  byId = new Map()
export const guardians = [
  {
    name: 'Edris, the Brass Bailiff',
    hp: 400,
    ash: 200,
    steel: 0x986446,
    trim: 0xf1c071,
    cloth: '#681b14',
    sigil: 0xff7926,
    chain: ['smash', 'power', 'cut', 'smash', 'nova'],
  },
  {
    name: 'Nera of the Empty Choir',
    hp: 545,
    ash: 320,
    steel: 0x74758d,
    trim: 0xe7ddec,
    cloth: '#472145',
    sigil: 0xe297ff,
    chain: ['cut', 'slash', 'nova', 'plunge', 'cut', 'power'],
  },
  {
    name: 'Orison, the Sunless',
    hp: 780,
    ash: 520,
    steel: 0x494556,
    trim: 0xffc884,
    cloth: '#22152d',
    sigil: 0xff4157,
    chain: ['power', 'nova', 'smash', 'plunge', 'slash'],
  },
  {
    name: 'Rusk, Lord of Cinders',
    hp: 425,
    ash: 240,
    steel: 0x695448,
    trim: 0xdd9264,
    cloth: '#632817',
    sigil: 0xff9c31,
    chain: ['plunge', 'smash', 'smash', 'nova', 'cut'],
  },
  {
    name: 'Veyra, Lantern of Tides',
    hp: 595,
    ash: 370,
    steel: 0x527b81,
    trim: 0xc1e1d7,
    cloth: '#12525b',
    sigil: 0x52feea,
    chain: ['slash', 'cut', 'plunge', 'nova', 'cut'],
  },
]
guardians.push(...roster.slice(5).map(guardianFor))
const styles = ['archive', 'chapel', 'banquet', 'observatory', 'vault', 'forge']
export function register(
  id,
  name,
  x,
  z,
  yaw,
  style,
  group = 'keep',
  boss = -1,
  walk = null,
  existing = false,
) {
  if (byId.has(id)) return byId.get(id)
  const seed = Array.from(id).reduce((s, c) => (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0, 19)
  const small = group === 'village'
  const plan = layout(id, small)
  if (boss >= 0 && boss !== plan.boss) throw Error('Guardian mismatch ' + id)
  const room = {
    ...plan,
    id,
    name,
    dx: x,
    dz: z,
    yaw,
    x: x + sin(yaw) * 1.7,
    z: z + cos(yaw) * 1.7,
    style,
    group,
    seed,
    walk,
    existing,
  }
  byId.set(id, room)
  rooms.push(room)
  return room
}
for (const side of [-1, 1]) {
  const key = side < 0 ? 'west' : 'east',
    prefix = side < 0 ? 'West ' : 'East ',
    turns = (side * pi) / 2
  const towers = [
    ['Gate Tower', 8.36, 16.93, 0, 14, 'forge'],
    ['Horn Bastion', 21.7, 16.04, 0, 9, 'banquet'],
    ['Herald Tower', 24.39, 3, turns, 2, 'archive'],
    ['Wolf Tower', 26.65, -6, turns, -6, 'vault'],
    ['Chancery', 24.42, -18, turns, -18, 'archive'],
    ['Belfry', 26.65, -29, turns, -29, 'chapel'],
    ['Astral Keep', 24.42, -43, turns, -42, 'observatory'],
    ['Coffer Tower', 26.65, -51, turns, -51, 'vault'],
    ['Vesper Tower', 24.42, -62, turns, -62, 'banquet'],
    ['Winter Guard', 26.65, -71, turns, -71, 'forge'],
  ]
  towers.forEach(([label, x, z, a, path, style], i) =>
    register(
      key + i,
      prefix + label,
      side * x,
      z,
      a,
      style,
      'keep',
      side === -1 && i === 0 ? 0 : side === 1 && i === 5 ? 1 : -1,
      { x: side * rail, z: path },
    ),
  )
  for (const [i, z] of [7, -3, -13, side > 0 ? -20.6 : -23].entries())
    register(
      key + 'court' + i,
      prefix + ['Choir School', 'Cloister', 'Sacristy', 'Chantry'][i],
      side * 16.69,
      z,
      -turns,
      styles[i],
      'court',
    )
  register(key + 'choir', prefix + 'Cantor Tower', side * 10, -25.98, 0, 'chapel', 'court')
  // These towers start above the nave. Their lower entrances are between
  // the original piers, on the inner faces of the nave aisles.
  for (const [i, z] of [-38, -43, side < 0 ? -46.28 : -48, -53, -63].entries())
    register(
      key + 'spire' + i,
      prefix + ['Dawn Spire', 'Scriptorium', 'Dusk Spire', 'Reliquary', 'Clock Spire'][i],
      side * 12.26,
      z,
      -turns,
      styles[(i + 3) % 6],
      'nave',
    )
  register(key + 'abbey', prefix + 'Abbey Tower', side * 8.36, 108.1, pi, 'chapel', 'valley')
}
register('lantern', 'The High Lantern', 3.72, -69.41, 0, 'observatory', 'nave', 2)
register('rear', 'The North Postern', 0, -74.72, pi, 'vault', 'keep')
register('gatehouse', 'The Gatehouse', 14, 14.81, 0, 'banquet', 'keep')
register('light', 'Salt Strand Light', 12, 138.42, pi, 'observatory', 'valley', 4)
register('bell', 'Redspire Bell Chamber', 83.14, 9.26, 0, 'chapel', 'valley')
for (const [i, x, z, k, yaw] of [
  [0, 63, -5, 1, -0.382],
  [1, 64, 61, 0.79, -0.99],
]) {
  register(
    'mill' + i,
    i ? 'The Barley Mill' : 'Ember Mill',
    x + 3.55 * k * sin(yaw),
    z + 3.55 * k * cos(yaw),
    yaw,
    'mill',
    'valley',
    i ? -1 : 3,
    null,
    true,
  )
}
const homeNames = [
  'Cooper',
  'Mason',
  'Brewer',
  'Tailor',
  'Weaver',
  'Herbalist',
  'Scribe',
  'Minstrel',
  'Carver',
  'Glassblower',
  'Smith',
  'Warden',
  'Candlemaker',
  'Gilder',
  'Tinker',
  'Merchant',
  'Cartwright',
  'Baker',
  'Steward',
  'Apothecary',
  'Watchman',
  'Pilgrim',
]
export function houseDoor(i, x, z, yaw, k) {
  const style = [
    'cellar',
    'forge',
    'banquet',
    'lodging',
    'lodging',
    'garden',
    'archive',
    'chapel',
    'forge',
    'vault',
    'forge',
    'lodging',
    'chapel',
    'vault',
    'cellar',
    'banquet',
    'forge',
    'banquet',
    'archive',
    'garden',
    'lodging',
    'chapel',
  ][i]
  register(
    'home' + i,
    homeNames[i] + '’s House',
    x + sin(yaw) * k * 2.86,
    z + cos(yaw) * k * 2.86,
    yaw,
    style,
    'village',
    -1,
    null,
    true,
  )
}

// Offshore rooms have no static mainland door. Their return point follows
// the ship at anchor or the island gate, even after taking a secret route.
export const seaRooms = []
for (const [i, boat] of ships.entries()) {
  const a = islands[i]
  for (const [id, name, style, link, hidden] of [
    [boat.cabin, boat.name + ' · Captain’s Quarters', i ? 'archive' : 'lodging', boat.hold, false],
    [boat.hold, boat.name + ' · Sealed Hold', i ? 'vault' : 'cellar', boat.cabin, true],
    [a.castle, i ? 'Prism Citadel' : 'Castle of Cinders', i ? 'observatory' : 'chapel', a.dungeon, false],
    [a.dungeon, i ? 'Amethyst Catacombs' : 'Pyre Dungeon', i ? 'vault' : 'forge', a.castle, true],
  ]) {
    const ship = id === boat.cabin || id === boat.hold
    const plan = layout(id, false)
    const r = {
      ...plan,
      id,
      link,
      style,
      seed: 7167 + plan.index * 43,
      group: ship ? 'vessel' : 'isle',
      offshore: true,
      ship: ship ? i : null,
      hold: hidden,
      yaw: pi,
      ...(ship ? harbors(i)[0] : { x: a.x, z: a.z }),
      name,
    }
    if (ship) {
      r.ceiling = hidden ? 6.65 : 5.72
      r.mechanism = [
        'Rotate the compass rose',
        'Slide the silk screen',
        'Pull the starboard sconce',
        'Press the moonstone',
      ][plan.index - 84]
    }
    seaRooms.push(r)
    byId.set(id, r)
  }
}
export function linkRooms() {
  for (const group of new Set(rooms.map((r) => r.group))) {
    const list = rooms.filter((r) => r.group === group)
    for (const [i, r] of list.entries()) r.link = list[(i + 1) % list.length].id
  }
}
linkRooms()
export function resolveDoors(obs) {
  linkRooms()
  for (const r of rooms) {
    const y = floor(r.dz, r.dx)
    let best = Infinity
    for (let f = 1.64; f < 4.1; f += 0.18)
      for (let t = -1.44; t <= 1.45; t += 0.18) {
        const x = r.dx + f * sin(r.yaw) + t * cos(r.yaw),
          z = r.dz + f * cos(r.yaw) - t * sin(r.yaw)
        const score = abs(f - 2.18) + abs(t) * 1.26 + abs(floor(z, x) - y) * 0.17
        if (
          score >= best ||
          blocked(x, z) ||
          (!outside(x, z) && (abs(x) > (z < -36 ? 11.78 : z < -26 ? 6.35 : 16.45) || z < -68.8))
        )
          continue
        if (obs.some(([a, b, k]) => Math.hypot(a - x, b - z) < k + 0.58)) continue
        best = score
        r.x = x
        r.z = z
      }
    if (best === Infinity) throw Error('No approach to ' + r.name)
  }
}
export function nearby(p, high = false) {
  let best,
    range = high ? 2.31 : 2.18
  for (const r of rooms) {
    const target = high ? r.walk : r
    if (!target) continue
    const d = Math.hypot(p.x - target.x, p.z - target.z)
    if (d < range) {
      range = d
      best = r
    }
  }
  return best
}
export function onWalk(x, z, pad = 0) {
  return (
    (abs(abs(x) - rail) <= 1.91 - pad && z <= 16.65 - pad && z >= back - 1.91 + pad) ||
    (abs(x) <= rail + 1.91 - pad && abs(z - back) <= 1.91 - pad)
  )
}
export function clampWalk(a) {
  if (!onWalk(a.x, a.prevZ, 0.28)) a.x = a.prevX
  if (!onWalk(a.x, a.z, 0.28)) a.z = a.prevZ
  a.y = WALK
}
export function heightAt(g, a) {
  if (!g.room && (g.sea || pierAt(a) >= 0)) return floorSea(g, a)
  return g.room ? BASE + relativeHeight(g.room, a.x, a.z) : g.walking ? WALK : floor(a.z, a.x)
}
export function roomMove(r, a, open) {
  const step = (x, z) => fits(r, x, z, open)
  if (!step(a.x, a.prevZ)) a.x = a.prevX
  if (!step(a.x, a.z)) a.z = a.prevZ
  const cell = r.at(a.x, a.z)
  a.level = cell?.level ?? 0
  a.y = BASE + relativeHeight(r, a.x, a.z)
}
export function interaction(g) {
  const { p, room: r, s } = g
  if (!r) {
    const door = nearby(p, g.walking)
    return door ? ['Enter ' + door.name, 'enter', door.id] : null
  }
  const near = (target, radius = 1.82) =>
    r.at(p.x, p.z)?.n === target.cell && Math.hypot(p.x - target.x, p.z - target.z) < radius
  if (near(r.exit)) return [r.ship != null ? 'Return to deck' : 'Leave ' + r.name, 'exit']
  if (near(r.panel) && !s.passages[r.id]) return [r.mechanism, 'reveal']
  if (near(r.tunnel)) return ['Follow passage to ' + byId.get(r.link).name, 'passage', r.link]
  if (near(r.book) && !s.vigils[r.id]) return ['Read the keeper’s journal', 'journal']
  if (!s.caches[r.id] && near(r.chest, 1.39)) return ['Unseal coffer', 'cache']
  if (r.walk && near(r.high)) return ['Step onto the battlements', 'walk']
  if (g.dormant && Math.hypot(p.x, p.z) < 2.22) return ['Challenge ' + guardians[r.boss].name, 'challenge']
  return null
}
export function chamberGoals(g) {
  const { room: r, p, s } = g
  if (!r)
    return rooms
      .filter((r) => r.walk)
      .sort(
        (a, b) => Math.hypot(p.x - a.walk.x, p.z - a.walk.z) - Math.hypot(p.x - b.walk.x, p.z - b.walk.z),
      )
      .slice(0, 2)
      .map((a) => a.walk)
  const guide = (target) => waypoint(r, p, target)
  if (r.at(p.x, p.z)?.hidden) return [guide(r.tunnel)]
  const primary = !s.caches[r.id] ? r.chest : r.walk ? r.high : r.exit
  return [guide(primary), guide(s.passages[r.id] ? r.tunnel : r.panel)]
}

// Keep the interaction key for precise control. Straight approaches can also
// cross a threshold without interrupting a walk or sprint.
export function crossing(g, input) {
  if (input.y < 0.63 || Math.abs(input.x) > 0.49 || g.p.act || g.lock || input.guard) return false
  const [, key, id] = g.prompt ?? []
  if (!['enter', 'walk', 'passage', 'exit'].includes(key)) return false
  const r = g.room ?? byId.get(id)
  const door =
    key === 'enter'
      ? g.walking
        ? r.walk
        : r
      : key === 'walk'
        ? r.high
        : key === 'exit'
          ? r.exit
          : r.tunnel
  const face = key === 'enter' ? (g.walking ? (Math.sign(r.walk.x) * pi) / 2 : r.yaw) : (-door.i * pi) / 2
  if (cos(input.yaw - face) <= 0.89) return false
  const x = g.p.x - door.x,
    z = g.p.z - door.z
  // The clearance point is set back from the physical leaf. Stay in range
  // even if a sprint carries the player beyond that point during a blend.
  if (key === 'enter') {
    const lateral = x * cos(face) - z * sin(face)
    const approach = x * sin(face) + z * cos(face)
    return Math.abs(lateral) < 1.08 && approach < 1.08
  }
  return Math.hypot(x, z) < 1.08
}
