import { deckPose, deckWidth } from './voyage.js'
import { Batch, canvas, group, grid, pi, tau, sin, cos } from './mesh.js'
import { moorings } from './tide.js'

// Paint the emblems directly onto the bolt widths of the cloth. Both sides
// use the same UVs, including the repaired seams and the frayed foot.
function ensign(azure) {
  return canvas(768, 640, (c, w, h) => {
    let seed = 4783
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const base = azure ? '#e9d3a1' : '#9e2832',
      ink = azure ? '#235164' : '#f9c274'
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 48) {
      let g = c.createLinearGradient(x, 0, x + 48, 0)
      g.addColorStop(0, '#1c090865')
      g.addColorStop(0.13, '#5a331420')
      g.addColorStop(0.67, '#fff8b323')
      g.addColorStop(1, '#150b0c30')
      c.fillStyle = g
      c.fillRect(x, 0, 48, h)
      c.fillStyle = '#e9c17970'
      for (let y = 0; y < h; y += 12) c.fillRect(x + 3, y, 2, 6)
    }
    c.strokeStyle = c.fillStyle = ink
    for (let d of [8, 25, 33, 61]) {
      c.lineWidth = d === 8 ? 16 : 4
      c.strokeRect(d, d, w - 2 * d, h - 2 * d)
    }
    for (let i = 0; i < 24; i++)
      for (let y of [44, h - 44]) {
        c.save()
        c.translate(39 + 30 * i, y)
        c.rotate(pi / 4)
        c.fillRect(-6, -6, 12, 12)
        c.restore()
      }
    c.save()
    c.translate(w / 2, h / 2)
    const circle = (r, l) => {
      c.lineWidth = l
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.stroke()
    }
    circle(190, 5)
    circle(178, 2)
    if (azure) {
      c.beginPath()
      c.arc(0, 0, 120, 0.7, tau - 0.7)
      c.arc(46, 0, 90, -1.02, 1.02, true)
      c.fill()
      for (let i = 0; i < 12; i++) {
        c.rotate(pi / 6)
        c.fillRect(-2, 138, 4, 36)
        c.fillRect(-7, 148, 14, 7)
      }
    } else {
      for (let i = 0; i < 24; i++) {
        c.rotate(pi / 12)
        c.beginPath()
        c.moveTo(-9, 99)
        c.quadraticCurveTo(26, 122, 0, i % 3 ? 164 : 248)
        c.lineTo(10, 99)
        c.fill()
      }
      circle(86, 11)
      circle(63, 2)
    }
    c.translate(azure ? 67 : 0, 0)
    c.beginPath()
    for (let i = 0; i < 16; i++) {
      let a = (pi * i) / 8,
        r = i % 2 ? 12 : i % 4 ? 28 : 66
      c.lineTo(r * sin(a), r * cos(a))
    }
    c.fill()
    c.restore()
    for (let i = 0; i < 24500; i++) {
      c.fillStyle = i % 2 ? '#fffbd824' : '#180c0e23'
      c.fillRect(rand() * w, rand() * h, rand() * 2, 2 + rand() * 7)
    }
    for (let x = 0; x < w; x += 2) c.clearRect(x, h - 3 - rand() ** 5 * 10, 2, 24)
  })
}

