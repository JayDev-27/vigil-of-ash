// Walk each flight in both directions, recover both exits and test the
// alternate route. Can run headlessly or against the generated village.
import { Campaign, angle, distance } from '../src/combat.js'
import { rooms, BASE, byId } from '../src/rooms.js'
export function inspectRooms() {
  let flights = 0,
    walkDoors = 0,
    passages = 0,
    returned = 0
  const issue = []
  for (const r of rooms) {
    try {
      const g = new Campaign()
      g.s.won = [true, true]
      g.roster.forEach((e) => (e.hidden = true))
      const p = g.p
      const use = (key, id) => {
        if (g.prompt?.[1] !== key || (id && g.prompt?.[2] !== id))
          throw Error('Expected ' + key + ' received ' + g.prompt?.join(',') + ' at ' + [p.x, p.z, p.level])
        g.interact()
        for (const e of g.enemies) e.hidden = true
      }
      const walk = (x, z) => {
        const dest = { x, z }
        for (let n = 0; n < 470 && distance(p, dest) > 0.17; n++)
          g.update(1 / 60, { y: 1, yaw: angle(p, dest), sprint: true })
        if (distance(p, dest) > 0.21) throw Error('Blocked to ' + [x, z] + ' at ' + [p.x, p.z, p.level])
      }
      Object.assign(p, { x: r.x, z: r.z })
      use('enter', r.id)

      walk(0, 0)
      walk(-r.side * (r.w + r.bay - 2.72), 0)
      use('journal')
      walk(0, 0)
      const { steps: a, other: b, d, run } = r
      const front = run + 1.23,
        rear = -run - 1.21
      walk(0, front)
      walk(a.x, front)
      walk(a.x, rear)
      if (p.level !== 2 || Math.abs(p.y - BASE - r.lift) > 0.01) throw Error('First landing')
      walk(b.x, rear)
      walk(b.x, front)
      if (p.level !== 4 || Math.abs(p.y - BASE - 2 * r.lift) > 0.01) throw Error('Upper gallery')
      flights += 2
      walk(r.chest.x, d - 2.62)
      use('cache')
      if (r.walk) {
        walk(0, d - 1.8)
        use('walk')
        use('enter', r.id)
        if (p.level !== 4) throw Error('Wrong re-entry level')
        walkDoors++
      }
      walk(b.x, front)
      walk(b.x, rear)
      walk(a.x, rear)
      walk(a.x, front)
      if (p.level !== 0 || p.y !== BASE) throw Error('Ground floor')
      flights += 2
      walk(0, front)
      walk(0, d - 1.7)
      use('exit')
      if (g.room || distance(r, p) > 0.06) throw Error('Wrong exterior')
      returned++
      use('enter', r.id)
      walk(0, -d + 1.45)
      use('reveal')
      walk(0, -d - 9)
      use('passage', r.link)
      if (g.room !== byId.get(r.link)) throw Error('Passage destination')
      walk(0, 0)
      walk(0, g.room.d - 2.16)
      use('exit')
      passages++
    } catch (err) {
      issue.push(r.id + ' ' + err.message)
    }
  }
  if (issue.length) throw Error(issue.length + ' failure(s)\n' + issue.slice(0, 12).join('\n'))
  return { entrances: returned, flights, walkDoors, passages }
}
