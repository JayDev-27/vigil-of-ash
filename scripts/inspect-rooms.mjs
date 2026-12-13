// Test the actual movement solver rather than teleporting between room features.
import { Campaign, angle, distance } from '../src/combat.js'
import { rooms, BASE, byId } from '../src/rooms.js'
import { pathTo } from '../src/architecture.js'
export function inspectRooms() {
  let flights = 0,
    walkDoors = 0,
    passages = 0,
    entrances = 0
  const issues = []
  for (const r of rooms) {
    try {
      const g = new Campaign()
      g.s.won = [true, true]
      const p = g.p
      const use = (key, id) => {
        if (g.prompt?.[1] !== key || (id && g.prompt[2] !== id))
          throw Error('Expected ' + key + ' received ' + g.prompt?.join(',') + ' at ' + [p.x, p.z, p.level])
        g.interact()
        for (const e of g.enemies) e.hidden = true
      }
      const visits = new Set()
      const walk = (to) => {
        for (const dest of pathTo(g.room, p, to)) {
          for (let n = 0; n < 260 && distance(p, dest) > 0.16; n++) {
            g.update(1 / 60, { y: 1, yaw: angle(p, dest), sprint: true })
            visits.add(p.level)
          }
          if (distance(p, dest) > 0.21)
            throw Error('Blocked toward ' + [dest.x, dest.z] + ' at ' + [p.x, p.z, p.level])
        }
      }
      Object.assign(p, { x: r.x, z: r.z })
      use('enter', r.id)
      if (g.dormant) {
        walk(r.sigil)
        use('challenge')
      }
      if (g.enemies[0]?.kind !== r.boss + 6) throw Error('Missing guardian')
      walk(r.book)
      use('journal')
      visits.clear()
      walk(r.chest)
      if (
        p.level !== 4 ||
        Math.abs(p.y - BASE - 2 * r.lift) > 0.01 ||
        ![1, 2, 3].every((k) => visits.has(k))
      )
        throw Error('Ascent')
      flights += 2
      use('cache')
      if (r.walk) {
        walk(r.high)
        use('walk')
        use('enter', r.id)
        if (p.level !== 4) throw Error('Wrong re-entry level')
        walkDoors++
      }
      visits.clear()
      walk(r.exit)
      if (p.level !== 0 || p.y !== BASE || ![1, 2, 3].every((k) => visits.has(k))) throw Error('Descent')
      flights += 2
      use('exit')
      if (g.room || distance(r, p) > 0.06) throw Error('Wrong exterior')
      entrances++
      use('enter', r.id)
      walk(r.panel)
      use('reveal')
      walk(r.tunnel)
      use('passage', r.link)
      if (g.room !== byId.get(r.link)) throw Error('Passage destination')
      walk(g.room.exit)
      use('exit')
      passages++
    } catch (err) {
      issues.push(r.id + ' ' + err.message)
    }
  }
  if (issues.length) throw Error(issues.length + ' failure(s)\n' + issues.slice(0, 12).join('\n'))
  return { entrances, flights, walkDoors, passages }
}