function vessel(parent, M, [x, z, yaw, k], azure) {
  const hull = group(parent, x, 0, z)
  hull.rotation.order = 'YXZ'
  hull.rotation.y = yaw
  hull.scale.setScalar(k)
  const b = new Batch(),
    { branch: wood, steel, glass, plain } = M,
    cloth = M.sail(ensign(azure))
  const brass = 0xe8ae58,
    oak = 0x865334,
    tar = 0x352334,
    hemp = 0x997350,
    trim = azure ? 0x255765 : 0x823332,
    lit = azure ? 0xffcc7a : 0xffa242
  const width = (u) => deckWidth(28 * u - 14, azure)
  const deck = (u) => 3.33 + (azure ? 1.1 : 1.78) * (2 * u - 1) ** 4
  const point = (u, v, d) => [
    28 * u - 14,
    -2.04 + (deck(u) + 2.04) * v,
    d * width(u) * (0.33 + 0.69 * sin(v * 1.74)),
  ]
  const rod = (a, end, r = 0.04, col = hemp, m = plain) => b.line(m, col, a, end, r, r, 5)
  function rope(a, end, dip = 0.22, r = 0.036) {
    const mid = a.map((v, i) => (v + end[i]) / 2 - (i === 1 ? dip : 0))
    b.tube(plain, hemp, [a, mid, end], r, 8, 4)
  }
  function lantern(x, y, z, k) {
    b.cyl(steel, brass, x, y + 0.31 * k, z, 0.05 * k, 0.28 * k, 0.26 * k, 6)
    b.cyl(glass, lit, x, y, z, 0.172 * k, 0.148 * k, 0.38 * k, 6)
    b.cyl(steel, brass, x, y - 0.27 * k, z, 0.195 * k, 0.047 * k, 0.18 * k, 6)
    for (let d of [-1, 1])
      rod([x + 0.15 * k * d, y - 0.23 * k, z], [x + 0.15 * k * d, y + 0.23 * k, z], 0.026, brass, steel)
  }
  for (const d of [-1, 1]) {
    for (let j = 0; j < 17; j++) {
      const color = j === 14 || j === 11 ? trim : [0x784729, 0x61382c, 0x875035, 0x71402a][j % 4]
      b.add(
        wood,
        color,
        grid(48, 1, (u, v) => point(u, (v + j) / 17, d), d < 0),
      )
    }
    for (let [v, r] of [
      [0.42, 0.069],
      [0.59, 0.071],
      [0.65, 0.087],
      [0.71, 0.051],
      [0.853, 0.107],
      [0.92, 0.044],
      [1, 0.123],
    ]) {
      const path = Array.from({ length: 49 }, (_, i) => point(i / 48, v, d))
      b.tube(v === 0.65 ? wood : steel, v === 0.65 ? tar : brass, path, r, 50, 5)
    }
    for (let i = 0; i < 14; i++) {
      const u = 0.121 + i * 0.055,
        [px, py, pz] = point(u, 0.781, d)
      b.at(px, py, pz, Math.atan2(d * (width(u - 0.01) - width(u + 0.01)), 0.56))
      b.ring(steel, brass, 0, 0, 0, 0.283, 0.067, null, 14)
      b.cyl(glass, lit, 0, 0, 0, 0.254, 0.254, 0.096, 14, [pi / 2, 0, 0])
      for (let a of [-1, 1]) b.box(steel, tar, 0, 0, d * 0.062, 0.055, 0.54, 0.04, [0, 0, a * 0.72])
      b.box(steel, brass, 0, 0.37, 0, 0.45, 0.064, 0.22)
      b.at()
    }
    for (let h of [0.3, 0.81]) {
      let rail = []
      for (let i = 0; i < 39; i++) {
        let u = (i + 1) / 40,
          [a, y, z] = point(u, 1, d)
        if (a > 0.6 && a < 2.81) {
          if (rail.length > 2) b.tube(steel, brass, rail, 0.057, rail.length, 5)
          rail = []
          continue
        }
        rail.push([a, y + h, z])
        if (h === 0.81) {
          rod([a, y, z], [a, y + 0.88, z], 0.061, oak, wood)
          if (i % 3 === 0) b.ball(steel, brass, a, y + 0.89, z, 0.098)
          if ([1, 9, 21, 32, 37].includes(i)) lantern(a, y + 1.28, z, 1.16)
        }
      }
      b.tube(steel, brass, rail, 0.057, 40, 5)
    }
    // Raised quarterdeck and leaded stern gallery.
    for (let i = 0; i < 6; i++) {
      const u = 0.092 + i * 0.031,
        X = u * 28 - 14,
        Z = d * (width(u) - 0.21)
      b.at(X, 4.79, Z, Math.atan2(d * (width(u - 0.01) - width(u + 0.01)), 0.56))
      b.box(wood, trim, 0, 0, 0, 1.21, 2.27, 0.31)
      b.box(glass, lit, 0, 0.12, 0.18 * d, 0.59, 0.82, 0.07)
      for (let q of [-1, 0, 1])
        b.box(steel, brass, 0.32 * q, 0.12, 0.25 * d, q ? 0.075 : 0.032, 0.97, 0.068)
      for (let y of [-0.3, 0.1, 0.54, 1.07])
        b.box(steel, brass, 0, y, 0.26 * d, y > 1 ? 1.18 : 0.76, 0.084, 0.12)
      b.at()
    }
    const gallery = (height) =>
      grid(16, 4, (u, v) => {
        const t = 0.079 + u * 0.191
        return [28 * t - 14, height + 0.19 * cos(pi * 0.5 * u), d * width(t) * v]
      })
    b.add(wood, oak, gallery(5.92))
    for (let i = 0; i < 8; i++) {
      let u = 0.079 + i * 0.026
      rod([28 * u - 14, 5.92, d * width(u)], [28 * u - 14, 6.54, d * width(u)], 0.048, brass, steel)
    }
    b.tube(
      wood,
      oak,
      Array.from({ length: 8 }, (_, i) => {
        let u = 0.079 + i * 0.026
        return [28 * u - 14, 6.54, d * width(u)]
      }),
      0.069,
      12,
      6,
    )
    for (let h of [1.1, 1.84, 2.71, 3.91])
      rod([12.8, deck(0.955), d * 1.21], [13.2 + h, 5.24 + 0.37 * h, 0], 0.04)
  }
  b.add(
    wood,
    0xaf7744,
    grid(48, 12, (u, v) => [u * 28 - 14, deck(u) - 0.044, (v * 2 - 1) * width(u)]),
  )
  for (let i = 1; i < 67; i++) {
    const u = i / 68,
      q = width(u) * 0.978
    rod([u * 28 - 14, deck(u) - 0.04, -q], [u * 28 - 14, deck(u) - 0.04, q], 0.02, tar)
  }
  for (let u of [0.081, 0.268]) b.box(wood, trim, u * 28 - 14, 4.72, 0, 0.17, 2.37, width(u) * 2)
  for (let j = -2; j <= 2; j++) {
    b.box(glass, lit, -11.8, 4.91, j * 0.83, 0.07, 0.84, 0.58)
    b.box(steel, brass, -11.84, 4.91, j * 0.83, 0.06, 0.88, 0.076)
  }
  b.tube(
    steel,
    brass,
    [
      [13.29, 0.27, 0],
      [14, 3.78, 0],
      [14.65, 5.94, 0],
      [15.86, 6.42, 0],
    ],
    0.184,
    18,
    7,
  )
  rod([11, 4.37, 0], [19.6, 7.31, 0], 0.14, oak, wood)
  lantern(15.89, 6.51, 0, 1.63)
  const masts = azure
    ? [
        [-6, 18, 8.8],
        [3.15, 23, 10.4],
      ]
    : [
        [-8.52, 16.55, 7.5],
        [-0.7, 23.51, 9.21],
        [7.61, 19, 7.28],
      ]
  for (const [i, [xx, h, w]] of masts.entries()) {
    const y = deck((xx + 14) / 28)
    b.cyl(wood, oak, xx, (h + y) / 2, 0, 0.094, 0.265, h - y, 12)
    for (let t = y; t < h; t += 1.69) b.cyl(steel, brass, xx, t, 0, 0.236, 0.236, 0.137, 10)
    const nest = h * 0.687
    b.cyl(wood, oak, xx, nest, 0, 0.96, 0.44, 0.82, 14)
    for (let dy of [0.41, 0.89]) b.ring(steel, brass, xx, nest + dy, 0, 0.951, 0.068, [pi / 2, 0, 0], 18)
    for (let j = 0; j < 12; j++)
      rod(
        [xx + 0.94 * sin((j * pi) / 6), nest + 0.41, 0.94 * cos((j * pi) / 6)],
        [xx + 0.94 * sin((j * pi) / 6), nest + 0.89, 0.94 * cos((j * pi) / 6)],
        0.054,
        oak,
      )
    for (let d of [-1, 1]) {
      const z0 = d * width((xx + 14) / 28)
      for (let j = -2; j <= 2; j++) {
        rope([xx + 0.68 * j, y, z0 * 0.91], [xx, nest, 0], 0.09, 0.042)
      }
      for (let j = 0; j < 15; j++) {
        const v = j * 0.054,
          dz = z0 * 0.91 * (1 - v),
          dy = y + (nest - y) * v
        rod([xx - 1.36 * (1 - v), dy, dz], [xx + 1.36 * (1 - v), dy, dz], 0.024)
      }
    }
    const prev = masts[i - 1]
    if (prev) rope([prev[0], prev[1] - 0.64, 0], [xx, h - 0.78, 0], 0.65)
    else rope([-13.72, 5.33, 0], [xx, h - 0.86, 0])
    const lean = azure ? -0.74 : 0.79
    for (let tier = 0; tier < 2; tier++) {
      const a = tier ? w * 0.69 : w,
        bot = tier ? nest + 0.97 : Math.max(7.9, y + 3.7),
        top = tier ? h - 1.49 : nest - 0.58
      const edge = (u, v) => {
        const f = (u - 0.5) * a * (0.8 + 0.17 * v + 0.092 * sin(pi * v)),
          billow = sin(pi * u) * sin(pi * v)
        return [
          xx + 0.32 + f + billow * 0.59,
          bot + (top - bot) * v + 0.619 * sin(u * pi) * (1 - v),
          lean * f - 0.37 - 1.47 * billow - 0.09 * sin(14 * pi * u) * sin(pi * v),
        ]
      }
      b.add(cloth, 0xffffff, grid(32, 14, edge))
      rod(edge(-0.08, 1), edge(1.08, 1), 0.111, oak, wood)
      for (let u of [0, 1]) {
        rope(edge(u, 1), [xx, h - 0.53, 0], 0.09)
        rope(edge(u, 0), [xx + (u - 0.5) * 4, y + 0.32, (u - 0.5) * 5.1], 0.19)
        b.tube(
          plain,
          hemp,
          Array.from({ length: 8 }, (_, j) => edge(u, j / 7)),
          0.049,
          8,
          5,
        )
      }
    }
    b.ball(steel, brass, xx, h, 0, 0.19)
    b.add(
      cloth,
      0xffffff,
      grid(16, 4, (u, v) => [
        xx - 4 * u,
        h - 1.21 + 1.18 * v + u * 0.26 * sin(7 * u) + u * u * (0.5 - v) * 0.82,
        0.36 * u * sin(8 * u),
      ]),
    )
  }
  const [mx, mh] = masts.at(-1)
  rope([mx, mh - 0.84, 0], [19.61, 7.26, 0], 0.11, 0.052)
  b.add(
    cloth,
    0xffffff,
    grid(22, 13, (u, v) => [
      mx + 0.81 + (18.69 - mx - 0.81) * u,
      6.86 + (mh - 9.61) * (1 - u) * v,
      -1.46 * sin(pi * v) * sin(pi * u) - 0.34,
    ]),
  )

  // Aft companionway, stair to the poop deck and a brass binnacle.
  for (let i = 0; i < 16; i++) {
    const x = -2.67 - ((i + 0.5) * 3.83) / 16,
      y = 3.38 + (2.69 * (i + 1)) / 16
    b.box(wood, oak, x, y - 0.09, 1.54, 0.251, 0.18, 1.86)
    b.box(steel, brass, x + 0.121, y - 0.045, 1.54, 0.025, 0.046, 1.87)
    if (i % 2 === 0) rod([x, y, 2.43], [x, y + 0.77, 2.43], 0.047, oak, wood)
  }
  rod([-2.67, 4.29, 2.43], [-6.55, 6.93, 2.43], 0.078, brass, steel)
  b.at(-6.29, 3.44, -0.84, pi / 2)
  for (let i = -4; i <= 4; i++) b.box(wood, i % 2 ? oak : tar, i * 0.196, 1.19, 0, 0.188, 2.39, 0.18)
  for (let d of [-1, 1]) {
    b.box(steel, brass, d * 0.91, 1.22, 0.11, 0.102, 2.43, 0.154)
    lantern(1.19 * d, 1.72, 0.28, 1.16)
  }
  for (let y of [0.24, 1.04, 2.28]) b.box(steel, brass, 0, y, 0.14, 1.84, 0.093, 0.077)
  b.ring(steel, brass, 0, 1.76, 0.112, 0.335, 0.053)
  b.cyl(glass, lit, 0, 1.76, 0.112, 0.293, 0.293, 0.024, 20, [pi / 2, 0, 0])
  b.ball(steel, brass, 0.54, 1.09, 0.24, 0.112)
  b.at()
  b.box(wood, oak, -3.36, 3.94, 0, 0.43, 1.19, 0.29)
  b.cyl(steel, brass, -3.5, 4.59, 0, 0.144, 0.144, 0.61, 12, [0, 0, pi / 2])
  for (let i = -4; i <= 4; i++) b.box(wood, tar, 8.47, 3.618, 0.174 * i, 1.56, 0.111, 0.153)
  for (let i of [-1, 1]) {
    b.box(steel, brass, 8.47, 3.68, i * 0.791, 1.69, 0.064, 0.06)
    for (let j = 0; j < 7; j++)
      b.ring(wood, hemp, 4.72, 3.47 + 0.054 * j, i * 2.06, 0.49, 0.044, [pi / 2, 0, 0], 22)
  }
  b.finish(hull, false)
  const wheel = group(hull, -3.64, 4.59, 0)
  for (let r of [0.52, 0.58]) b.ring(steel, brass, 0, 0, 0, r, 0.033, [0, pi / 2, 0], 32)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    rod([0, 0, 0], [0, 0.74 * cos(a), 0.74 * sin(a)], 0.041, oak, wood)
    b.ball(steel, brass, 0, 0.74 * cos(a), 0.74 * sin(a), 0.063)
  }
  b.finish(wheel, false)
  return (time, boat) => {
    const { heave, pitch, roll } = deckPose(boat, time)
    hull.position.set(boat.x, heave, boat.z)
    hull.rotation.set(roll, boat.yaw, pitch, 'YXZ')
    wheel.rotation.x = boat.rudder * 1.93
  }
}
export function fleet(parent, M) {
  const views = moorings.map((berth, i) => vessel(parent, M, berth, i === 1))
  return (t, boats) => views.forEach((update, i) => update(t, boats[i]))
}
