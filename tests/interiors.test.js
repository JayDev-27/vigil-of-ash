import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Campaign, angle, distance, brandNew } from '../src/combat.js'
import { seaRooms, rooms, guardians, BASE, WALK, crossing, register, linkRooms } from '../src/rooms.js'
import { inspectRooms } from '../scripts/inspect-rooms.mjs'

import { plans } from '../src/plans.js'
import { fits } from '../src/architecture.js'
// Village and ridge doors are normally registered by the WebGL scenery builder.
// Give each a separate approach for controller tests without a GPU.
for (const [i, id] of Object.keys(plans).entries())
  if (/^(home|march)/.test(id))
    register(id, id, 10 * i, 80, 0, 'archive', id.startsWith('home') ? 'village' : 'watch')
linkRooms()
test('each building has its own footprint, passage, guardian and combat sequence', () => {
  assert.equal(rooms.length, 84)
  const shape = (r) => {
    const cells = r.cells.filter((c) => !c.level && !c.hidden)
    const options = []
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        for (const swap of [true, false]) {
          const points = cells.map(({ u, v }) => (swap ? [v * x, u * z] : [u * x, v * z]))
          const left = Math.min(...points.map((p) => p[0])),
            top = Math.min(...points.map((p) => p[1]))
          options.push(
            points
              .map(([a, b]) => [a - left, b - top].join(','))
              .sort()
              .join('/'),
          )
        }
    return options.sort()[0]
  }
  const every = [...rooms, ...seaRooms]
  assert.equal(every.length, 92)
  for (const keys of [
    every.map(shape),
    every.map((r) => r.pathCode),
    every.map((r) => r.boss),
    guardians.map((g) => g.name),
    guardians.map((g) => g.chain.join('-')),
  ])
    assert.equal(new Set(keys).size, every.length)
  for (const r of rooms) {
    assert(r.ceiling > 3)
    assert(fits(r, r.spawn.x, r.spawn.z, false))
    for (const cell of r.cells) assert.equal(fits(r, cell.x, cell.z, false), !cell.hidden)
  }
})
test('both stairs, coffer, gallery, concealed routes and exits are usable', () => {
  const result = inspectRooms()
  assert.equal(result.entrances, rooms.length)
  assert.equal(result.walkDoors, 20)
  assert.equal(result.passages, rooms.length)
  assert.equal(result.flights, rooms.length * 4)
})
test('a legacy save can discover a passage and preserve it across death and fast travel', () => {
  const s = brandNew()
  for (const k of ['explored', 'caches', 'passages', 'vanquished', 'vigils']) delete s[k]
  const g = new Campaign(s)
  const r = rooms[1]
  g.changeZone('enter', r.id)
  const p = g.p
  p.x = r.panel.x
  p.z = r.panel.z
  g.input('use')
  assert.ok(g.s.passages[r.id])
  g.s.ash = 69
  p.inv = 0
  g.receive({ ...p, kind: 1 }, 2, 300, true)
  assert.equal(g.s.grave.room, r.id)
  g.reset()
  assert(!g.graveHere)
  const h = new Campaign(JSON.parse(JSON.stringify(g.s)))
  h.changeZone('enter', r.id)
  assert(h.s.passages[r.id])
  h.p.x = r.panel.x
  h.p.z = r.panel.z
  assert.equal(h.prompt[1], 'grave')
  h.input('use')
  assert.equal(h.s.ash, 69)
  assert.equal(h.s.grave, null)
  assert(h.travel(2))
  assert(!h.room && !h.walking && h.enemies.length === 21)
})
test('the parapet connects both wings around the north curtain and prevents stepping off', () => {
  const g = new Campaign()
  g.changeZone('enter', 'east0')
  g.changeZone('walk')
  const walk = (x, z) => {
    let dest = { x, z },
      p = g.p
    for (let i = 0; i < 1600 && distance(p, dest) > 0.22; i++)
      g.update(1 / 60, { yaw: angle(p, dest), y: 1, sprint: true })
    assert(distance(p, dest) < 0.23)
    assert.equal(p.y, WALK)
  }
  walk(28.8, -78)
  walk(-28.8, -78)
  walk(-28.8, 14)
  assert.equal(g.prompt[2], 'west0')
  g.interact()
  assert.equal(g.p.level, 4)
  assert.equal(g.p.y, BASE + 2 * g.room.lift)
})
for (const r of [...rooms, ...seaRooms].filter((r) => r.boss >= 0))
  test(
    guardians[r.boss].name + ' engages, changes phase and stays defeated without affecting other bosses',
    () => {
      const events = []
      // Spend a checkpoint reward before the two hardest fights.
      const save = brandNew()
      if (r.id === 'lantern' || r.id === 'eastcourt2') {
        save.ash = 220
      }
      const g = new Campaign(save, (ev) => events.push(ev))
      if (r.id === 'lantern' || r.id === 'eastcourt2') {
        g.upgrade('might')
        g.upgrade('vigor')
      }
      const before = g.s.ash
      g.changeZone('enter', r.id)
      if (g.dormant) {
        g.p.z = 0
        g.input('use')
      }
      const e = g.enemies[0]
      assert.equal(e.kind, r.boss + 6)
      g.lock = e
      for (let i = 0; i < 5400 && g.p.health && e.health; i++) {
        const p = g.p
        let guard = e.act && e.phase > 0.23 && e.phase < 0.68 && !e.hit
        const danger = r.id === 'lantern' && g.curses.some((c) => c.ttl < 0.31 && distance(c, p) < 2.24)
        if (!p.act && danger) g.input('roll')
        else if (!p.act && !guard) {
          if (p.health < 65 && p.flasks) g.input('heal')
          else if (p.counter > 0 || p.stamina > 38) g.input('heavy')
          else guard = true
        }
        g.update(1 / 60, { yaw: angle(p, e), y: distance(p, e) > 2.02 ? 1 : 0, guard, x: danger ? 1 : 0 })
      }
      assert(events.includes('rage'))
      assert.equal(e.health, 0)
      assert.equal(g.s.ash - before, guardians[r.boss].ash)
      assert.deepEqual(g.s.won, [false, false])
      assert.equal(g.s.frost, false)
      const restored = new Campaign(JSON.parse(JSON.stringify(g.s)))
      restored.changeZone('enter', r.id)
      assert.equal(restored.enemies.length, 0)
    },
  )

