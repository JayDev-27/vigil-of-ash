import {
  islands,
  ships,
  returnPort,
  newFleet,
  shipPrompt,
  useSea,
  seaExit,
  seaGoals,
  seaTask,
  helmUpdate,
  boundSea,
  chooseCourse,
  pierAt,
  floorSea,
} from './voyage.js'
import { lineOpen, waypoint, fits } from './architecture.js'
import {
  BASE,
  WALK,
  guardians,
  byId,
  rooms,
  clampWalk,
  roomMove,
  interaction,
  chamberGoals,
} from './rooms.js'
import { flames, region, shrines } from './paths.js'
import { clamp, mix, sin, cos, pi, tau, max, min, abs } from './mesh.js'
import { outside, blocked, moveOutside } from './land.js'
import { relics } from './relics.js'
import { obs, seals, floor } from './world.js'

export const names = [
  'Exile',
  'Hollow Lancer',
  'Keeper of the Veil',
  'Ilyr, the Bell Warden',
  'Maelor, the Ashen King',
  'Soryn, Keeper of the Meridian',
  ...guardians.map((g) => g.name),
]
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const angle = (a, b) => Math.atan2(a.x - b.x, a.z - b.z)
export const delta = (a, b) => Math.atan2(sin(b - a), cos(b - a))
export const turn = (a, b, s) => a + clamp(delta(a, b), -s, s)
const attackTypes = ['rush', 'riposte', 'cut', 'slash', 'power', 'counter', 'nova', 'smash', 'plunge']
export const isAttack = (a) => attackTypes.includes(a)
const def = [
  [-1, -13, 1],
  [5, -20, 1],
  [-9.5, -18.8, 2],
  [10, -19, 2],
  [0, -22, 3],
  [0, -56, 4],
  [-1.39, 39, 1],
  [1.12, 21.65, 2],
  [-20, 25, 1],
  [32, -26, 2],
  [-33, -51, 1],
  [6, -81, 2],
  [-54, 24, 2],
  [57, -14, 1],
  [-56, -52, 1],
  [3.8, 102, 2],
  [-87, -10, 2],
  [88, 9, 1],
  [2, 138, 2],
  [-5, -140, 1],
  [0, -103, 5],
]
const maxHealth = [140, 90, 152, 510, 820, 475, ...guardians.map((g) => g.hp)]
export const brandNew = () => ({
  taken: relics.map(() => false),
  lit: [false, false],
  won: [false, false],
  ports: {},
  checkpoint: 2,
  visited: flames.map((_, i) => i === 2),
  frost: false,
  notes: shrines.map(() => false),
  pin: null,
  open: false,
  explored: {},
  vigils: {},
  passages: {},
  caches: {},
  vanquished: {},
  entered: false,
  ash: 0,
  vigor: 0,
  might: 0,
  grave: null,
  cycle: 1,
})
const heroStart = (cp) => flames[cp].spawn ?? [flames[cp].x, flames[cp].z]
const asPoint = ([x, z]) => ({ x, z })
const place = (a, x, z) => {
  a.x = x
  a.z = z
  a.y = floor(z, x)
}
const actor = (x, z, kind = 0) => ({
  x,
  z,
  y: floor(z, x),
  kind,
  yaw: kind ? pi : 0,
  health: maxHealth[kind],
  max: maxHealth[kind],
  act: '',
  t: 0,
  phase: 0,
  speed: 0,
  duration: 0,
  cooldown: 0.74,
  step: 0,
  hit: false,
  aggro: false,
  poise: 0,
  combo: 0,
  origin: { x, z },
  hidden: false,
  back: 1,
  side: 0,
})
function action(a, act, duration) {
  Object.assign(a, { act, duration, t: 0, phase: 0, hit: false, block: false, charge: 0, charged: false })
}
function tick(a, dt, charging = false) {
  if (charging && a.act === 'power' && a.phase >= 0.425 && a.charge < 0.69) {
    a.charge += dt
    if (a.charge >= 0.61) a.charged = true
    return
  }
  a.t += dt
  if (a.act) {
    a.phase = clamp(a.t / a.duration)
    if (a.t >= a.duration && a.act !== 'dead') action(a, '', 0)
  }
  a.cooldown = max(0, a.cooldown - dt)
  a.poise = max(0, a.poise - 14 * dt)
}
function advance(a, yaw, d) {
  a.x -= sin(yaw) * d
  a.z -= cos(yaw) * d
}
function constrain(a, s, open) {
  const r = a.kind > 2 ? 0.72 : 0.38
  for (let [x, z, k] of obs) {
    const dx = a.x - x,
      dz = a.z - z,
      d2 = dx * dx + dz * dz
    if (d2 < (k + r) ** 2 && d2 > 1e-8) {
      const dd = Math.sqrt(d2)
      a.x = x + (dx / dd) * (k + r)
      a.z = z + (dz / dd) * (k + r)
    }
  }
  if (outside(a.prevX ?? a.x, a.prevZ ?? a.z) || a.z > 9.89) {
    moveOutside(a, open)
  } else {
    a.z = clamp(a.z, -68.8, 10.15)
    const ax = abs(a.x)
    if (!s.won[0] && a.kind !== 4) a.z = max(-32.62, a.z)
    if (a.z < -36) a.x = clamp(a.x, -11.78, 11.78)
    else if (a.z < -31.5) {
      if (ax > 2.57) {
        if (a.prevZ <= -35.98) a.z = -36.01
        else if (a.prevZ >= -31.51) a.z = -31.49
        else a.x = clamp(a.x, -2.56, 2.56)
      }
    } else if (a.z < -26 && ax > 6.35) {
      if (a.prevZ >= -26.01) a.z = -25.98
      else a.x = clamp(a.x, -6.35, 6.35)
    } else a.x = clamp(a.x, -16.45, 16.45)
  }
  a.y =
    floor(a.z, a.x) +
    (a.act === 'jump'
      ? sin(pi * a.phase) * 1.14
      : a.act === 'plunge'
        ? 0.79 * (1 - clamp(a.phase * 1.78))
        : 0)
}
export class Campaign {
  constructor(save = brandNew(), event = () => {}) {
    this.s = { ...brandNew(), ...save }
    // Existing saves retain earned progress when the outer region is introduced.
    if (save.entered === undefined && save.checkpoint === 0) this.s.checkpoint = 2
    if (save.entered === undefined && save.checkpoint === 1) this.s.entered = this.s.open = true
    this.s.notes = shrines.map((_, i) => !!save.notes?.[i])
    this.s.taken = relics.map((_, i) => !!this.s.taken[i])
    this.s.visited = flames.map(
      (_, i) => !!save.visited?.[i] || i === 2 || i === this.s.checkpoint || (i === 0 && this.s.entered),
    )
    // Move pre-atlas graves off the retired stairs without losing their ash.
    if (this.s.grave?.room && !this.s.grave.atlas)
      Object.assign(this.s.grave, { x: 0, z: 0, level: 0, atlas: true })
    this.event = event
    this.reset()
  }
  reset() {
    this.sea = null
    this.vessels = newFleet()
    this.oceanTime = 0
    this.dormant = false
    this.room = null
    this.walking = false
    const s = this.s
    this.p = {
      ...actor(...heroStart(s.checkpoint)),
      yaw: flames[s.checkpoint].yaw || 0,
      stamina: 110,
      focus: 80,
      flasks: s.taken[1] ? 5 : 4,
      regen: 0,
      guardTime: 0,
      inv: 0,
      vx: 0,
      vz: 0,
      counter: 0,
      crouch: false,
      running: false,
    }
    this.p.health = this.p.max = 140 + 20 * s.vigor
    this.enemies = def.map(([x, z, k], i) => {
      let a = actor(x, z, k)
      a.health = a.max = Math.round(a.max * (1 + 0.25 * (s.cycle - 1)))
      if (i >= 6 && k < 3) {
        // Patrols alternate between two posts and pause to survey each end.
        const [dx, dz] = [
          [0, 4.7],
          [2.53, 0],
          [3.22, 0],
          [0, 6],
          [0, 7],
          [6, 0],
          [0, 3.84],
          [0, 4.28],
          [0, 5.41],
          [0, 2.15],
          [0, 3.1],
          [0, 3.8],
          [4.4, 0],
          [0, 4.1],
        ][i - 6]
        a.patrol = { dx, dz, direction: 1, pause: 1.7 + (i % 3), elapsed: 0 }
      }
      a.hidden =
        (k === 5 && s.frost) ||
        (i === 4 && (!s.lit.every(Boolean) || s.won[0])) ||
        (i === 5 && s.won[1]) ||
        (i < 4 && s.won[0]) ||
        (i >= 2 && i < 4 && s.lit[i - 2])
      return a
    })
    this.roster = this.enemies
    this.gateLift = this.s.open ? 1 : 0
    this.lock = null
    this.boss = null
    this.queue = null
    this.frozen = 0
    this.traveled = 0
    this.curses = []
    this.event('reset', this.p)
  }
  // Only the current zone participates in combat. The valley roster stays
  // intact when a doorway is used, including patrol health and positions.
  changeZone(key, id) {
    const { s, p } = this,
      prior = this.room,
      fromWalk = this.walking
    const room = id ? byId.get(id) : null
    this.room = room
    this.walking = key === 'walk'
    this.lock = this.boss = this.queue = null
    this.curses = []
    this.enemies = this.walking || room || this.sea ? [] : this.roster
    Object.assign(p, { level: 0, vx: 0, vz: 0, speed: 0, block: false, inv: 0.65 })
    if (room) {
      s.explored[room.id] = true
      Object.assign(p, room.spawn, { y: BASE })
      if (fromWalk || key === 'passage') {
        const path = fromWalk ? room.upper : room.secret
        const end = path.at(-1)
        Object.assign(p, {
          x: end.x,
          z: end.z,
          level: end.level,
          y: BASE + (end.level * room.lift) / 2,
          yaw: angle(end, path.at(-2)),
        })
        if (!fromWalk) s.passages[room.id] = true
      }
      this.dormant = !room.hold && room.boss >= 5 && !s.vanquished[room.id]
      if (!this.dormant && !s.vanquished[room.id]) this.summon()
    } else if (prior?.offshore && this.sea) {
      seaExit(this, prior)
    } else if (this.walking) {
      Object.assign(p, prior.walk, { y: WALK, yaw: prior.walk.z < -50 ? pi : 0 })
    } else {
      Object.assign(p, { x: prior.x, z: prior.z, y: floor(prior.z, prior.x), yaw: prior.yaw + pi })
    }
    p.prevZ = p.z
    p.prevX = p.x
    this.event('threshold', p)
  }
  summon() {
    const { room, s } = this
    if (!room || s.vanquished[room.id] || this.enemies.length) return
    this.dormant = false
    const e = actor(0, room.boss < 5 ? -3.56 : -room.size * 0.74, room.boss + 6)
    e.y = BASE
    e.health = e.max = Math.round(e.max * (1 + 0.25 * (s.cycle - 1)))
    this.enemies.push(e)
    if (room.boss >= 5) {
      this.lock = e
      this.event('awaken', e)
    }
  }
  get graveHere() {
    const grave = this.s.grave
    return grave && (grave.room || null) === (this.room?.id || null) && !!grave.walk === this.walking
  }
  get outdoors() {
    if (this.room || this.walking) return false
    return outside(this.p.x, this.p.z)
  }
  get area() {
    if (this.room) return this.room.name
    if (this.sea)
      return this.sea.mode === 'island' ? islands[this.sea.port - 1].name : ships[this.sea.ship].name
    if (this.walking) return 'The High Walk'
    const { x, z } = this.p
    return flames[this.outdoors ? region(x, z) : z < -34 ? 1 : 0].name
  }
  travelPort(j) {
    if (!this.s.ports[j] || !islands[j - 1] || this.p.health <= 0) return false
    this.s.checkpoint = 9
    this.s.visited[9] = true
    this.reset()
    returnPort(this, j)
    return true
  }
  travel(i) {
    if (!this.s.visited[i] || this.p.health <= 0) return false
    this.s.checkpoint = i
    this.reset()
    this.event('save')
    this.event('travel', flames[i])
    return true
  }
  get shrine() {
    const i = region(this.p.x, this.p.z) - 7
    if (i < 0 || this.s.notes.every(Boolean)) return null
    if (!this.s.notes[i]) return shrines[i]
    return shrines
      .filter((r, j) => !this.s.notes[j])
      .sort((a, b) => distance(a, this.p) - distance(b, this.p))[0]
  }
  get objective() {
    if (this.walking) return 'Follow the parapet to a tower door'
    if (this.room) {
      const r = this.room
      if (r.at(this.p.x, this.p.z)?.hidden) return 'Follow the passage to ' + byId.get(r.link).name
      if (this.dormant && !this.p.level && !this.s.vigils[r.id])
        return 'Read the journal or challenge ' + names[6 + r.boss] + ' at the seal'
      if (this.boss) return 'Defeat ' + names[6 + r.boss]
      if (!this.s.caches[r.id]) return 'Climb both flights to the sealed coffer'
      if (!this.s.passages[r.id]) return r.mechanism + ' to uncover the passage'
      return 'Passage open to ' + byId.get(r.link).name
    }
    if (this.sea) return seaTask(this)
    if (this.p.z > 129 && pierAt(this.p) >= 0) return 'Approach the end of the pier to board'
    const next = this.shrine
    if (next)
      return 'Awaken the ' + next.name + ' shrine  ·  ' + this.s.notes.filter(Boolean).length + ' / 4'
    if (this.outdoors && region(this.p.x, this.p.z) === 6 && !this.s.frost)
      return 'Defeat Soryn at the frozen observatory'
    if (this.outdoors)
      return this.s.open
        ? 'Pass through the raised gate'
        : 'Enter the keep through the main gate or western passage'
    if (this.s.won[1]) return 'Claim the crown at the high altar'
    if (this.s.won[0]) return this.p.z < -36 ? 'Defeat Maelor, the Ashen King' : 'Enter the cathedral'
    const n = this.s.lit.filter(Boolean).length
    return n === 2 ? 'Defeat the Bell Warden' : 'Extinguish the two azure seals  ·  ' + n + ' / 2'
  }
  get targets() {
    if (this.room || this.walking) return chamberGoals(this)
    if (this.sea) return seaGoals(this)
    if (this.p.z > 125) return this.vessels.map((b) => ({ x: b.x, z: 149 }))
    const next = this.shrine
    if (next) return [next]
    if (this.outdoors && region(this.p.x, this.p.z) === 6 && !this.s.frost) return [this.enemies.at(-1)]
    if (this.outdoors)
      return this.s.open
        ? [{ x: 0, z: 10 }]
        : [
            { x: 0, z: 13.8 },
            { x: -14, z: 13.8 },
          ]
    if (this.s.won[1]) return [{ x: 0, z: -66 }]
    if (this.s.won[0]) return [this.p.z < -36 ? this.enemies[5] : { x: 0, z: -34 }]
    if (this.s.lit.every(Boolean)) return [this.enemies[4]]
    return seals.filter((_, i) => !this.s.lit[i]).map(asPoint)
  }
  live() {
    return this.enemies.filter((e) => !e.hidden && e.health > 0)
  }
  clearPath(a, b) {
    if (this.room) return !a.level && !b.level && lineOpen(this.room, a, b, this.s.passages[this.room.id])
    const count = Math.ceil(distance(a, b) * 2.5)
    for (let i = 1; i < count; i++) {
      const x = mix(a.x, b.x, i / count),
        z = mix(a.z, b.z, i / count)
      if (blocked(x, z, this.gateLift > 0.39)) return false
      if (z < -31.6 && z > -35.9 && abs(x) > 2.63 && abs(x) < 23) return false
    }
    return true
  }
  criticalTarget() {
    const p = this.p
    if (p.act) return null
    for (let e of this.live()) {
      if (
        distance(p, e) > (e.kind > 2 ? 2.58 : 2.01) ||
        (!this.room && outside(e.x, e.z) !== this.outdoors) ||
        !this.clearPath(p, e)
      )
        continue
      if (e.act === 'stun') return e
      if (!e.aggro && e.kind < 3 && abs(delta(e.yaw, angle(e, p))) > 2.16) return e
    }
    return null
  }
  nearest(yaw = this.p.yaw, range = 19, exclude = null) {
    let best = null,
      score = Infinity
    for (let e of this.live()) {
      let d = distance(this.p, e)
      if (
        (!this.room && outside(e.x, e.z) !== this.outdoors) ||
        d > range ||
        e === exclude ||
        !this.clearPath(this.p, e) ||
        (e.kind === 4 && this.p.z > -35)
      )
        continue
      let k = d + abs(delta(yaw, angle(this.p, e))) * 4
      if (k < score) {
        score = k
        best = e
      }
    }
    return best
  }
  get prompt() {
    const p = this.p,
      s = this.s
    if (p.health <= 0) return null
    const target = this.criticalTarget()
    if (target && p.stamina >= 16) return [target.act === 'stun' ? 'Riposte' : 'Backstab', 'critical']
    if (this.graveHere && abs((s.grave.level || 0) - (p.level || 0)) === 0 && distance(p, s.grave) < 2.25)
      return ['Recover ' + s.grave.ash + ' ash', 'grave']
    if (this.room || this.walking) return interaction(this)
    if (this.sea || pierAt(p) >= 0) return shipPrompt(this)
    for (const [i, r] of shrines.entries())
      if (!s.notes[i] && distance(p, r) < 2.57) return ['Awaken the ' + r.name + ' shrine', 'shrine', i]
    for (let [i, r] of relics.entries())
      if (!s.taken[i] && distance(p, r) < 2.18) return ['Open reliquary', 'relic', i]
    if (!s.open && abs(p.x) < 3.14 && abs(p.z - 13.86) < 3.8) return ['Raise the portcullis', 'gate']
    for (let i = 2; i < flames.length; i++)
      if (distance(p, flames[i]) < 2.65) return ['Rest at ' + flames[i].name, 'rest', i]
    if (this.outdoors) return interaction(this)
    if (s.won[1] && distance(p, { x: 0, z: -66 }) < 3.1) return ['Take the crown', 'end']
    for (let [i, loc] of seals.entries()) {
      if (!s.lit[i] && distance(p, asPoint(loc)) < 2.52)
        return this.enemies[i + 2].health > 0
          ? ['Defeat the Keeper', 'wait']
          : ['Extinguish the seal', 'seal', i]
    }
    const door = interaction(this)
    if (door) return door
    if (!s.won[0] && p.z < -29.5) return ['The gate is sealed', 'wait']
    if (s.won[0] && p.z > -40 && distance(p, { x: 0, z: -37.6 }) < 2.9)
      return ['Rest in the nave', 'rest', 1]
    if (
      (distance(p, { x: 0, z: 0 }) < 2.5 && this.traveled > 3) ||
      (p.z < -0.8 && p.z > -5 && abs(abs(p.x) - 4.1) < 1.75)
    )
      return ['Rest at the flame', 'rest', 0]
    return null
  }
  interact() {
    let prompt = this.prompt
    if (!prompt || this.p.act) return
    const [, key, i] = prompt,
      s = this.s
    if (useSea(this, key, i)) return
    if (key === 'critical') {
      this.input('attack')
      return
    }
    if (['enter', 'exit', 'passage', 'walk'].includes(key)) this.changeZone(key, i)
    if (key === 'challenge') this.summon()
    if (key === 'reveal') {
      s.passages[this.room.id] = true
      this.event('secret', this.p)
    }
    if (key === 'journal') {
      s.vigils[this.room.id] = true
      this.p.health = Math.min(this.p.max, this.p.health + 48)
      this.event('journal', this.p)
    }
    if (key === 'cache') {
      const value = this.room.group === 'village' ? 16 : 32
      s.caches[this.room.id] = true
      s.ash += value
      this.p.focus = 80
      this.event('cache', this.p, value)
    }
    if (key === 'gate') {
      s.open = true
      this.event('gate', this.p)
    }
    if (key === 'shrine') {
      s.notes[i] = true
      s.ash += 80
      this.p.focus = 80
      this.event('shrine', shrines[i])
    }
    if (key === 'relic') {
      s.taken[i] = true
      if (i === 1) this.p.flasks++
      this.event('relic', relics[i])
    }
    if (key === 'rest') {
      s.visited[i] = true
      s.checkpoint = i
      this.reset()
      this.event('rest')
    }
    if (key === 'seal') {
      s.lit[i] = true
      this.event('seal', asPoint(seals[i]))
      this.p.focus = 80
      if (s.lit.every(Boolean)) {
        let e = this.enemies[4]
        e.hidden = false
        e.aggro = true
        this.event('spawn', e)
      }
    }
    if (key === 'end') this.event('end')
    if (key === 'grave') {
      s.ash += s.grave.ash
      s.grave = null
      this.event('grave', this.p)
    }
    this.event('save')
  }
  cost(attr) {
    return 60 + this.s[attr] * 45
  }
  upgrade(attr) {
    let cost = this.cost(attr)
    if (this.s.ash < cost) return false
    this.s.ash -= cost
    this.s[attr]++
    if (attr === 'vigor') this.p.health = this.p.max += 20
    this.event('save')
    return true
  }
  spend(cost) {
    const p = this.p
    if (p.stamina < cost) return false
    p.stamina -= cost
    p.regen = 0.61
    return true
  }
  input(key, yaw = 0) {
    if (this.p.health <= 0) return
    if (!this.room && this.sea?.mode === 'helm') {
      if (key === 'use') this.interact()
      if (key === 'lock' || key === 'cycle') chooseCourse(this)
      return
    }
    if (key === 'crouch') {
      if (!this.p.act) this.p.crouch = !this.p.crouch
      return
    }
    if (key === 'lock') {
      this.lock = this.lock ? null : this.nearest(yaw)
      return
    }
    if (key === 'cycle') {
      this.lock = this.nearest(yaw, 19, this.lock) || this.lock
      return
    }
    if (key === 'use') {
      this.interact()
      return
    }
    this.queue = { key, ttl: 0.36 }
  }
  command(yaw, dir, mag) {
    const p = this.p
    if (!this.queue) return
    const { key } = this.queue
    if (key === 'attack' && p.act === 'jump' && p.phase > 0.19 && p.phase < 0.82 && this.spend(19)) {
      action(p, 'plunge', 0.69)
      this.queue = null
      this.event('swing', p)
      return
    }
    if (p.act && !(isAttack(p.act) && p.phase > 0.76)) return
    this.queue = null
    p.crouch = false
    if (key === 'roll' && this.spend(this.s.taken[3] ? 17 : 23)) {
      p.rollYaw = mag ? dir : p.yaw + pi
      p.backstep = !mag
      action(p, mag ? 'roll' : 'step', mag ? 0.616 : 0.402)
      p.inv = mag ? 0.417 : 0.204
      if (mag) p.yaw = dir
      this.event('dodge', p)
    } else if (key === 'jump' && this.spend(11)) {
      action(p, 'jump', 0.747)
    } else if (key === 'heal' && p.flasks && p.health < p.max) {
      action(p, 'drink', 1.03)
    } else if (key === 'art' && p.focus >= (this.s.taken[2] ? 16 : 24) && this.spend(17)) {
      p.focus -= this.s.taken[2] ? 16 : 24
      action(p, 'nova', 1.04)
      this.event('charge', p)
    } else if (['attack', 'heavy'].includes(key)) {
      let heavy = key === 'heavy',
        counter = heavy && p.counter > 0
      if (!this.spend(counter ? 14 : heavy ? 29 : 16)) return
      const special = !heavy && this.criticalTarget()
      let target = special || this.lock || this.nearest(p.yaw, p.running ? 4.78 : 3.45)
      if (target) p.yaw = angle(p, target)
      else if (mag) p.yaw = dir
      if (p.cooldown <= 0) p.combo = 0
      if (counter) p.counter = 0
      action(
        p,
        counter ? 'counter' : heavy ? 'power' : p.combo % 2 ? 'slash' : 'cut',
        counter ? 0.71 : heavy ? 0.989 : 0.58,
      )
      if (special) {
        action(p, 'riposte', 0.87)
        p.victim = special
        p.inv = 0.61
        action(special, 'stun', 0.81)
        special.aggro = true
      } else if (!heavy && p.running) {
        action(p, 'rush', 0.709)
      }
      p.combo++
      p.cooldown = 0.93
      this.event('swing', p)
    }
  }
  strike() {
    const p = this.p
    const nova = p.act === 'nova',
      heavy = !['cut', 'slash'].includes(p.act),
      counter = p.act === 'counter'
    if (nova) this.event('wave', p, 6.7)
    for (const e of this.live()) {
      const d = distance(p, e)
      if ((e.kind === 4 && !e.aggro) || (!this.room && outside(e.x, e.z) !== this.outdoors)) continue
      if (p.act === 'riposte' && p.victim !== e) continue
      if (
        d > (nova ? 6.7 : p.act === 'rush' ? 2.97 : heavy ? 2.71 : 2.34) + (e.kind > 2 ? 0.51 : 0) ||
        abs(p.y - e.y) > 1.7
      )
        continue
      if (!this.clearPath(p, e)) continue
      if (!nova && abs(delta(p.yaw, angle(p, e))) > 1.42) continue
      let dmg =
        (p.act === 'riposte'
          ? e.kind > 2
            ? 169
            : 158
          : p.act === 'rush'
            ? 55
            : counter
              ? 91
              : p.charged
                ? 108
                : nova
                  ? 65
                  : p.act === 'plunge'
                    ? 79
                    : heavy
                      ? 63
                      : 34) *
        (1 + 0.15 * this.s.might)
      if (e.act === 'stun' && p.act !== 'riposte') dmg *= 1.55
      dmg = Math.round(dmg)
      e.health = max(0, e.health - dmg)
      e.aggro = true
      e.poise += p.charged ? 115 : heavy ? 58 : 26
      if (p.act === 'riposte') {
        e.poise = 0
        action(e, 'hurt', 0.54)
        e.cooldown = 0.81
        this.event('critical', e)
      }
      this.event('hit', e, dmg)
      this.frozen = heavy ? 0.064 : 0.038
      p.focus = min(80, p.focus + (nova ? 0 : this.s.taken[4] ? 9 : 5))
      if (!e.health) {
        action(e, 'dead', 1.17)
        this.s.ash += guardians[e.kind - 6]?.ash ?? [0, 34, 74, 220, 560, 300][e.kind]
        if (e.kind > 2) {
          if (e.kind >= 6) this.s.vanquished[this.room.id] = true
          else if (e.kind === 5) this.s.frost = true
          else this.s.won[e.kind - 3] = true
          this.boss = null
          this.p.flasks = this.s.taken[1] ? 5 : 4
          this.event('victory', e)
        } else this.event('kill', e)
        if (this.lock === e) this.lock = null
        this.event('save')
      } else if (e.poise >= (e.kind === 1 ? 20 : e.kind === 2 ? 51 : 144)) {
        action(e, e.kind > 2 ? 'stun' : 'hurt', e.kind > 2 ? 1.74 : 0.355)
        e.poise = 0
        e.cooldown = 0.49
      }
    }
  }
  receive(e, range, damage, aoe) {
    const p = this.p
    if (aoe) this.event('wave', e, range)
    if (
      distance(e, p) > range ||
      !this.clearPath(e, p) ||
      p.inv > 0 ||
      p.health <= 0 ||
      (aoe && p.y - e.y > 0.44) ||
      (!aoe && abs(delta(e.yaw, angle(e, p))) > 1.39)
    )
      return
    const guard = p.block && abs(delta(p.yaw, angle(p, e))) < 1.41
    if (guard && !aoe && p.guardTime < 0.225) {
      action(e, 'stun', 1.53)
      p.counter = 1.25
      p.focus = min(80, p.focus + 15)
      this.event('parry', p)
      return
    }
    if (guard && this.spend(aoe ? 32 : 19)) {
      damage *= 0.09
      p.counter = 1.09
      this.event('guard', p)
    } else {
      action(p, 'hurt', guard ? 0.77 : 0.336)
      p.inv = 0.52
      this.event('wound', p)
    }
    p.health = max(
      0,
      p.health -
        Math.round(damage * (1 + 0.17 * (this.s.cycle - 1)) * (this.s.notes.every(Boolean) ? 0.85 : 1)),
    )
    if (p.health <= 0) {
      action(p, 'dead', 1.31)
      this.lock = null
      this.s.grave = this.s.ash
        ? {
            x: p.x,
            z: p.z,
            ash: this.s.ash,
            ...(this.room
              ? { room: this.room.id, level: p.level, atlas: true }
              : this.walking
                ? { walk: true }
                : {}),
          }
        : null
      this.s.ash = 0
      this.event('death')
      this.event('save')
    }
  }
  enemy(e, dt) {
    const p = this.p,
      d = distance(e, p),
      k = e.kind,
      boss = k > 2
    const second = boss && e.health < e.max * 0.52
    if (e.hidden) return
    tick(e, dt)
    if (e.health <= 0) {
      if (e.t > 1.34) e.hidden = true
      return
    }
    if (!this.room && outside(e.x, e.z) !== this.outdoors) {
      e.aggro = false
      if (this.boss === e) this.boss = null
      return
    }
    if (
      this.room &&
      (p.level || this.room.at(p.x, p.z)?.hidden || Math.max(abs(p.x), abs(p.z)) > this.room.d - 0.32)
    ) {
      if (this.boss === e) this.boss = null
      if (e.aggro) {
        e.aggro = false
        action(e, '', 0)
      }
      return
    }
    if ((k === 4 && p.z > -40) || (k === 5 && distance(p, e.origin) > 16)) {
      if (e.aggro) {
        place(e, e.origin.x, e.origin.z)
        e.health = e.max
        e.enraged = false
        action(e, '', 0)
        e.aggro = false
        if (this.boss === e) this.boss = null
      }
      return
    }
    if (!e.aggro) {
      const inView = abs(delta(e.yaw, angle(e, p))) < 1.24
      const hearing = p.crouch ? 0.77 : p.running ? 9.6 : p.speed > 2.2 ? 4.6 : 1.42
      const sight = p.crouch ? 4.6 : e.patrol ? 10.2 : k === 1 ? 7.9 : 6.2
      if (
        boss
          ? d < (k >= 6 ? 11.8 : k === 5 ? 10.7 : 19)
          : (d < hearing || (inView && d < sight)) && this.clearPath(e, p)
      )
        e.aggro = true
      else {
        const route = e.patrol
        if (route && !e.act) {
          const { direction, dx, dz } = route
          const post = { x: e.origin.x + direction * dx, z: e.origin.z + direction * dz }
          route.pause -= dt
          if (route.pause <= 0) {
            route.elapsed += dt
            const target = angle(e, post)
            e.yaw = turn(e.yaw, target, dt * 2.4)
            if (abs(delta(e.yaw, target)) < 0.48) advance(e, e.yaw, dt * 0.94)
            if (distance(e, post) < 0.2 || route.elapsed > 19) {
              route.direction *= -1
              route.pause = 2.46
              route.elapsed = 0
            }
          }
        }
        return
      }
    }
    if (boss) this.boss = e
    if (this.room && !e.act && !lineOpen(this.room, e, p, false, 0.42)) {
      const target = waypoint(this.room, e, p)
      e.yaw = turn(e.yaw, angle(e, target), dt * 4.5)
      if (abs(delta(e.yaw, angle(e, target))) < 0.61)
        advance(e, angle(e, target), dt * (second ? 3.68 : 2.68))
      return
    }
    let aim = angle(e, p)
    if (e.act !== 'stun' && (!isAttack(e.act) || e.phase < 0.31))
      e.yaw = turn(e.yaw, aim, dt * (boss ? 3.1 : 4.3))
    if (second && !e.enraged) {
      action(e, 'nova', 1.67)
      e.enraged = true
      this.event('rage', e)
      if (k === 4 || k === 7 || k === 8 || k === 10 || (k > 10 && k % 3 === 1)) this.curse(e, 6)
    }
    const reach = boss ? 3.51 : 2.31
    if (!e.act) {
      if (k >= 6 && e.cooldown <= 0 && d > 5 && e.combo % 3 === 0) {
        const leap = k === 9 || k === 6 || k === 8 || (k > 10 && k % 3 !== 1)
        action(e, leap ? 'plunge' : 'nova', k === 9 ? 1.32 : 1.76)
        if (!leap || k === 8) this.curse(e, second ? 5 : 3)
        this.event('wind', e)
        e.combo++
      } else if (k === 4 && e.cooldown <= 0 && d > 4.3) {
        if (e.combo % 2 === 0) {
          action(e, 'nova', 1.59)
          this.curse(e, second ? 5 : 3)
        } else {
          action(e, 'plunge', 1.68)
          this.event('wind', e)
        }
        e.combo++
      } else if (d > reach * 0.83) {
        advance(e, e.yaw, dt * (boss ? (second ? 3.68 : 2.68) : k === 1 ? 1.74 : 2.17))
      } else if (e.cooldown <= 0) {
        let chain =
          k === 5
            ? ['plunge', 'cut', 'nova', 'slash', 'power', 'nova']
            : k === 4
              ? ['smash', 'slash', 'plunge', 'nova', 'cut', 'power']
              : ['smash', 'cut', 'slash', 'nova', 'power']
        if (k >= 6) chain = guardians[k - 6].chain
        let move = boss ? chain[e.combo % chain.length] : ['cut', 'slash', 'power'][e.combo % 3]
        if (([4, 7, 8, 10].includes(k) || (k > 10 && k % 3 === 2)) && move === 'nova')
          this.curse(e, second ? 5 : 3)
        action(
          e,
          move,
          (move === 'nova' ? 1.64 : move === 'cut' || move === 'slash' ? 1.137 : 1.48) *
            (second ? 0.79 : 1) *
            (guardians[k - 6]?.tempo ?? 1),
        )
        e.combo++
        this.event('wind', e)
      } else if (d < reach * 0.54) advance(e, e.yaw, -dt * 0.66)
      else advance(e, e.yaw + pi / 2, dt * (e.combo % 2 ? 0.63 : -0.63))
    } else if (isAttack(e.act)) {
      const fast = ['cut', 'slash'].includes(e.act),
        nova = e.act === 'nova'
      if (e.act === 'plunge' && e.phase > 0.12 && e.phase < 0.6 && d > 1.41) advance(e, e.yaw, dt * 13)
      if (!nova && e.phase > 0.28 && e.phase < 0.54 && d > 1.35)
        advance(e, e.yaw, dt * (e.act === 'smash' ? 6.4 : 2.2))
      if (e.phase >= (fast ? 0.435 : 0.617) && !e.hit) {
        e.hit = true
        this.receive(e, nova ? 6.55 : reach, boss ? (fast ? 31 : nova ? 46 : 41) : k === 1 ? 18 : 24, nova)
        e.cooldown = e.duration * (1 - e.phase) + (boss && second ? 0.15 : 0.55)
      }
    }
    if (!boss && distance(e, e.origin) > 14 && d > 8) {
      e.aggro = false
      place(e, e.origin.x, e.origin.z)
    }
  }
  curse(e, count) {
    const toward = angle(e, this.p)
    if (this.room) {
      const limit = this.room.cut - 0.3
      for (let i = 0; i < count; i++) {
        const pattern = guardians[e.kind - 6]?.pattern
        const a = (i * pi * 2) / (count - 1) + (pattern ?? 0) * 0.73,
          r = i ? (pattern === 2 ? i * 0.88 : pattern === 3 ? 2.56 : 3.58) : 0
        const x = clamp(
          this.p.x + (e.kind === 7 || pattern === 1 ? sin(toward) * i * 0.94 : cos(a) * r),
          -limit,
          limit,
        )
        const z = clamp(
          this.p.z + (e.kind === 7 || pattern === 1 ? cos(toward) * i * 0.94 : sin(a) * r),
          -limit,
          limit,
        )
        this.curses.push({
          x,
          z,
          y: BASE,
          yaw: 0,
          kind: e.kind,
          radius: e.kind === 7 ? 1.32 : 1.97,
          ttl: 1.19 + i * 0.18,
        })
      }
      return
    }
    for (let i = 0; i < count; i++) {
      const side = i ? (i % 2 ? -1 : 1) : 0,
        r = Math.ceil(i / 2) * 2.77
      const x = clamp(this.p.x + side * r * cos(toward), -11, 11),
        z = clamp(this.p.z - side * r * sin(toward), -68, -40.4)
      this.curses.push({ x, z, y: floor(z, x), yaw: 0, kind: 4, radius: 1.72, ttl: 1.36 + i * 0.19 })
    }
  }
  update(
    dt,
    { yaw = 0, x = 0, y = 0, guard = false, sprint = false, walk = false, charging = false } = {},
  ) {
    const p = this.p
    this.oceanTime += dt
    if (helmUpdate(this, dt, x, y, sprint)) return
    if (this.frozen > 0) {
      this.frozen -= dt
      return
    }
    if (this.curses.length) {
      if (this.room ? !this.boss : this.outdoors || this.s.won[1] || p.z > -40) this.curses = []
      this.curses = this.curses.filter((mark) => {
        mark.ttl -= dt
        if (mark.ttl > 0) return true
        this.receive(mark, mark.radius, 34, true)
        return false
      })
    }
    if (this.s.open) this.gateLift = min(1, this.gateLift + dt * 0.53)
    const previouslyCharged = p.charged
    tick(p, dt, charging)
    if (p.charged && !previouslyCharged) this.event('ready', p)
    if (p.health <= 0) return
    if (
      this.lock &&
      ((!this.room && outside(this.lock.x, this.lock.z) !== this.outdoors) || !this.clearPath(p, this.lock))
    )
      this.lock = null
    if (this.lock && (distance(p, this.lock) > 23 || this.lock.hidden || !this.lock.health))
      this.lock = null
    if (this.queue && (this.queue.ttl -= dt) < 0) this.queue = null
    p.inv -= dt
    p.regen -= dt
    p.counter -= dt
    const mag = clamp(Math.hypot(x, y)),
      dir = yaw - Math.atan2(x, y)
    this.command(yaw, dir, mag)
    p.block = guard && !p.act
    p.guardTime = p.block ? p.guardTime + dt : 0
    const running =
      sprint && mag > 0.1 && !p.block && !p.act && p.stamina > 1 && (!p.exhausted || p.stamina > 28)
    p.running = running
    if (running) {
      p.crouch = false
      p.exhausted = false
      const engaged = this.enemies.some((e) => e.aggro && !e.hidden && e.health && distance(p, e) < 15)
      this.spend((engaged ? 13 : 3) * dt * (this.s.taken[5] ? 0.5 : 1))
      if (p.stamina <= 1) p.exhausted = true
    }
    if (p.regen <= 0 && !isAttack(p.act))
      p.stamina = min(110, p.stamina + dt * (p.block ? 14 : 34) * (this.s.taken[0] ? 1.3 : 1))
    let speed = (running ? 7.19 : p.crouch ? 1.94 : walk ? 1.61 : p.block ? 2.3 : 4.16) * mag
    if (this.outdoors && p.y < -0.08 && abs(p.x + 21) > 1.6) speed *= 0.66
    if (p.act && p.act !== 'jump') speed *= p.act === 'drink' ? 0.22 : 0
    if (!p.act || p.act === 'jump') {
      let aim = this.lock && !running ? angle(p, this.lock) : mag ? dir : p.yaw
      p.yaw = turn(p.yaw, aim, dt * 13.5)
    }
    p.vx = mix(p.vx, -sin(dir) * speed, 1 - Math.exp(-dt * 19))
    p.vz = mix(p.vz, -cos(dir) * speed, 1 - Math.exp(-dt * 19))
    p.prevZ = p.z
    p.prevX = p.x
    let px = p.x,
      pz = p.z
    p.x += p.vx * dt
    p.z += p.vz * dt
    if (p.act === 'roll' || p.act === 'step')
      advance(p, p.rollYaw, dt * (p.backstep ? 5.1 : 9.64) * sin(p.phase * pi) ** 0.68)
    if (p.act === 'hurt') advance(p, p.yaw, -dt * 1.91)
    if (isAttack(p.act)) {
      const fast = ['cut', 'slash'].includes(p.act)
      if (p.phase > 0.16 && p.phase < 0.51 && p.act !== 'nova' && p.act !== 'riposte')
        advance(p, p.yaw, dt * (p.act === 'rush' ? 7.8 : fast ? 2.92 : 2.36))
      if (!p.hit && p.phase >= (fast ? 0.39 : 0.573)) {
        p.hit = true
        this.strike()
      }
    }
    if (p.act === 'drink' && !p.hit && p.phase > 0.61) {
      p.hit = true
      p.health = min(p.max, p.health + (this.s.taken[6] ? 120 : 96))
      p.flasks--
      this.event('heal', p)
    }
    for (let e of this.enemies) {
      let x = e.x,
        z = e.z
      e.prevZ = z
      e.prevX = x
      this.enemy(e, dt)
      if (e.hidden || e.health <= 0) continue
      if (!this.room && outside(e.x, e.z) !== this.outdoors) {
        e.speed = 0
        continue
      }
      if (p.act !== 'roll') {
        let d = distance(e, p),
          r = e.kind > 2 ? 1.37 : 0.93
        if (d < r) {
          let a = angle(p, e)
          advance(p, a, (d - r) * 0.79)
          advance(e, a, (r - d) * 0.21)
        }
      }
      for (let other of this.enemies) {
        if (other === e || other.hidden || !other.health) continue
        let d = distance(e, other)
        if (d < 1.09) advance(e, angle(e, other), (d - 1.09) * 0.51)
      }
      if (this.room) {
        const limit = this.room.d - 1.83
        e.x = clamp(e.x, -limit, limit)
        e.z = clamp(e.z, -this.room.d + 1.74, this.room.d - 1.85)
        if (!fits(this.room, e.x, z, false)) e.x = x
        if (!fits(this.room, e.x, e.z, false)) e.z = z
        e.y = BASE
      } else constrain(e, this.s, this.gateLift > 0.39)
      if (e.act === 'plunge')
        e.y = (this.room ? BASE : floor(e.z, e.x)) + 2.1 * sin(pi * clamp(e.phase / 0.608))
      if (e.kind === 4) e.z = min(e.z, -39.9)
      e.speed = Math.hypot(e.x - x, e.z - z) / dt
      this.steps(e, dt)
    }
    if (this.room || this.walking || this.sea) {
      if (this.sea && !this.room) boundSea(this, p)
      else if (this.room) roomMove(this.room, p, this.s.passages[this.room.id])
      else clampWalk(p)
      if (p.act === 'jump') p.y += sin(pi * p.phase) * 1.14
      if (p.act === 'plunge') p.y += 0.79 * (1 - clamp(p.phase * 1.78))
    } else {
      constrain(p, this.s, this.gateLift > 0.39)
      if (pierAt(p) >= 0) p.y = floorSea(this, p)
      if (this.s.pin && distance(p, this.s.pin) < 2.42) {
        this.s.pin = null
        this.event('save')
      }
      for (let i = 1; i < flames.length; i++) {
        if (this.s.visited[i] || distance(p, flames[i]) > 4.25 || (i === 1 && !this.s.won[0])) continue
        this.s.visited[i] = true
        this.event('discover', flames[i])
        this.event('save')
      }
      if ((!this.s.entered || this.s.checkpoint >= 2) && p.prevZ >= 9.7 && p.z < 9.7 && abs(p.x) < 16.46) {
        this.s.entered = this.s.visited[0] = true
        this.s.checkpoint = 0
        this.event('arrival')
        this.event('save')
      }
    }
    p.speed = Math.hypot(p.x - px, p.z - pz) / dt
    p.side = sin(p.yaw - dir) * mag
    p.back = cos(dir - p.yaw)
    this.traveled += p.speed * dt
    this.steps(p, dt)
  }
  steps(a, dt) {
    a.step += min(8, a.speed) * dt
    if (a.step > 1.47) {
      a.step = 0
      if (!a.crouch && distance(this.p, a) < 11) this.event('foot', a)
    }
  }
}
