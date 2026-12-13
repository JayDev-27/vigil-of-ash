import { harbors, islands, sights, ships } from './voyage.js'
const X = (x) => 720 + x * 3.42,
  Z = (z) => 164 + (z - 145) * 3.05
const gold = '#dec28a',
  light = '#fff1c5',
  blue = '#92dada'
export function pickPort(canvas, e, g) {
  const r = canvas.getBoundingClientRect()
  const x = ((e.clientX - r.left) * 1440) / r.width,
    z = ((e.clientY - r.top) * 1200) / r.height
  return harbors(g.sea.ship).findIndex(
    (h, i) =>
      Math.hypot(X(h.x) - x, Z(h.z) - z) < 62 || (i && Math.hypot(X(h.x) - x, Z(h.z + 56) - z) < 143),
  )
}
export function seaChart(canvas, g) {
  const c = canvas.getContext('2d'),
    s = g.sea,
    b = g.vessels[s.ship],
    ports = harbors(s.ship)
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  const gradient = c.createRadialGradient(720, 611, 60, 720, 611, 913)
  gradient.addColorStop(0, '#20414a')
  gradient.addColorStop(1, '#080f17')
  c.fillStyle = gradient
  c.fillRect(0, 0, 1440, 1200)
  const text = (value, x, y, size, color = gold) => {
    c.font = '500 ' + size + 'px Cinzel,Georgia'
    c.textAlign = 'center'
    c.fillStyle = color
    c.shadowColor = '#040910'
    c.shadowBlur = 8
    c.fillText(value, x, y)
    c.shadowBlur = 0
  }
  function disc(x, y, r, tint, fill) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    c.lineWidth = 2
    c.strokeStyle = tint
    c.stroke()
  }
  for (let i = 0; i < 2; i++) {
    c.lineWidth = i ? 1 : 3
    c.strokeStyle = '#b9945e'
    c.strokeRect(23 + i * 9, 23 + i * 9, 1394 - i * 18, 1154 - i * 18)
  }
  c.strokeStyle = '#93bcb91d'
  for (let x = 78; x < 1400; x += 107) {
    c.beginPath()
    c.moveTo(x, 135)
    c.lineTo(x, 1105)
    c.stroke()
  }
  for (let y = 154; y < 1110; y += 95) {
    c.beginPath()
    c.moveTo(64, y)
    c.lineTo(1376, y)
    c.stroke()
  }
  text('The Outer Sea', 720, 98, 54, light)
  c.fillStyle = '#726647'
  c.beginPath()
  c.moveTo(300, 140)
  for (let i = 0; i <= 140; i++)
    c.lineTo(300 + i * 6, 196 + 8 * Math.sin(i * 0.62) + 11 * Math.cos(i * 0.19) + 4 * Math.sin(i * 2.43))
  c.lineTo(1140, 140)
  c.fill()
  text('Salt Strand', 720, 184, 33, light)
  for (const [i, a] of islands.entries()) {
    const x = X(a.x),
      z = Z(a.z)
    for (let j = 3; j >= 0; j--) {
      c.beginPath()
      for (let k = 0; k <= 150; k++) {
        const t = (k * Math.PI) / 75,
          r = 130 + j * 9 + 4 * Math.sin(t * 37 + i) + 3 * Math.cos(t * 12)
        c.lineTo(x + 1.07 * r * Math.cos(t), z + 0.95 * r * Math.sin(t))
      }
      c.strokeStyle = j ? '#c5ddcd30' : gold
      if (!j) {
        c.fillStyle = i ? '#395263' : '#755142'
        c.fill()
      }
      c.stroke()
    }
    text(a.name, x, z + 192, 33, light)
    for (const [idx, q] of sights(a).entries()) {
      const px = X(q.x),
        pz = Z(q.z)
      text(
        g.s.vanquished[q.id] ? '✦' : idx ? '◆' : '♜',
        px,
        pz + 9,
        idx ? 34 : 52,
        g.s.vanquished[q.id] ? blue : gold,
      )
    }
  }
  c.setLineDash([4, 14])
  c.strokeStyle = '#e8cb87a1'
  c.lineWidth = 3
  c.beginPath()
  for (const h of ports) c.lineTo(X(h.x), Z(h.z))
  c.closePath()
  c.stroke()
  if (s.auto != null) {
    const h = ports[s.auto]
    c.beginPath()
    c.moveTo(X(b.x), Z(b.z))
    c.lineTo(X(h.x), Z(h.z))
    c.strokeStyle = blue
    c.lineWidth = 6
    c.stroke()
  }
  c.setLineDash([])
  for (const [i, h] of ports.entries()) {
    const x = X(h.x),
      z = Z(h.z)
    disc(x, z, 24, gold, '#080f17')
    text('⚓', x, z + 10, 27, i === s.auto ? blue : light)
  }
  const p =
    s.mode === 'island' ? (g.room ? sights(islands[s.port - 1]).find((q) => q.id === g.room.id) : g.p) : b
  c.save()
  c.translate(X(p.x), Z(p.z))
  c.rotate(p === b ? -b.yaw : -(p.yaw ?? 0) - Math.PI / 2)
  c.fillStyle = blue
  c.beginPath()
  c.moveTo(24, 0)
  c.lineTo(-14, 12)
  c.lineTo(-8, 0)
  c.lineTo(-14, -12)
  c.fill()
  c.restore()
  text('N', 1264, 171, 38)
  text('✧', 1264, 247, 96)
  text(ships[b.i].name, 226, 165, 32, light)
  text('♜  Castle      ◆  Dungeon      ✦  Cleared      ⚓  Harbor', 720, 1131, 31)
  c.restore()
}
