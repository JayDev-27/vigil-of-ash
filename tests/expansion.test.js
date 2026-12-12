import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Campaign, angle, brandNew, distance } from '../src/combat.js'
import { flames, wildRoads, bounds, shrines } from '../src/paths.js'
import { relics } from '../src/relics.js'
import { floor, blocked } from '../src/land.js'

const restore = (g) => new Campaign(JSON.parse(JSON.stringify(g.s)))
function walk(g, x, z) {
  const target = { x, z }
  for (let j = 0; j < 700 && distance(g.p, target) > 0.2; j++) {
    g.update(1 / 60, { y: 1, yaw: angle(g.p, target), sprint: true })
    assert(Number.isFinite(g.p.y))
  }
  assert(distance(g.p, target) < 0.21, 'Cannot reach ' + [x, z] + ' from ' + [g.p.x, g.p.z])
}
test('the enlarged valley, both lakeshores and the entire loop are walkable in both directions', () => {
  const area = (bounds.east - bounds.west) * (bounds.south - bounds.north)
  assert(area >= 2 * 144 * 228)
  const g = new Campaign()
  g.enemies.forEach((e) => (e.hidden = true))
  for (const path of [
    ...wildRoads,
    [
      [13, 55],
      [13, 21],
    ],
    [
      [-54, 50],
      [-54, 15],
    ],
  ]) {
    const [x, z] = path[0]
    Object.assign(g.p, { x, z })
    for (const [x, z] of [...path, ...[...path].reverse()]) walk(g, x, z)
  }
  assert(floor(32, -54) < 0)
  assert(floor(38, 13) < 0)
  assert.equal(blocked(0, 13.86, false), true)
  assert.equal(blocked(-14, 13.86, false), false)
})
test('visiting an outer flame unlocks travel, while resting binds a new respawn point', () => {
  let g = new Campaign()
  for (let i = 3; i < flames.length; i++) {
    assert(!g.travel(i))
    const { x, z, spawn, yaw } = flames[i]
    Object.assign(g.p, { x: x + 1.5, z })
    g.update(1 / 60)
    assert(g.s.visited[i])
    assert.equal(g.s.checkpoint, 2)
    assert.equal(g.prompt[1], 'rest')
    g.interact()
    g = restore(g)
    assert.equal(g.s.checkpoint, i)
    assert.equal(g.area, flames[i].name)
    assert.deepEqual([g.p.x, g.p.z], spawn)
    assert.equal(g.p.yaw, yaw)
    assert(g.travel(2))
    assert(g.travel(i))
    assert(g.travel(2))
  }
  assert(!g.travel(0) && !g.travel(1))
  assert(g.travel(3))
  Object.assign(g.p, { x: -14, z: 15 })
  walk(g, -14, 6)
  assert.equal(g.s.checkpoint, 0)
  assert(g.travel(2) && g.travel(0))
})
test('waypoint survives a reload and clears upon arrival', () => {
  const g = new Campaign({ ...brandNew(), pin: { x: 0, z: 61 } })
  const h = restore(g)
  assert.deepEqual(h.s.pin, g.s.pin)
  walk(h, 0, 61)
  assert.equal(restore(h).s.pin, null)
})
test('all three outer relics apply and persist with previous upgrades', () => {
  let g = new Campaign()
  for (let i = 4; i < relics.length; i++) {
    let { x, z } = relics[i]
    Object.assign(g.p, { x: x + 1, z })
    assert.equal(g.prompt[2], i)
    g.interact()
    assert(g.s.taken[i])
    g = restore(g)
  }
  for (let i = 0; i < 60; i++) g.update(1 / 60, { y: 1, sprint: true })
  assert(Math.abs(g.p.stamina - 108.5) < 0.01)
  g.p.health = 9
  g.input('heal')
  for (let i = 0; i < 80; i++) g.update(1 / 60)
  assert.equal(g.p.health, 129)
  Object.assign(g.p, { x: -1, z: -11.5, y: 0, focus: 0, yaw: 0, act: 'cut' })
  g.strike()
  assert.equal(g.p.focus, 9)
})
test('the northern boss resets when you leave, enrages, and stays defeated independently of the castle', () => {
  const events = []
  const g = new Campaign(brandNew(), (event, a) => events.push([event, a?.kind]))
  const boss = g.enemies.find((e) => e.kind === 5)
  Object.assign(g.p, { x: 0, z: -96 })
  g.update(1 / 60)
  assert.equal(g.boss, boss)
  boss.health -= 1
  g.p.x = 21
  g.update(1 / 60)
  assert.equal(g.boss, null)
  assert.equal(boss.health, boss.max)
  Object.assign(g.p, { x: 0, z: -101 })
  g.lock = boss
  for (let i = 0; i < 3600 && g.p.health && boss.health; i++) {
    let guard = boss.act && boss.phase > 0.23 && boss.phase < 0.68 && !boss.hit
    if (!g.p.act && !guard) {
      if (g.p.health < 65 && g.p.flasks) g.input('heal')
      else if (g.p.counter > 0 || g.p.stamina > 38) g.input('heavy')
      else guard = true
    }
    g.update(1 / 60, { yaw: angle(g.p, boss), y: distance(g.p, boss) > 2 ? 1 : 0, guard })
  }
  assert.equal(boss.health, 0)
  assert(events.some(([event, kind]) => event === 'rage' && kind === 5))
  assert(g.s.frost)
  assert.deepEqual(g.s.won, [false, false])
  assert.equal(g.s.ash, 300)
  assert(restore(g).enemies.find((e) => e.kind === 5).hidden)
})

test('all four shrines pay once, survive reloading and together reduce incoming damage by 15%', () => {
  const legacy = brandNew()
  delete legacy.notes
  legacy.visited.length = 7
  let g = new Campaign(legacy)
  for (const [i, { x, z }] of shrines.entries()) {
    g.enemies.forEach((e) => (e.hidden = true))
    Object.assign(g.p, { x: x + 1.5, z, y: floor(z, x + 1.5) })
    assert.deepEqual(g.prompt.slice(1), ['shrine', i])
    g.interact()
    g.interact()
    assert.equal(g.s.ash, 80 * (i + 1))
    g = restore(g)
    assert(g.s.notes[i])
    const probe = restore(g)
    const { p } = probe
    probe.receive({ x: p.x, z: p.z, y: p.y, yaw: 0, kind: 1 }, 3, 40, true)
    assert.equal(p.health, p.max - (i === 3 ? 34 : 40))
  }
})
