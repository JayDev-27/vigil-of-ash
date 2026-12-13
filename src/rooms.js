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
  const w = boss >= 0 ? 11.6 : small ? 5.68 + (seed % 4) * 0.18 : 7.23 + (seed % 5) * 0.34
  const d = boss >= 0 ? 13.35 : small ? 7.58 : 9.38 + (seed % 3) * 0.55
  const run = small ? 3.44 : boss >= 0 ? 6.54 : 4.67
  const lift = small ? 3.38 : boss >= 0 ? 5.74 : 4.54
  const side = seed % 2 === 0 ? 1 : -1
  const cut = w - (small ? 2.31 : 3.18)
  const bay = small ? 2.14 : 3.48 + (seed % 5) * 0.43
  const span = run - (small ? 0.49 : 0.82)
  const room = {
    bay,
    span,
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
    boss,
    walk,
    existing,
    w,
    d,
    run,
    lift,
    cut,
    side,
    chest: { x: side * (small ? 2 : 3), z: d - 1.31 },
    steps: { x: (side * (w + cut)) / 2, z: run + 0.77 },
    other: { x: (-side * (w + cut)) / 2, z: -run - 0.82 },
    exit: { x: 0, z: d - 0.6 },
    panel: { x: 0, z: -d + 0.27 },
    tunnel: { x: 0, z: -d - 9.74 },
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
// Navigation uses explicit connected surfaces. Upper galleries and the
// passage beneath them can occupy the same horizontal coordinates.
export function levelHeight(r, x, z, level) {
  if (level === 1) return BASE + r.lift * clamp((r.run - z) / (2 * r.run))
  if (level === 2) return BASE + r.lift
  if (level === 3) return BASE + r.lift * (1 + clamp((r.run + z) / (2 * r.run)))
  return level === 4 ? BASE + r.lift * 2 : BASE
}
export function heightAt(g, a) {
  return g.room ? levelHeight(g.room, a.x, a.z, a.level) : g.walking ? WALK : floor(a.z, a.x)
}
export function roomMove(r, a, open) {
  const { w, d, cut, side, run } = r
  let x = clamp(a.x * side, -w - r.bay + 1.94, w - 0.54),
    z = clamp(a.z, -d - (open ? 10.35 : -0.53), d - 0.55)
  const edge = cut + 0.28,
    top = run + 0.26
  let level = a.level || 0
  if (level) x = Math.max(-w + 0.54, x)
  if (level === 0) {
    if (z < -d + 0.53) {
      if (!open || abs(x) > 1.24) {
        if (open && a.prevZ < -d + 0.53) x = clamp(x, -1.24, 1.24)
        else z = -d + 0.53
      }
    }
    if (a.prevZ < -d + 0.53 && z < -d + 0.53) x = clamp(x, -1.24, 1.24)
    // The other flight and both galleries leave headroom below.
    if (x > cut - 0.22 && z < top && z > -run - 0.21) {
      if (a.prevZ >= top - 0.001) {
        if (x >= edge) level = 1
        else z = top
      } else if (a.prevZ <= -run - 0.21) z = -run - 0.21
      else x = cut - 0.22
    }
    if (x < -w + 0.59 && abs(z) > r.span - 0.54) {
      if (a.prevX * side < -w + 0.59) z = clamp(z, -r.span + 0.54, r.span - 0.54)
      else x = -w + 0.59
    }
    if (x < -cut + 0.23 && abs(z) > r.span - 0.5 && abs(z) < run + 0.35) {
      if (a.prevX * side >= -cut + 0.23) x = -cut + 0.23
      else if (abs(a.prevZ) < r.span - 0.5) z = clamp(z, -r.span + 0.5, r.span - 0.5)
      else z = Math.sign(z) * (run + 0.35)
    }
    if (z <= -d + 1.24 && abs(x) > 2.03) z = -d + 1.24
    if (z > d - 1.41 && abs(x) > 1.85) z = d - 1.41
  } else if (level === 1) {
    x = clamp(x, edge, w - 0.54)
    if (z >= top) level = 0
    if (z <= -top) level = 2
  } else if (level === 2) {
    z = Math.max(z, -d + 1.15)
    if (z > -top) {
      if (x >= edge) level = 1
      else if (x <= -edge) level = 3
      else z = -top
    }
  } else if (level === 3) {
    x = clamp(x, -w + 0.54, -edge)
    if (z <= -top) level = 2
    if (z >= top) level = 4
  } else {
    z = Math.min(z, d - 0.61)
    if (z < top) {
      if (x <= -edge) level = 3
      else z = top
    }
    if (Math.hypot(x * side - r.chest.x, z - r.chest.z) < 0.86) z = Math.min(z, r.chest.z - 0.86)
  }
  a.x = x * side
  a.z = z
  a.level = level
  a.y = levelHeight(r, a.x, z, level)
}
export function interaction(g) {
  const { p, room: r, s } = g
  const near = (point, radius = 2.1) => Math.hypot(p.x - point.x, p.z - point.z) < radius
  if (!r) {
    const door = nearby(p, g.walking)
    return door ? ['Enter ' + door.name, 'enter', door.id] : null
  }
  if (!p.level) {
    if (p.x * r.side < -r.w - r.bay + 3.55 && abs(p.z) < 1.99 && !s.vigils[r.id])
      return ['Read the keeper’s journal', 'journal']
    if (near(r.exit, 2.28)) return ['Leave ' + r.name, 'exit']
    if (!s.passages[r.id] && near(r.panel, 2.56)) return ['Pull the loose sconce', 'reveal']
    if (near(r.tunnel, 2.38)) return ['Follow passage to ' + byId.get(r.link).name, 'passage', r.link]
  }
  if (p.level === 4) {
    if (!s.caches[r.id] && near(r.chest, 1.81)) return ['Unseal coffer', 'cache']
    if (r.walk && near(r.exit, 2.3)) return ['Step onto the battlements', 'walk']
  }
  return null
}
export function chamberGoals(g) {
  const { room: r, s, p } = g
  if (!r)
    return rooms
      .filter((r) => r.walk)
      .sort(
        (a, b) => Math.hypot(p.x - a.walk.x, p.z - a.walk.z) - Math.hypot(p.x - b.walk.x, p.z - b.walk.z),
      )
      .slice(0, 2)
      .map((r) => r.walk)
  if (p.level === 4) return [!s.caches[r.id] ? r.chest : r.walk ? r.exit : { x: r.other.x, z: r.run }]
  if (p.level === 3) return [{ x: r.other.x, z: r.run + 0.77 }]
  if (p.level === 2) return [r.other]
  if (p.level === 1) return [{ x: r.steps.x, z: -r.run - 0.77 }]
  return [r.steps, s.passages[r.id] ? r.tunnel : r.panel]
}
