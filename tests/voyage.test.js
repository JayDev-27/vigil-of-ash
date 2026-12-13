import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Campaign, angle, distance } from '../src/combat.js'
import { ships, islands, sights, worldPoint, harbors } from '../src/voyage.js'
import { pathTo } from '../src/architecture.js'
const step = (g, input = {}) => g.update(1 / 60, input)
function go(g, to) {
  for (let i = 0; i < 1200 && distance(g.p, to) > 0.16; i++) step(g, { yaw: angle(g.p, to), y: 1 })
  assert(distance(g.p, to) < 0.24, JSON.stringify({ to, x: g.p.x, z: g.p.z, zone: g.area }))
}
function use(g, action) {
  assert.equal(g.prompt?.[1], action, g.area + ' got ' + g.prompt + ' expected ' + action)
  g.input('use')
}
function roomGo(g, to) {
  for (const q of pathTo(g.room, g.p, to)) go(g, q)
}
function board(i) {
  const g = new Campaign()
  const b = g.vessels[i]
  Object.assign(g.p, { x: b.x, z: 144 })
  go(g, { x: b.x, z: 149 })
  use(g, 'board')
  return [g, b]
}
function sail(g, b, port) {
  go(g, worldPoint(b, -2.82, -1.21))
  use(g, 'helm')
  for (let i = 0; i < 3 && g.sea.auto !== port; i++) g.input('lock')
  assert.equal(g.sea.auto, port)
  for (let j = 0; j < 3000 && g.sea.mode === 'helm'; j++) step(g)
  assert.equal(g.sea.mode, 'deck', JSON.stringify(b))
  assert.equal(b.port, port)
  assert(distance(b, harbors(b.i)[port]) < 0.1)
  use(g, 'ashore')
}
for (let [i, ship] of ships.entries()) {
  test(ship.name + ' can sail to either island, visit each gate and return', () => {
    for (const trip of [
      [1, 2, 0],
      [2, 1, 0],
    ]) {
      const [g, b] = board(i)
      for (const port of trip) {
        sail(g, b, port)
        if (!port) break
        const a = islands[port - 1],
          pier = { x: a.x, z: a.z - 46 }
        for (const q of sights(a)) {
          const turn = { x: a.x, z: a.z - 11 }
          go(g, turn)
          go(g, q)
          use(g, 'landfall')
          assert.equal(g.room.id, q.id)
          for (const e of g.enemies) e.hidden = true
          roomGo(g, g.room.book)
          use(g, 'journal')
          roomGo(g, g.room.chest)
          use(g, 'cache')
          roomGo(g, g.room.panel)
          if (!g.s.passages[g.room.id]) use(g, 'reveal')
          roomGo(g, g.room.tunnel)
          use(g, 'passage')
          assert.notEqual(g.room.id, q.id)
          for (const e of g.enemies) e.hidden = true
          roomGo(g, g.room.exit)
          use(g, 'exit')
          go(g, turn)
          go(g, pier)
        }
        use(g, 'board')
      }
      assert.equal(g.sea, null)
      assert.equal(g.enemies, g.roster)
      assert(g.s.ports[1] && g.s.ports[2])
      const restored = new Campaign(JSON.parse(JSON.stringify(g.s)))
      assert(restored.travelPort(2))
      assert.equal(restored.sea.ship, i)
      use(restored, 'board')
      assert.equal(restored.vessels[i].port, 2)
    }
  })
  test(ship.name + ' can anchor, explore both decks and uncover the hidden boss', () => {
    const [g, b] = board(i)
    go(g, worldPoint(b, -2.89, -1.21))
    use(g, 'helm')
    for (let j = 0; j < 340; j++) step(g, { x: i ? -0.4 : 0.4, y: 1 })
    assert.equal(b.port, null)
    use(g, 'anchor')
    const here = { ...b }
    go(g, worldPoint(b, -5.42, -0.85))
    use(g, 'landfall')
    assert.equal(g.room.id, ship.cabin)
    roomGo(g, g.room.book)
    use(g, 'journal')
    roomGo(g, g.room.chest)
    use(g, 'cache')
    roomGo(g, g.room.panel)
    if (!g.s.passages[g.room.id]) use(g, 'reveal')
    roomGo(g, g.room.tunnel)
    use(g, 'passage')
    assert.equal(g.room.id, ship.hold)
    assert.equal(g.enemies[0].kind, g.room.boss + 6)
    g.enemies[0].hidden = true
    roomGo(g, g.room.exit)
    use(g, 'exit')
    assert.deepEqual(b, here)
    go(g, worldPoint(b, -1.85, -1.1))
    go(g, worldPoint(b, -1.85, 1.45))
    go(g, worldPoint(b, -9.85, 1.45))
    assert(g.p.y > 4.9)
    go(g, worldPoint(b, 1, 1.45))
    go(g, worldPoint(b, 8.6, 1.46))
    use(g, 'landfall')
    assert.equal(g.room.id, ship.hold)
    g.reset()
    assert(!g.sea && g.vessels[i].port === 0)
    assert(g.s.passages[ship.cabin])
  })
}
