import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Campaign, brandNew, distance, angle, delta } from '../src/combat.js'
const advance = (g, seconds, input = {}) => {
  for (let i = 0; i < Math.ceil(seconds * 120); i++) g.update(1 / 120, input)
}
const near = (g, i, d = 1.7) => Object.assign(g.p, { x: g.enemies[i].x, z: g.enemies[i].z + d })
test('move relative to the camera, sprint, recover stamina, and respect the gate', () => {
  let g = new Campaign()
  advance(g, 0.55, { yaw: Math.PI / 2, y: 1, sprint: true })
  assert(g.p.x < -3)
  assert(g.p.stamina < 110)
  advance(g, 1.19)
  assert.equal(g.p.stamina, 110)
  Object.assign(g.p, { x: 0, z: -30 })
  advance(g, 1.1, { y: 1 })
  assert(g.p.z >= -32.63)
  assert.equal(g.enemies[5].z, -56)
})
test('a roll evades a hit during its initial window and has recovery frames', () => {
  const g = new Campaign(),
    e = g.enemies[0]
  near(g, 0)
  g.input('roll')
  advance(g, 0.2, { x: 1 })
  assert.equal(g.p.act, 'roll')
  g.receive(e, 10, 28, true)
  assert.equal(g.p.health, g.p.max)
  advance(g, 0.29)
  g.receive(e, 10, 28, true)
  assert.equal(g.p.health, g.p.max - 28)
  assert.equal(g.p.act, 'hurt')
})
test('a well-timed guard opens the enemy to a damaging counter', () => {
  const g = new Campaign(),
    e = g.enemies[2]
  near(g, 2)
  advance(g, 0.08, { guard: true })
  g.receive(e, 3, 24, false)
  assert.equal(e.act, 'stun')
  assert.equal(g.p.health, g.p.max)
  g.input('heavy')
  advance(g, 0.48)
  assert.equal(g.p.act, 'counter')
  assert(e.health < 30)
})
test('lock on, cycle a target and spend focus once per skill', () => {
  const g = new Campaign()
  g.p.z = -14
  g.input('lock')
  let e = g.lock
  assert(e)
  g.input('cycle')
  assert.notEqual(e, g.lock)
  g.input('art')
  advance(g, 0.22)
  assert.equal(g.p.focus, 56)
})
test('flasks apply partway through the animation, interruption cancels healing', () => {
  const g = new Campaign()
  g.p.health = 47
  g.input('heal')
  advance(g, 0.45)
  assert.equal(g.p.health, 47)
  advance(g, 0.32)
  assert.equal(g.p.health, 140)
  assert.equal(g.p.flasks, 3)
  g.p.health = 70
  advance(g, 0.41)
  g.input('heal')
  advance(g, 0.2)
  g.receive({ x: g.p.x, z: g.p.z - 1, y: g.p.y }, 2, 25, true)
  advance(g, 1.1)
  assert.equal(g.p.health, 45)
  assert.equal(g.p.flasks, 3)
})
test('death leaves recoverable ash and checkpoint progress survives a reload', () => {
  const g = new Campaign({ ...brandNew(), won: [true, false], checkpoint: 1, ash: 135 })
  g.p.z = -45
  g.receive(g.enemies[5], 50, 200, true)
  assert.equal(g.p.act, 'dead')
  assert.equal(g.s.ash, 0)
  const h = new Campaign(JSON.parse(JSON.stringify(g.s)))
  assert.equal(h.p.z, -37.6)
  h.p.z = -45
  h.input('use')
  assert.equal(h.s.ash, 135)
  assert(h.upgrade('might'))
  assert.equal(h.s.ash, 75)
  assert(!h.upgrade('might'))
  assert(h.upgrade('vigor'))
  assert.equal(h.p.max, 160)
})
test('both seals, two boss phases, nave, altar and ending can be completed with normal damage', () => {
  const events = []
  const g = new Campaign(brandNew(), (event, a) => events.push([event, a?.kind]))
  function fight(i) {
    let e = g.enemies[i]
    near(g, i, 2)
    g.lock = e
    for (let n = 0; n < 60 * 50 && e.health > 0 && g.p.health > 0; n++) {
      const d = distance(g.p, e),
        yaw = angle(g.p, e)
      let guard = e.act && e.phase > 0.23 && e.phase < 0.68 && !e.hit
      if (!g.p.act && !guard) {
        if (g.p.health < 65 && g.p.flasks) g.input('heal')
        else if (g.p.counter > 0 || g.p.stamina > 38) g.input('heavy')
        else guard = true
      }
      g.update(1 / 60, { yaw, y: d > 2 ? 1 : 0, guard })
    }
    assert.equal(e.health, 0, 'enemy ' + i + ' at ' + e.health + ' HP, hero at ' + g.p.health)
    advance(g, 1.09, { guard: true })
  }
  fight(0)
  fight(1)
  fight(2)
  Object.assign(g.p, { x: -11, z: -19 })
  g.input('use')
  assert(g.s.lit[0])
  fight(3)
  Object.assign(g.p, { x: 11, z: -19 })
  g.input('use')
  assert(g.s.lit[1])
  assert.equal(g.enemies[4].hidden, false)
  g.upgrade('might')
  g.upgrade('vigor')
  fight(4)
  assert(g.s.won[0])
  assert(events.some(([k, i]) => k === 'rage' && i === 3))
  Object.assign(g.p, { x: 0, z: -37.6 })
  g.input('use')
  assert.equal(g.s.checkpoint, 1)
  g.upgrade('might')
  fight(5)
  assert(g.s.won[1])
  assert(events.some(([k, i]) => k === 'rage' && i === 4))
  Object.assign(g.p, { x: 0, z: -66 })
  g.input('use')
  assert(events.some(([k]) => k === 'end'))
})
test('charging slows the windup and increases the damage and stagger of a heavy hit', () => {
  const g = new Campaign()
  near(g, 2)
  g.enemies[2].cooldown = 2
  g.input('heavy')
  advance(g, 0.96, { charging: true })
  assert(g.p.phase < 0.45)
  advance(g, 0.17, { charging: true })
  assert(g.p.charged)
  advance(g, 0.22)
  assert.equal(g.enemies[2].health, 44)
})
test('reliquaries give permanent upgrades once and persist across rest and reload', () => {
  const g = new Campaign()
  Object.assign(g.p, { x: 13, z: -22.3 })
  assert.equal(g.prompt[1], 'relic')
  g.interact()
  g.interact()
  assert.equal(g.p.flasks, 5)
  g.reset()
  assert.equal(g.p.flasks, 5)
  const h = new Campaign(JSON.parse(JSON.stringify(g.s)))
  assert.equal(h.p.flasks, 5)
  Object.assign(h.p, { x: 13, z: -22.3 })
  assert.notEqual(h.prompt?.[1], 'relic')
})