test('only a deliberate approach crosses a door and the return faces away from it', () => {
  const g = new Campaign(brandNew(), () => {})
  for (const r of rooms) {
    g.changeZone('enter', r.id)
    Object.assign(g.p, { x: r.exit.x, z: r.exit.z })
    assert.equal(crossing(g, { yaw: Math.PI, y: 1, x: 0 }), true)
    assert.equal(crossing(g, { yaw: Math.PI, y: 0, x: 1 }), false)
    assert.equal(crossing(g, { yaw: 0, y: 1, x: 0 }), false)
    g.interact()
    assert.equal(g.room, null)
    assert.equal(crossing(g, { yaw: g.p.yaw, y: 1, x: 0 }), false)
  }
})

test('a sprint past the clearance point and an inward approach on either parapet both enter', () => {
  for (const r of rooms.filter((r) => r.walk)) {
    const g = new Campaign(brandNew())
    const input = (yaw) => ({ yaw, y: 1, x: 0 })
    g.changeZone('enter', r.id)
    g.changeZone('walk')
    const yaw = (Math.sign(r.walk.x) * Math.PI) / 2
    assert(crossing(g, input(yaw)))
    assert(!crossing(g, input(-yaw)))
    assert(!crossing(g, input(Math.PI)))
    g.interact()
    assert.equal(g.room, r)
    assert.equal(g.p.level, 4)
  }
  const g = new Campaign(brandNew())
  const r = rooms.find((r) => r.id === 'west0')
  Object.assign(g.p, { x: r.x, z: r.z - 1.55 })
  assert(crossing(g, { yaw: 0, y: 1, x: 0 }))
})

test('guardians follow the open arches into side bays without cutting through stone', () => {
  for (const r of rooms) {
    const g = new Campaign(brandNew())
    g.changeZone('enter', r.id)
    if (g.dormant) g.summon()
    const e = g.enemies[0]
    e.aggro = true
    const bay = r.cells[r.index % 2 ? 6 : 8]
    Object.assign(g.p, { x: bay.x, z: bay.z })
    for (let i = 0; i < 720 && distance(g.p, e) > 3.67; i++) {
      g.update(1 / 60, {})
      assert(fits(r, e.x, e.z, false), r.id)
    }
    assert(distance(g.p, e) < 3.8, r.id + ' failed to pursue')
  }
})
