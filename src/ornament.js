import { canvas, tau, sin, cos, pi, rnd, pick } from './mesh.js'
function circle(c, x, y, r, fill, stroke, w = 2) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = w
    c.stroke()
  }
}
function repeat(c, n, fn) {
  c.save()
  for (let i = 0; i < n; i++) {
    fn(i)
    c.rotate(tau / n)
  }
  c.restore()
}
function path(c, d, fill, line, w = 2) {
  let p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (line) {
    c.strokeStyle = line
    c.lineWidth = w
    c.stroke(p)
  }
}
const gold = '#ddba73',
  dk = '#624423'
function seal(c) {
  circle(c, 0, 0, 185, null, gold, 3)
  circle(c, 0, 0, 177, null, gold, 2)
  circle(c, 0, 0, 151, null, gold, 1)
  repeat(c, 32, (i) => {
    path(c, 'M0 -174 Q-12 -152 0 -133 Q12 -152 0 -174 M-3 -157 L0 -166 L3 -157 L0 -149 Z', null, gold, 2)
    if (i % 4 === 0) path(c, 'M0 -222 L6 -187 L0 -177 L-6 -187Z', gold)
  })
  circle(c, 0, 0, 75, null, gold, 2)
  repeat(c, 8, () => {
    path(c, 'M0 -137 Q6 -46 54 -54 Q10 -37 0 0 Q-10 -37 -54 -54 Q-6 -46 0 -137', null, gold, 4)
  })
  path(c, 'M0 -159 L14 -22 L87 0 L14 15 L0 164 L-14 15 L-87 0 L-14 -22Z', gold, dk, 2)
  path(c, 'M0 -94 L5 -14 L40 0 L5 6 L0 110 L-5 6 L-40 0 L-5 -14Z', dk)
  circle(c, 0, 0, 13, gold)
}
export function cloth(tint) {
  return canvas(512, 768, (c, w, h) => {
    c.fillStyle = tint
    c.fillRect(0, 0, w, h)
    c.translate(256, 0)
    for (let side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      for (let x of [214, 220, 237]) {
        c.fillStyle = gold
        c.fillRect(x, 0, x === 220 ? 6 : 2, 768)
      }
      for (let y = 0; y < 768; y += 55) {
        c.save()
        c.translate(196, y)
        path(
          c,
          'M0 0 Q-4 16 -17 24 Q-4 35 0 55 Q1 35 12 24 Q0 16 0 0 M0 14 L4 24 L0 31 L-5 24Z',
          null,
          gold,
          2,
        )
        c.restore()
      }
      c.restore()
    }
    c.save()
    c.translate(0, 406)
    seal(c)
    for (let s of [-1, 1]) {
      c.save()
      c.scale(1, s)
      path(
        c,
        'M0 219 Q25 290 73 255 C154 200 163 214 198 146 Q193 203 160 225 Q218 206 202 155 C215 230 71 309 0 322 Q-71 309 -202 155',
        null,
        gold,
        3,
      )
      for (let i = 0; i < 9; i++) {
        c.save()
        c.translate(30 + i * 19, 290 - i * i * 1.45)
        c.rotate(i * -0.09)
        path(c, 'M0 0 Q16 -58 40 -55 Q19 -28 0 0 M2 2 Q44 -5 43 14 Q18 14 2 2Z', gold)
        c.restore()
      }
      c.restore()
    }
    c.restore()
    for (let j = 0; j < 35000; j++) {
      c.fillStyle = rnd() < 0.6 ? 'rgba(0,0,0,.24)' : 'rgba(225,190,138,.14)'
      c.fillRect(rnd(-256, 256), rnd(0, 768), rnd(1, 4), rnd(1, 6))
    }
    for (let j = 0; j < 768; j += 3) {
      c.fillStyle = 'rgba(0,0,0,.19)'
      c.fillRect(-256, j, 512, 1)
    }
    for (let i = 0; i < 460; i++) c.clearRect(rnd(-256, 256), rnd(676, 780), rnd(0.5, 4), rnd(1, 36))
  })
}
export function rose() {
  return canvas(1024, 1024, (c) => {
    c.translate(512, 512)
    const lead = '#170e16'
    circle(c, 0, 0, 512, lead)
    repeat(c, 16, (i) => {
      path(c, 'M0 -81 Q-123 -320 0 -427 Q123 -315 0 -81', i % 2 ? '#f38039' : '#ffac54', lead, 10)
      for (let k = 0; k < 6; k++) {
        let y = 134 + k * 49,
          r = 12 + sin(k * 0.58) * 20
        circle(c, 0, -y, r, k % 2 ? '#c9321a' : '#ffe087', lead, 4)
        circle(c, 0, -y, r * 0.56, k % 2 ? '#ffe99b' : '#ff771b', lead, 3)
      }
      for (let s of [-1, 1]) {
        c.save()
        c.scale(s, 1)
        path(c, 'M31 -186 Q104 -339 11 -410 Q92 -288 31 -186', '#ffeb93', lead, 4)
        c.restore()
      }
      circle(c, 0, -457, 30, '#fb8033', lead, 5)
      circle(c, 0, -457, 15, '#ffe998', lead, 4)
      c.rotate(pi / 16)
      circle(c, 0, -414, 44, '#ffb963', lead, 8)
      circle(c, 0, -414, 33, '#fa4a1f', lead, 4)
      circle(c, 0, -414, 16, '#ffe5a2', lead, 3)
      c.rotate(-pi / 16)
    })
    circle(c, 0, 0, 114, lead, gold, 4)
    circle(c, 0, 0, 98, '#fd9e35', lead, 4)
    repeat(c, 12, () => circle(c, 0, -71, 17, '#ffe887', lead, 6))
    circle(c, 0, 0, 46, lead)
    circle(c, 0, 0, 25, '#ffecb7')
    circle(c, 0, 0, 494, null, '#ffb22b', 5)
    for (let i = 0; i < 25000; i++) {
      let a = rnd(0, tau),
        r = Math.sqrt(rnd()) * 504
      c.fillStyle = pick(['#63041950', '#161c3b51', '#ffbd4528'])
      c.fillRect(r * cos(a), r * sin(a), rnd(2, 10), rnd(2, 12))
    }
  })
}
export function glass() {
  return canvas(128, 512, (c, w, h) => {
    c.fillStyle = '#231112'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 28; j++)
      for (let i = 0; i < 6; i++) {
        c.save()
        c.translate(i * 24 + (j % 2) * 12, j * 20)
        path(
          c,
          'M0 -19 L11 0 L0 19 L-11 0 Z',
          pick(['#fab653', '#ffffba', '#ec5318', '#ff9826', '#ffdf99']),
        )
        c.restore()
      }
    for (let x = 0; x < 128; x += 32) {
      c.fillStyle = '#2e1715'
      c.fillRect(x - 3, 0, 6, 512)
    }
    for (let y = 0; y < 512; y += 95) {
      c.fillStyle = '#2e1715'
      c.fillRect(0, y, 128, 7)
    }
  })
}
