import * as T from 'three'
import { Batch, group, pi, tau, rnd, pick, cos, sin, mix } from './mesh.js'
import { hillside as ground } from './land.js'

// Each landmark is placed at full scale on the same ground the controller samples.
export function marches(parent, M, obs, pane) {
  const { wall, rock: r, steel: s, branch: wood, glass: lit, plain } = M
  const ash = 0x87877d,
    limestone = 0xcac5b6,
    pale = 0xf0e4c9,
    black = 0x262734,
    iron = 0x605553,
    gold = 0xbf8c42,
    brass = 0x835230,
    timber = 0x69472b
  const b = new Batch()
  const spinners = []
  function buttress(x, z, bottom, h, k) {
    const y = bottom + h
    b.cyl(wall, limestone, x, bottom + h / 2, z, 0.67 * k, 0.84 * k, h, 10)
    for (let [dy, a, height] of [
      [0.32, 1.11, 0.63],
      [0.75, 1.02, 0.24],
      [1.01, 0.92, 0.24],
      [h * 0.63, 0.79, 0.15],
      [h - 0.71, 0.78, 0.22],
      [h - 0.38, 0.93, 0.47],
      [h - 0.06, 1.05, 0.23],
    ]) {
      b.cyl(r, pale, x, bottom + dy, z, a * k, a * k, height, 10)
    }
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3
      b.cyl(
        r,
        ash,
        x + sin(a) * 0.71 * k,
        bottom + h / 2,
        z + cos(a) * 0.71 * k,
        0.088 * k,
        0.17 * k,
        h - 0.6,
        6,
      )
    }
    return y
  }
  function lantern(x, y, z, k, hue = 0xffc870) {
    b.cyl(s, brass, x, y + 0.11 * k, z, 0.32 * k, 0.42 * k, k * 0.22, 8)
    b.cyl(lit, hue, x, y + 0.62 * k, z, 0.27 * k, 0.24 * k, k * 0.82, 8)
    for (let j = 0; j < 6; j++)
      b.cyl(
        s,
        iron,
        x + 0.27 * k * sin((j * pi) / 3),
        y + 0.62 * k,
        z + 0.27 * k * cos((j * pi) / 3),
        0.026 * k,
        0.026 * k,
        k * 0.87,
        5,
      )
    b.cyl(s, gold, x, y + 1.26 * k, z, 0.012 * k, 0.42 * k, 0.53 * k, 8)
  }
  // The viaduct has a broken upper gallery and a path through its flooded undercroft.
  for (let j = -3; j <= 3; j++) {
    const x = -57 + 5.98 * j,
      z = 30
    let y = 5.42
    buttress(x, z, -2.6, y + 2.6, 1.15)
    obs.push([x, z, 1.06])
    b.box(wall, ash, x, 9.56, z, 1.6, 8.28, 1.96)
    if (j < 3) {
      const m = x + 2.99
      for (let i = 0; i < 17; i++) {
        const a = (pi * (i + 0.5)) / 17
        b.box(r, i % 2 ? pale : limestone, m + 2.81 * cos(a), y + 2.81 * sin(a), z, 0.675, 0.51, 2.01, [
          0,
          0,
          a,
        ])
        for (let d of [-1, 1]) {
          b.box(wall, ash, m + 3.22 * cos(a), y + 3.22 * sin(a), z + d * 0.83, 0.164, 0.593, 0.46, [
            0,
            0,
            a,
          ])
        }
      }
      b.box(wall, limestone, m, 9.36, z, 6.09, 2.09, 1.81)
      b.box(r, pale, m, 8.37, z, 6.19, 0.32, 2.21)
      for (let k = 0; k < 5; k++) b.box(r, ash, x + 0.48 + k * 1.25, 9.43, z + 0.93, 0.61, 1.29, 0.29)
      if (j !== 1) {
        const points = Array.from({ length: 23 }, (_, i) => [
          m + 2.63 * cos((pi * i) / 22),
          12.92 + 2.63 * sin((pi * i) / 22),
          z,
        ])
        b.tube(r, limestone, points, 0.42, 22, 7)
        b.box(wall, ash, m, 16.1, z, 5.98, 0.76, 1.46)
        b.box(r, pale, m, 16.53, z, 6.07, 0.23, 1.71)
        for (let k = 0; k < 4; k++) b.box(wall, ash, x + 0.61 + k * 1.59, 16.91, z, 0.72, 0.6, 1.36)
      }
      for (let k = 0; k < 13; k++) {
        const u = m + rnd(-2.47, 2.47),
          h = rnd(0.54, 4)
        b.tube(
          wood,
          0x476039,
          [
            [u, 9.11, z + 0.94],
            [u - 0.2, 8, z + 1.2],
            [u + 0.25, 7.68 - h * 0.37, z + 1.26],
            [u + 0.1, 7.85 - h, z + 1.08],
          ],
          0.046,
          6,
          3,
        )
        for (let v = 0; v < 11; v++)
          b.ball(
            plain,
            pick([0x4d7736, 0x819450, 0x354a33]),
            u + rnd(-0.14, 0.24),
            8.63 - v * 0.092 * h,
            z + 1.21,
            0.119,
            0.221,
            0.082,
            [0, 0, rnd(-1, 1)],
            5,
          )
      }
    }
    b.box(r, pale, x, 10.67, z, 2.18, 0.45, 2.78)
    b.box(wall, limestone, x, 14.37, z, 1.29, 3.44, 1.55)
    lantern(x, 10.91, z + 1.15, 1.29, 0x95fff7)
    lantern(x, 5.53, z + 1.11, 1.06, 0x6bd9f3)
  }
  // Half-submerged flagstones and lilies are passable even between the arches.
  for (let j = 0; j < 21; j++) {
    const x = -54 + 0.31 * sin(j * 0.79),
      z = 44 - j * 1.23
    const y = ground(x, z)
    b.cyl(r, ash, x, y - 0.26, z, 0.87, 1.04, 0.55, 8, [0, rnd(-0.81, 0.81), 0])
  }
  for (let i = 0; i < 500; i++) {
    const a = rnd(0, tau),
      q = rnd(0.48, 1),
      x = -57 + q * 9.3 * sin(a),
      z = 32 + q * 11.87 * cos(a)
    if (ground(x, z) > -0.04) continue
    b.cyl(plain, pick([0x355b46, 0x75833c, 0x34735e]), x, 0.019, z, 0.153, 0.154, 0.022, 9)
    if (i % 7 === 0)
      for (let j = 0; j < 6; j++) {
        let a = (j * pi) / 3
        b.ball(
          lit,
          0x8fa5e4,
          x + 0.05 * sin(a),
          0.091,
          z + 0.05 * cos(a),
          0.025,
          0.079,
          0.032,
          [0.61, a, 0],
          5,
        )
      }
  }
  b.finish(parent, true, 32)
  // The ridge has two stone mills. The hubs and framed canvas sails rotate as one.
  function mill(x, z, k, yaw, rate) {
    const y = ground(x, z) - 0.3
    obs.push([x, z, 3.14 * k])
    b.at(x, y, z, yaw, k)
    b.cyl(wall, limestone, 0, 6.39, 0, 2.48, 3.44, 14.99, 24)
    for (let h of [0.72, 1.11, 6.19, 6.56, 12.42, 13.48, 14.05]) {
      const rad = 3.55 - h * 0.066
      b.cyl(r, ash, 0, h, 0, rad, rad + 0.06, 0.32, 24)
    }
    b.cyl(r, black, 0, 15.96, 0, 0.042, 3.2, 4.68, 18)
    b.cyl(s, gold, 0, 18.46, 0, 0.017, 0.109, 1.18, 6)
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      b.at(x, y, z, yaw + a, k)
      b.line(s, iron, [0, 13.72, 3.21], [0, 18.31, 0], 0.095, 0.042)
      b.box(wood, timber, 0, 6.02, 3.26, 1.95, 0.27, 0.96)
      b.box(wood, timber, 0, 7.26, 3.65, 1.98, 0.084, 0.084)
      for (let dx of [-0.68, 0, 0.68]) b.cyl(wood, timber, dx, 6.68, 3.65, 0.055, 0.077, 1.24)
      for (let h of [4.14, 8.86, 11.54]) {
        const f = 3.45 - h * 0.067
        b.box(r, black, 0, h, f, 0.9, 1.64, 0.14)
        if (i % 3 !== 0 || h < 5) b.box(pane, 0xffdb99, 0, h, f + 0.074, 0.62, 1.36, 0.04)
        b.box(s, iron, 0, h, f + 0.12, 0.057, 1.36, 0.05)
        b.box(r, pale, 0, h - 0.81, f + 0.11, 1.08, 0.152, 0.34)
      }
    }
    b.at(x, y, z, yaw, k)
    b.box(wood, timber, 0, 1.62, 3.42, 1.61, 2.76, 0.19)
    b.box(plain, 0x181212, 0, 1.6, 3.54, 1.42, 2.52, 0.08)
    b.box(r, ash, 0, 3.1, 3.41, 1.97, 0.23, 0.81)
    b.cyl(wood, timber, 0, 11.8, 2.92, 0.24, 0.34, 3.74, 10, [pi / 2, 0, 0])
    b.at()
    const stand = group(parent, x, y, z)
    stand.rotation.y = yaw
    stand.scale.setScalar(k)
    const sails = group(stand, 0, 11.8, 4.51)
    const fan = new Batch()
    fan.cyl(s, gold, 0, 0, 0, 0.64, 0.69, 0.85, 14, [pi / 2, 0, 0])
    for (let j = 0; j < 4; j++) {
      const angle = (j * pi) / 2
      const member = (m, c, x, y, z, w, h, d) =>
        fan.box(m, c, x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), z, w, h, d, [
          0,
          0,
          angle,
        ])
      member(wood, timber, 0, 4.54, 0, 0.257, 9.51, 0.272)
      member(wood, timber, 1.51, 5.82, 0, 0.125, 6.78, 0.16)
      for (let n = 0; n < 15; n++) member(wood, timber, 0.64, 2.55 + n * 0.468, 0.052, 2.22, 0.112, 0.12)
      for (let n = 0; n < 13; n++) {
        member(
          plain,
          n % 3 ? 0xcdbf96 : 0x9f7e55,
          0.81,
          2.8 + n * 0.47,
          -0.042,
          1.41 - 0.04 * sin(n),
          0.45,
          0.061,
        )
      }
    }
    fan.finish(sails, false)
    spinners.push([sails, rate, 'z'])
  }
  mill(63, -5, 1, -0.382, 0.192)
  mill(64, 61, 0.79, -0.99, 0.253)
  b.finish(parent, true, 30)
  // Open-air observatory in the ice. A broken ring of columns leaves wide exits.
  for (let i = 0; i < 20; i++) {
    if (i % 5 === 0) continue
    const a = (i * tau) / 20,
      x = sin(a) * 10.1,
      z = -102 + cos(a) * 10.1,
      h = 6.38 + sin(3 * a) * 1.12
    buttress(x, z, 5.87, h, 0.66)
    obs.push([x, z, 0.62])
    b.cyl(r, pale, x, 5.87 + h + 1, z, 0.067, 0.59, 2.21, 7)
    if (i % 5 !== 4) {
      const end = a + tau / 20
      b.line(
        r,
        limestone,
        [x, 5.92 + h, z],
        [10.1 * sin(end), 5.92 + 6.38 + sin(3 * end) * 1.12, -102 + 10.1 * cos(end)],
        0.324,
      )
    }
  }
  for (let j of [4.5, 6.87, 7, 9.35]) {
    b.ring(s, brass, 0, 6.132, -102, j, 0.065, [pi / 2, 0, 0], 96)
  }
  for (let j = 0; j < 36; j++) {
    let a = (j * tau) / 36
    b.line(
      s,
      gold,
      [sin(a) * 4.56, 6.15, -102 + cos(a) * 4.56],
      [sin(a) * 6.89, 6.15, -102 + cos(a) * 6.89],
      0.073,
      0.024,
      5,
    )
  }
  b.finish(parent)
  const orrery = group(parent, 0, 15.77, -109)
  for (let j = 0; j < 3; j++) {
    let wheel = group(orrery),
      radius = 5 - j * 0.81
    wheel.rotation.x = j * 0.73
    b.ring(s, gold, 0, 0, 0, radius, 0.141, null, 72)
    b.ring(lit, 0x5d86a9, 0, 0, 0.093, radius - 0.22, 0.029, null, 72)
    for (let i = 0; i < 24; i++) {
      let a = (i * pi) / 12
      b.cyl(s, brass, sin(a) * radius, cos(a) * radius, 0, 0.054, 0.1, i % 4 ? 0.47 : 1.32, 6, [0, 0, -a])
    }
    b.finish(wheel, false)
    spinners.push([wheel, 0.094 + j * 0.062, j % 2 ? 'x' : 'y'])
  }
  b.ball(lit, 0x8cdefb, 0, 15.77, -109, 1.1, 1.1, 1.1, null, 32)
  b.finish(parent)
  // Dawnbough's roof has fallen away. The veteran tree rises through its apse.
  for (let d of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      let x = d * 6.83,
        z = 94 + j * 4.9
      const h = j === 3 ? 7.8 : 8.3
      buttress(x, z, ground(x, z) - 1.12, h + 1.12, 0.876)
      obs.push([x, z, 0.79])
      lantern(x - d * 0.83, ground(x, z) + 2.09, z, 0.79)
      if (j === 3) continue
      b.at(x, 0, z, pi / 2)
      for (let side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const curve = Array.from({ length: 15 }, (_, i) => [
            -2.45 + side * (4.9 * cos((i * pi) / 42) - 2.45),
            15.26 + 4.9 * sin((i * pi) / 42),
            0.32 * k - 0.32,
          ])
          b.tube(r, k === 1 ? ash : pale, curve, 0.249, 14, 7)
        }
      }
      b.at()
    }
    b.cyl(wall, limestone, d * 8.36, 12.75, 110, 1.41, 1.9, 14, 12)
    b.cyl(r, black, d * 8.36, 23.92, 110, 0.003, 2.04, 8.5, 12)
    obs.push([d * 8.36, 110, 1.92])
  }
  b.finish(parent)
  const ax = 0,
    az = 106,
    base = ground(ax, az)
  obs.push([ax, az, 1.91])
  const crown = b.data(M.foliage),
    col = new T.Color()
  function spray(x, y, z) {
    for (let j = 0; j < 54; j++) {
      let a = rnd(0, tau),
        u = x + rnd(-1.74, 1.74),
        v = y + rnd(-0.83, 1.13),
        w = z + rnd(-1.86, 1.86)
      const i = crown.p.length / 3,
        h = rnd(0.17, 0.58),
        k = rnd(0.067, 0.264),
        l = cos(a) * k,
        t = sin(a) * k
      crown.p.push(
        u,
        v,
        w,
        u + l,
        v + h * 0.58,
        w + t,
        u - l,
        v + h * 0.58,
        w - t,
        u + 2 * t,
        v + h,
        w - l * 2,
      )
      crown.uv.push(0, 0, 1, 0.45, 0, 0.45, 0.5, 1)
      crown.i.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
      col.set(pick([0xef7718, 0xffbd2f, 0xd86314, 0xffed93, 0xb5310c])).multiplyScalar(rnd(1.35, 4.17))
      for (let p = 0; p < 4; p++) {
        crown.n.push(cos(a), 0.7, sin(a))
        crown.c.push(col.r, col.g, col.b)
      }
    }
  }
  function limb(x, y, z, angle, length, w, depth) {
    let p = [x, y, z],
      end = [
        x + length * sin(angle),
        y + length * (depth === 4 ? 0.96 : rnd(0.13, 0.75)),
        z + length * cos(angle),
      ]
    let mid = [
      mix(x, end[0], 0.58) + rnd(-0.8, 0.8),
      mix(y, end[1], 0.53),
      mix(z, end[2], 0.58) + rnd(-0.7, 0.7),
    ]
    b.line(wood, 0x675443, p, mid, w, w * 0.76, 8)
    b.ball(wood, 0x604633, ...mid, w * 0.82)
    b.line(wood, 0x624232, mid, end, w * 0.79, w * 0.61, 7)
    if (depth <= 1) spray(...end)
    if (depth)
      for (let i = 0; i < (depth >= 3 ? 3 : 2); i++)
        limb(...end, angle + rnd(-1.65, 1.65), length * rnd(0.54, 0.81), w * 0.609, depth - 1)
  }
  for (let i = 0; i < 10; i++) {
    let a = (i * tau) / 10
    let pts = [
      [4.67 * sin(a), base - 0.29, az + 4.67 * cos(a)],
      [1.32 * sin(a), base + 1.66, az + 1.32 * cos(a)],
      [0.45 * sin(a), base + 5.23, az + 0.6 * cos(a)],
      [1.34 * sin(a + 0.35), base + 9.08, az + 1.4 * cos(a + 0.35)],
    ]
    b.tube(wood, pick([0x6b4936, 0x50332b, 0x94785a]), pts, 0.633, 14, 8)
    limb(...pts[3], a, rnd(3.37, 6.32), 0.69, 4)
    for (let j = 0; j < 3; j++)
      b.tube(
        s,
        brass,
        pts.map(([x, y, z]) => [x + 0.64 * sin(a + j * 0.153), y, z + 0.64 * cos(a + j * 0.153)]),
        0.036,
        17,
        4,
      )
  }
  b.finish(parent, true, 32)
  return (t) => {
    for (let [g, rate, axis] of spinners) g.rotation[axis] = t * rate + 0.42
  }
}
