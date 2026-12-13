import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Campaign, angle, distance, brandNew } from '../src/combat.js'
import { rooms, guardians, BASE, WALK } from '../src/rooms.js'
import { inspectRooms } from '../scripts/inspect-rooms.mjs'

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
  p.z = -r.d + 0.74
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
  h.p.z = -r.d + 0.74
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
for (const r of rooms.filter((r) => r.boss >= 0))
  test(
    guardians[r.boss].name + ' engages, changes phase and stays defeated without affecting other bosses',
    () => {
      const events = []
      // The High Lantern is reached after Ilyr. Spend part of that reward.
      const save = brandNew()
      if (r.id === 'lantern') {
        save.ash = 220
      }
      const g = new Campaign(save, (ev) => events.push(ev))
      if (r.id === 'lantern') {
        g.upgrade('might')
        g.upgrade('vigor')
      }
      const before = g.s.ash
      g.changeZone('enter', r.id)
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