test('the moor starts outside, the portcullis holds until raised, and arrival saves the court', () => {
  const events = []
  const g = new Campaign(brandNew(), (key) => events.push(key))
  assert(g.outdoors && g.p.z > 62 && !g.s.open)
  g.enemies.forEach((e) => (e.hidden = true))
  advance(g, 8.3, { y: 1, sprint: true })
  assert(g.p.z > 14.35 && g.p.z < 14.55)
  assert.equal(g.prompt[1], 'gate')
  assert(!g.clearPath(g.p, { x: 0, z: 11.3 }))
  g.input('use')
  advance(g, 0.53, { y: 1 })
  assert(g.p.z > 14.35)
  advance(g, 1.73, { y: 1 })
  assert(g.s.open && g.s.entered && !g.outdoors)
  assert.equal(g.s.checkpoint, 0)
  assert.equal(events.filter((key) => key === 'arrival').length, 1)
  const copy = new Campaign(JSON.parse(JSON.stringify(g.s)))
  assert.equal(copy.p.z, 0)
  assert.equal(copy.gateLift, 1)
})
test('the western ford is shallow, with an open path through the postern', () => {
  const g = new Campaign()
  g.enemies.forEach((e) => (e.hidden = true))
  Object.assign(g.p, { x: -21, z: 50 })
  advance(g, 4.47, { y: 1, sprint: true })
  assert(g.p.z < 20)
  advance(g, 0.96, { x: 1, sprint: true })
  advance(g, 2.1, { y: 1, sprint: true })
  assert(g.s.entered && !g.s.open)
  assert.equal(g.s.checkpoint, 0)
})
test('a crouched approach from behind permits a backstab and does not alert the guard', () => {
  const g = new Campaign()
  const patrol = g.enemies[6]
  Object.assign(g.p, { x: patrol.x, z: patrol.z - 3.1, yaw: Math.PI })
  g.input('crouch')
  advance(g, 0.86, { y: 1, yaw: Math.PI })
  assert(g.p.crouch && !patrol.aggro)
  assert.equal(g.prompt[0], 'Backstab')
  g.input('attack')
  advance(g, 0.69)
  assert.equal(g.p.act, 'riposte')
  assert.equal(patrol.health, 0)
  assert(!g.p.crouch)
  assert.equal(g.s.ash, 34)
})
test('a guard walks his beat and hears a sprint at his back', () => {
  const g = new Campaign()
  const e = g.enemies[6]
  advance(g, 4)
  assert(e.z > e.origin.z + 1)
  Object.assign(g.p, { x: e.x, z: e.z - 6 })
  advance(g, 0.2, { sprint: true, y: -1 })
  assert(e.aggro)
  g.input('attack')
  advance(g, 0.03)
  assert.equal(g.p.act, 'rush')
})
test('parry creates a short riposte window, while a late guard only permits a counter', () => {
  for (let delay of [0.11, 0.37]) {
    const g = new Campaign()
    const e = g.enemies[2]
    near(g, 2)
    advance(g, delay, { guard: true })
    g.receive(e, 3, 23, false)
    assert.equal(g.prompt?.[0] === 'Riposte', delay < 0.225)
    assert(g.p.counter > 0)
  }
})
test('legacy progress and the fourth relic survive reload and discount rolls', () => {
  const legacy = { ...brandNew(), checkpoint: 0, taken: [true, true, true], ash: 31 }
  delete legacy.open
  delete legacy.entered
  const g = new Campaign(legacy)
  assert(g.outdoors && g.s.ash === 31 && g.p.flasks === 5)
  Object.assign(g.p, { x: -6, z: -81 })
  g.input('use')
  const h = new Campaign(JSON.parse(JSON.stringify(g.s)))
  assert(h.s.taken.slice(0, 4).every(Boolean))
  assert.deepEqual(h.s.taken.slice(4), [false, false, false])
  h.input('roll')
  advance(h, 0.07, { x: 1 })
  assert.equal(h.p.stamina, 93)
})
