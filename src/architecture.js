import { plans } from './plans.js'

export const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
const ids = Object.keys(plans)
const legacy = ['west0', 'east5', 'lantern', 'mill0', 'light']
export const roster = [...legacy, ...ids.filter((id) => !legacy.includes(id))]
const colors = [
  [0x54483e, 0xf9b75e, 0xff5720, '#672716'],
  [0x425360, 0xd7eafa, 0x35e7ff, '#15345c'],
  [0x3c374c, 0xefa4ba, 0xfb5ff4, '#552752'],
  [0x526354, 0xe5c576, 0x6cffa1, '#113835'],
  [0x362f36, 0xbc9a87, 0xff2843, '#671525'],
  [0x777b89, 0xf8e6b9, 0xaabfff, '#32324d'],
  [0x5b3c30, 0xded0a0, 0xffc224, '#583121'],
]
export function guardianFor(id) {
  const i = roster.indexOf(id)
  const [steel, trim, sigil, cloth] = colors[i % colors.length]
  const options = ['cut', 'smash', 'power', 'slash', 'plunge', 'nova']
  const chain = [
    options[i % 4],
    options[(i * 5 + 3) % 6],
    options[Math.floor(i / 4) % 6],
    options[(i + 2) % 5],
    options[Math.floor(i / 24) % 4],
    'nova',
  ]
  return {
    name: plans[id][0],
    steel,
    trim,
    sigil,
    cloth,
    chain,
    hp: (id.startsWith('home') ? 215 : 265) + ((i * 17) % 96),
    ash: 80 + (i % 10) * 9,
    rays: 4 + (i % 10),
    halo: i % 3 === 0,
    horns: i % 4 === 0,
    veil: i % 5,
    scale: 1.28 + (i % 8) * 0.06,
    tempo: 0.96 + (i % 7) * 0.033,
    pattern: i % 5,
  }
}
const link = (a, b, i) => {
  a.next[i] = b
  b.next[(i + 2) % 4] = a
}
export function layout(id, small) {
  const [name, extra, first, second, passage, journal] = plans[id]
  const index = ids.indexOf(id),
    boss = roster.indexOf(id)
  const size = boss < 5 ? 7.8 : small ? 4.85 + (index % 3) * 0.23 : 5.97 + (index % 6) * 0.31
  const lift = small ? 3.08 : size * 0.53
  const cells = [],
    grid = new Map()
  const tile = (x, z) => grid.get(x + ',' + z)
  function put(u, v, level = 0, hidden = false, up = null) {
    if (tile(u, v)) throw Error('Intersecting floor in ' + id)
    const c = {
      u,
      v,
      x: u * size,
      z: v * size,
      level,
      hidden,
      up,
      next: Array(4).fill(null),
      wall: [],
      n: cells.length,
    }
    cells.push(c)
    grid.set(u + ',' + v, c)
    return c
  }
  for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) put(x, z)
  for (const xy of extra.split(',').filter(Boolean)) put(+xy[0] - 3, +xy[1] - 3)
  for (const cell of cells)
    directions.forEach(([x, z], i) => {
      const c = tile(cell.u + x, cell.v + z)
      if (c) link(cell, c, i)
    })
  function extend([x, z, pattern], level) {
    let c = tile(x, z)
    const path = [c]
    for (let char of pattern) {
      const i = 'NESW'.indexOf(char),
        [dx, dz] = directions[i],
        slope = level > 0 && path.length === 1
      const other = put(c.u + dx, c.v + dz, slope ? level - 1 : level, !level, slope ? i : null)
      link(c, other, i)
      path.push(other)
      c = other
    }
    return path
  }
  const lower = extend(first, 2),
    upper = extend(second, 4),
    secret = extend(passage, 0)
  function place(c, i, tag, inset = 1.24) {
    const [dx, dz] = directions[i]
    c.wall[i] = tag
    return {
      x: c.x + dx * (size / 2 - inset),
      z: c.z + dz * (size / 2 - inset),
      level: c.level,
      i,
      cell: c.n,
    }
  }
  function free(c) {
    return [0, 1, 2, 3].filter((i) => !c.next[i] && !c.wall[i])
  }
  const exit = place(tile(0, 1), 2, 'exit')
  const book = place(tile(journal[0], journal[1]), journal[2], 'journal', 1.62)
  const panel = place(secret[0], 'NESW'.indexOf(passage[2][0]), 'panel', 1.23)
  const tunnel = place(secret.at(-1), free(secret.at(-1))[0], 'passage')
  const top = upper.at(-1)
  const chest = place(top, free(top)[0], 'cache', 1.63)
  const high = place(top, free(top).at(-1), 'crown')
  const mechanism = [
    'Turn the iron rose',
    'Slide the painted screen',
    'Pull the loose sconce',
    'Press the blue stone',
    'Ring the little bell',
    'Turn the brass dial',
    'Unbind the reliquary',
  ][index % 7]
  const at = (x, z) => tile(Math.round(x / size), Math.round(z / size))
  const hall = tile(0, 0)
  return {
    ceiling: small ? 4.85 + (index % 3) * 0.6 : 9.8 + (index % 6) * 1.07,
    cells,
    size,
    lift,
    at,
    hall,
    index,
    boss,
    book,
    panel,
    tunnel,
    high,
    exit,
    chest,
    secret,
    lower,
    upper,
    mechanism,
    steps: lower[1],
    other: upper[1],
    d: size * 1.5,
    w: size * 1.5,
    cut: size * 1.35,
    spawn: { x: 0, z: boss < 5 ? 8.66 : size, yaw: 0, level: 0 },
    sigil: { x: 0, z: 0, level: 0 },
    pathCode: passage[2],
    styleIndex: index % 12,
  }
}
export function relativeHeight(r, x, z) {
  const c = r.at(x, z)
  if (!c) return 0
  if (c.up === null) return (c.level * r.lift) / 2
  const [dx, dz] = directions[c.up]
  return r.lift * (c.level / 2 + (dx * (x - c.x) + dz * (z - c.z)) / r.size)
}
// The mesh, minimap and both collision sweeps share these apertures.
export function opening(r, c, i, open) {
  const b = c.next[i]
  if (!b) return 0
  if (b.hidden !== c.hidden) return open ? 1.48 : 0
  if (b.hidden) return Math.min(1.84, r.size * 0.37)
  if (c.up !== null || b.up !== null) return r.size * 0.35
  if (c.level || b.level) return r.size * 0.366
  if (Math.max(Math.abs(c.u), Math.abs(c.v), Math.abs(b.u), Math.abs(b.v)) > 1) return r.size * 0.32
  // Some corner bays form enclosed side chapels and small workshops.
  const corner = Math.abs(c.u * c.v) ? c : Math.abs(b.u * b.v) ? b : null
  if (corner && (r.index + corner.n * 3 + (i % 2) * 7) % 11 < 4) return r.size * 0.312
  return r.size / 2
}
export function fits(r, x, z, open, pad = 0.42) {
  const c = r.at(x, z)
  if (!c || (!open && c.hidden)) return false
  const dx = x - c.x,
    dz = z - c.z,
    h = r.size / 2
  for (const i of [dx >= 0 ? 1 : 3, dz >= 0 ? 2 : 0]) {
    const depth = h - Math.abs(i % 2 ? dx : dz)
    const offset = Math.abs(i % 2 ? dz : dx)
    if (depth >= pad + 1.35) continue
    const aperture = opening(r, c, i, open)
    if (!aperture) {
      const tag = c.wall[i]
      const limit = tag === 'cache' || tag === 'journal' ? 1.1 : tag ? 0.42 : c.hidden ? 0.46 : 1.02
      if (depth < limit + pad) return false
    } else if (depth < pad + 0.19 && offset > aperture - pad - 0.11) return false
  }
  return true
}
export function lineOpen(r, a, b, open, pad = 0.16) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 4)
  for (let k = 1; k < n; k++)
    if (!fits(r, a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, open, pad)) return false
  return true
}
export function pathTo(r, p, goal) {
  const start = r.at(p.x, p.z),
    end = r.at(goal.x, goal.z)
  if (!start || !end) return []
  const prev = new Map([[start, null]]),
    q = [start]
  for (const c of q) {
    if (c === end) break
    for (const b of c.next)
      if (b && !prev.has(b)) {
        q.push(b)
        prev.set(b, c)
      }
  }
  if (!prev.has(end)) throw Error('Unreachable ' + r.id)
  const path = []
  for (let c = end; c; c = prev.get(c)) path.unshift({ x: c.x, z: c.z })
  return [...path, { x: goal.x, z: goal.z }]
}

// Steer toward the middle of the next aperture, then through it.
// The compass and a pursuing guardian agree on which opening to take.
export function waypoint(r, p, target) {
  const [here, next] = pathTo(r, p, target)
  if (!next || r.at(next.x, next.z) === r.at(p.x, p.z)) return target
  const mid = { x: (here.x + next.x) / 2, z: (here.z + next.z) / 2 }
  return Math.hypot(mid.x - p.x, mid.z - p.z) < 1.13 ? next : mid
}
