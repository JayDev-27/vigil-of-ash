import { firTexture, wildflowers } from './woodland.js'
import * as T from 'three'
import { Batch, grid, group, lathe, pi, tau, sin, cos, clamp } from './mesh.js'
import { moorings } from './tide.js'
import { islands, islandHeight } from './voyage.js'
import { glass, rose, cloth } from './ornament.js'

export function archipelago(parent, M) {
  const { wall, steel, glass: glow, branch: wood, rock, roof, paving } = M
  const oak = 0x6b4331,
    brass = 0xd99e50,
    iron = 0x302d36
  const b = new Batch(),
    pane = M.paint(glass(), 2.13),
    wheel = M.paint(rose(), 2.85)
  const plane = new T.PlaneGeometry()
  const lights = []
  let seed = 4307
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function lamp(x, y, z, light, s = 1) {
    b.cyl(steel, iron, x, y + 0.44 * s, z, 0.01 * s, 0.39 * s, 0.5 * s, 6)
    b.cyl(glow, light, x, y, z, 0.22 * s, 0.18 * s, 0.52 * s, 6)
    b.cyl(steel, brass, x, y - 0.33 * s, z, 0.31 * s, 0.1 * s, 0.22 * s, 6)
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3
      b.cyl(steel, iron, x + 0.21 * s * sin(a), y, z + 0.21 * s * cos(a), 0.024, 0.024, 0.59 * s, 5)
    }
  }
  function pier(x, z, length, main, cold) {
    const color = cold ? 0x82efff : 0xffb15b
    const y = (d) => (main ? 1.95 + Math.max(0, d - 3) * 0.068 : 1.45 + d * 0.102)
    b.at(x, 0, z, main ? 0 : pi)
    for (let j = 0; j < length * 2; j++) {
      b.box(wood, j % 3 ? oak : 0x976447, 0, y(j / 2) - 0.114, j / 2, 4.24, 0.214, 0.496)
      for (let d of [-1, 1]) b.ball(steel, brass, 1.74 * d, y(j / 2), j / 2, 0.039)
    }
    for (let d of [-1, 1])
      for (let j = 1; j < length; j += 4) {
        const h = y(j)
        b.cyl(wood, oak, 1.99 * d, h * 0.5, j, 0.139, 0.18, h + 2.36)
        for (let v of [0.12, 0.86, 1.15]) b.cyl(steel, brass, 1.99 * d, h + v, j, 0.177, 0.177, 0.081)
        if (j + 4 < length)
          b.tube(
            wood,
            0xd4ac78,
            [
              [d * 1.99, h + 0.87, j],
              [d * 1.99, h + 0.67, j + 2],
              [d * 1.99, y(j + 4) + 0.87, j + 4],
            ],
            0.052,
            9,
            5,
          )
        if (j % 8 === 1) {
          lamp(d * 1.99, h + 1.48, j, color)
          lights.push([x + (main ? 1 : -1) * d * 1.99, h + 1.48, z + (main ? j : -j), cold ? 1 : 0])
        }
      }
    b.at()
  }
  for (const [i, [x]] of moorings.entries()) pier(x, 142, 28, true, i === 1)
  b.finish(parent, true)
  for (const [i, a] of islands.entries()) {
    const cold = i === 1,
      s = a.side
    const base = cold ? 0x98aec8 : 0x978370,
      cap = cold ? 0x406783 : 0x5f2730,
      edge = cold ? 0xc2d0dd : 0xc59669,
      light = cold ? 0x73dfff : 0xff9e3a
    const banner = M.paint(cloth(cold ? '#114564' : '#911e24'))
    const root = group(parent, a.x, 0, a.z)
    const card = grid(1, 2, (u, v) => [u - 0.5, v, 0])
    const fir = M.paint(firTexture(119 + i, cold)),
      flowers = M.paint(
        wildflowers(26 + i, cold ? ['#ecfaff', '#7961bb', '#7176ff'] : ['#ffd85e', '#ed4635', '#fff1af']),
      )
    for (const mat of [fir, flowers]) Object.assign(mat.defines, { WIND: 1, BRUSH: 1, ROOTED: 1 })
    const H = islandHeight
    // Sand, columnar basalt and the stone causeway all use the controller's elevation.
    b.add(
      M.earth,
      cold ? 0xadbcc3 : 0xe0bd86,
      grid(
        120,
        120,
        (u, v) => {
          const x = 94 * u - 47,
            z = 94 * v - 47
          return [x, H(x, z) - 0.023, z]
        },
        true,
      ),
    )
    for (let j = 0; j < 164; j++) {
      const angle = j * 2.4,
        r = 35 + rand() * 6
      const x = r * sin(angle),
        z = r * cos(angle)
      if (z < 0 && Math.abs(x) < 6) continue
      const w = 0.65 + rand() * 2,
        h = (1.4 + rand() * 6.9) * clamp((z + 42) / 41, 0.2, 1)
      b.add(
        M.cliff,
        base,
        lathe(
          [
            [-2, w * 1.2],
            [h * 0.55, w],
            [h * 0.89, w * 0.88],
            [h, w * 0.19],
          ],
          6,
          ([x, y, z]) => [x + rand() * 0.33, y + rand() * 0.483, z],
        ),
        x,
        H(x, z) - 1.04,
        z,
      )
    }
    pier(0, -35, 16, false, cold)
    for (let j = lights.length - 4; j < lights.length; j++) {
      lights[j][0] += a.x
      lights[j][2] += a.z
    }
    for (let j = 0; j < 36; j++) {
      const z = j - 37,
        y = H(0, z)
      for (let h = -2; h <= 2; h++)
        b.box(paving, (j + h) % 3 ? base : edge, h * 1.15, y - 0.128, z, 1.134, 0.31, 1.01, [
          -0.192 * Number(z > -35 && z < -9),
          0,
          0,
        ])
      if (j % 5 === 0)
        for (let d of [-1, 1]) {
          b.cyl(rock, edge, d * 3.21, y + 0.46, z, 0.32, 0.47, 1.47, 8)
          lamp(d * 3.21, y + 1.56, z, light, 1.18)
          lights.push([a.x + d * 3.21, y + 1.56, a.z + z, cold ? 1 : 0])
        }
    }
    for (let j = 0; j < 23; j++) {
      const z = -11 + (16 * j) / 22,
        x = j * s
      b.box(paving, base, x, H(x, z) - 0.064, z, 3.2, 0.178, 1.23, [0, -s * 0.93, 0])
    }
    // Cypress groves, windblown tufts and glass outcrops around the strand.
    for (let j = 0; j < 1490; j++) {
      const t = rand() * tau,
        r = 15 + rand() * 20,
        x = r * sin(t),
        z = r * cos(t),
        y = H(x, z)
      if (
        Math.abs(x) < 4 ||
        (x * s > 0 && Math.abs(z + 11 - 0.73 * x * s) < 3.34) ||
        (x * s > 16 && z > 1 && z < 19)
      )
        continue
      if (j % 16 === 0 && r > 26) {
        const h = rand() * 5 + 2
        b.cyl(wood, oak, x, y + h / 2, z, 0.128, 0.29, h)
        for (let k = 0; k < 6; k++) {
          const w = h * (0.28 - 0.032 * k)
          if (cold && j % 48 === 0)
            b.add(
              k === 4 ? glow : steel,
              k === 4 ? 0x559bff : 0x7398bd,
              lathe(
                [
                  [0, w * 0.19],
                  [h * 0.63, w * 0.25],
                  [h, 0.01],
                ],
                5,
              ),
              x + cos(k) * 0.6,
              y,
              z + sin(k) * 0.6,
              1,
              1,
              1,
              [0.31 * cos(k), 0, 0.33 * sin(k)],
            )
          else if (k < 3)
            b.add(fir, cold ? 0xd4eaff : 0xffba81, card, x, y, z, h * 0.94, h * 1.84, 1, [
              0,
              (k * pi) / 3 + j,
              0,
            ])
        }
      } else if (j % 3 === 0) {
        for (let n = 0; n < 3; n++)
          b.add(flowers, 0xffffff, card, x, y - 0.071, z, 1.84, 0.76, 1, [0, (n * pi) / 3 + j, 0])
      } else
        for (let q = 0; q < 4; q++) {
          const h = 0.23 + rand() * 0.53
          b.add(
            M.reeds,
            cold ? 0x679fa9 : 0xa4894f,
            grid(1, 1, (u, v) => [(u - 0.5) * (0.078 - 0.076 * v) + v * 0.21, h * v, 0]),
            x + rand() * 0.56,
            y - 0.09,
            z + rand() * 0.56,
            1,
            1,
            1,
            [0, q * 1.63, 0],
          )
        }
    }
    function window(x, y, z, w, h) {
      b.box(rock, iron, x, y, z, w + 0.27, h + 0.32, 0.24)
      b.add(pane, cold ? 0x80e9ff : 0xffad70, plane, x, y, z + 0.14, w, h)
      for (let d of [-1, 0, 1]) b.box(steel, edge, x + d * w * 0.52, y, z + 0.17, 0.078, h + 0.23, 0.092)
      for (let d of [-1, 1]) b.box(rock, edge, x, y + d * h * 0.5, z + 0.127, w + 0.42, 0.142, 0.32)
    }
    function tower(x, z, h, r, n) {
      b.at(x, 0, z)
      b.cyl(wall, base, 0, h * 0.5, 0, r * 0.94, r, h, n)
      for (let y of [6.45, h * 0.49, h - 5.83, h - 1.43, h - 0.48, h]) {
        b.cyl(rock, edge, 0, y, 0, r * 1.057, r * 1.059, 0.39, n)
        b.cyl(steel, brass, 0, y + 0.26, 0, r * 1.063, r * 1.062, 0.088, n)
      }
      const rise = cold ? r * 3.12 : r * 1.74
      b.add(
        roof,
        cap,
        lathe(
          [
            [h, r * 1.18],
            [h + rise * 0.15, r * 0.79],
            [h + rise, 0.029],
          ],
          n,
        ),
      )
      b.cyl(steel, brass, 0, h + rise, 0, 0.008, 0.095, 3.4)
      for (let j = 0; j < n; j++) {
        const v = (tau * (j + 0.5)) / n
        b.at(x, 0, z, v)
        b.box(rock, edge, 0, h + 0.23, r, 0.72, 1.14, 0.385)
        b.box(rock, base, r * sin(pi / n), h * 0.53, r * cos(pi / n), 0.38, h * 0.91, 0.58)
        for (let q of [h * 0.46, h - 5.9, h - 1.19])
          b.box(rock, edge, r * sin(pi / n), q, r * cos(pi / n), 0.65, 0.56, 0.72)
        b.cyl(steel, brass, 0, h + 1.23, r, 0.017, 0.26, 1.32, 6)
        for (let y = h - 3.74; y > 8.84; y -= 6.45) window(0, y, r * 0.974, 0.82, 2.58)
        b.line(
          steel,
          brass,
          [r * 1.148 * sin(pi / n), h, r * 1.148 * cos(pi / n)],
          [0, h + rise, 0],
          0.052,
          0.021,
        )
      }
      b.at()
    }
    function gate(x, z, k) {
      b.at(x, H(x, z - 2), z, pi, k)
      b.box(wood, 0x411d16, 0, 2.54, 0.15, 4.3, 5.35, 0.49)
      for (let j = -6; j <= 6; j++) b.box(wood, oak, j * 0.311, 2.48, 0.42, 0.283, 4.98, 0.084)
      for (let y of [0.41, 1.68, 3.37, 4.71]) b.box(steel, iron, 0, y, 0.51, 4.21, 0.14, 0.126)
      for (let n = 0; n < 4; n++) {
        const r = 2.13 + n * 0.285
        for (let d of [-1, 1]) b.cyl(rock, n % 2 ? base : edge, d * r, 2.16, 0.57, 0.174, 0.21, 4.49, 8)
        b.tube(
          rock,
          n % 2 ? base : edge,
          Array.from({ length: 25 }, (_, j) => [
            r * cos((j * pi) / 24),
            4.31 + r * sin((j * pi) / 24),
            0.57,
          ]),
          0.173,
          26,
          7,
        )
      }
      b.box(steel, brass, 0, 2.65, 0.66, 0.77, 0.77, 0.141, [0, 0, pi / 4])
      b.box(glow, light, 0, 2.65, 0.75, 0.47, 0.47, 0.11, [0, 0, pi / 4])
      for (let d of [-1, 1]) {
        lamp(3.22 * d, 2.92, 1, light, 1.63)
        lights.push([a.x + x + 3.22 * d * k, H(x, z) + 2.9 * k, a.z + z - 1, cold ? 1 : 3])
      }
      b.at()
    }
    b.box(wall, base, 0, 13, 6, 24, 20, 17.64)
    b.box(wall, base, 0, 19, 6, 11.6, cold ? 32 : 27, 13.5)
    for (let d of [-1, 1]) {
      tower(d * 11, 0, cold ? 24 : 29, 3.61, cold ? 8 : 14)
      tower(d * 10, 12, cold ? 34 : 23, 3.72, 12)
      b.at(0, 0, -2.92, pi)
      b.add(banner, 0xffffff, plane, d * 6.64, 14.15, 0.31, 2.17, 11.1)
      b.cyl(rock, edge, d * 4.17, 13, 0.46, 0.45, 0.59, 20, 10)
      for (let y of [8, 21, 22.86]) b.box(rock, edge, 0, y, 0, 19, 0.34, 0.74)
      for (let j = 0; j < 10; j++) b.box(rock, edge, d * (j + 0.5) * 0.98, 23.48, 0, 0.58, 1.21, 0.91)
      b.at()
    }
    if (cold) tower(0, 6.3, 41, 5.63, 16)
    else {
      for (let d of [-1, 1]) tower(3.26 * d, 5, 34, 2.61, 10)
      b.box(roof, cap, 0, 32.4, 6, 9, 3, 13)
    }
    b.at(0, 0, -3.41, pi)
    b.add(wheel, cold ? 0x73eeff : 0xff985e, plane, 0, 17.64, 0.1, 6.4, 6.4)
    for (let r of [3.14, 3.36]) b.ring(steel, brass, 0, 17.64, 0.23, r, 0.112, null, 56)
    for (let j = -3; j <= 3; j++) window(j * 1.27, 27, -2.55, 0.76, 4.5)
    b.at()
    gate(0, -2.99, 1)
    const dx = s * 22
    b.box(wall, base, dx, 8.5, 12.6, 8.05, 9, 8.25)
    for (let j = 0; j < 8; j++)
      b.box(rock, edge, dx, 13.16 + j * 0.29, 12.6, 8.72 - j * 0.89, 0.39, 8.74 - j * 0.89)
    gate(dx, 8.47, 0.84)
    b.finish(root, true)
  }
  return lights
}
