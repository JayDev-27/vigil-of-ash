import { archipelago } from './archipelago.js'
import * as T from 'three'
import { settleTowers, entrances } from './thresholds.js'
import { Batch, group, lathe, grid, clamp, rnd, pick, cos, sin, tau, pi, abs, sqrt } from './mesh.js'
import { cloth, rose, glass } from './ornament.js'
import { seraph, garden } from './wild.js'

export const fires = [
  [-4.1, -2.95],
  [4.1, -2.95],
  [-4.3, -28.1],
  [4.3, -28.1],
  [-12, -16],
  [12, -16],
  [-6, -43],
  [6, -43],
  [-6, -59],
  [6, -59],
  [-12, 4],
  [12, 4],
]
export const seals = [
  [-11, -20],
  [11, -20],
]
import { floor } from './land.js'
import { flames } from './paths.js'
import { grounds } from './grounds.js'
export { floor }
export const openFires = [
  [-3.8, 64.8],
  [4.34, 63.2],
  [-3.76, 47.81],
  [3.76, 47.81],
  [-3.76, 27.19],
  [3.76, 27.19],
  [-3.66, 16.12],
  [3.66, 16.12],
  [-15.92, 15.11],
  [-34, 5],
  [33, -38],
  [-8.8, -83.6],
  [-3.2, -83.6],
  [36, -29],
  [-35, -60],
  [35, 18],
  [-34, 69],
  ...flames.slice(3).map(({ x, z }) => [x, z]),
  [-61, 18],
  [61, -26],
  [-50, -57],
  [55, 84],
  [-50, 88],
  [8.48, 93.6],
  [-8, 105],
  [-7, -95],
  [7, -95],
  [-59, -91],
  [60, -86],
]
export const obs = []
export function world({ M, scene, U, cam }) {
  const { wall: W, rock: R, plain: P, paving: F, steel: S } = M
  const stone = 0xb6baba,
    bright = 0xefebe0,
    midtone = 0x8b939d,
    black = 0x363844,
    bronze = 0x9b693b,
    gold = 0xc89d54
  const flag = M.paint(cloth('#174453')),
    sun = M.paint(rose(), 3.6),
    pane = M.paint(glass(), 2.85)
  let b = new Batch(),
    waving = []
  const stage = group(scene),
    inner = group(scene),
    sanctuary = group(scene),
    pillars = []
  const flush = (shadow = true, parent = stage) => {
    b.finish(parent, shadow)
    b = new Batch()
  }
  function spire(x, y, z, r, h, ornate = false) {
    b.cyl(W, midtone, x, y + h * 0.17, z, r * 0.83, r, h * 0.34, 8)
    for (let t of [0, 0.28, 0.34]) b.cyl(R, stone, x, y + t * h, z, r * 1.13, r * 1.09, r * 0.31, 8)
    b.cyl(R, midtone, x, y + h * 0.66, z, 0.007, r * 1.01, h * 0.66, 8)
    b.ball(R, bright, x, y + h, z, r * 0.18)
    if (ornate) {
      for (let j = 0; j < 4; j++) {
        let a = (j * pi) / 2 + 0.38
        b.line(R, stone, [x + cos(a) * r, y + h * 0.32, z + sin(a) * r], [x, y + h, z], r * 0.095, 0.01)
        for (let k = 1; k <= 5; k++) {
          let u = k / 6
          b.cyl(
            R,
            bright,
            x + r * cos(a) * (1 - u),
            y + h * (0.31 + 0.64 * u),
            z + r * sin(a) * (1 - u),
            0.01,
            r * 0.16,
            h * 0.067,
            5,
          )
        }
      }
    }
  }
  function column(x, y, z, r, h) {
    b.cyl(R, stone, x, y + h / 2, z, r * 0.83, r, h, 10)
    const bands = [
      [0, 1.55, 0.36],
      [0.42, 1.33, 0.4],
      [0.78, 1.16, 0.16],
      [1, 1.1, 0.08],
      [h / r - 0.84, 1.08, 0.16],
      [h / r - 0.45, 1.36, 0.47],
      [h / r - 0.1, 1.56, 0.17],
    ]
    for (let [v, k, l] of bands) b.cyl(R, bright, x, y + v * r, z, k * r, k * r * 0.98, l * r, 10)
    for (let i = 0; i < 6; i++)
      b.cyl(
        R,
        midtone,
        x + cos((i * pi) / 3) * r,
        y + h / 2,
        z + sin((i * pi) / 3) * r,
        r * 0.148,
        r * 0.18,
        h - r * 0.8,
        5,
      )
  }
  function arch(x, y, z, r, h, t, color = stone) {
    for (let d of [-1, 1]) {
      if (h > 0) b.cyl(R, color, x + d * r, y + h / 2, z, t, t, h, 7)
      const pts = []
      for (let i = 0; i <= 6; i++) {
        let a = (i * pi) / 18
        pts.push([x + d * r * (2 * cos(a) - 1), y + h + r * 2 * sin(a), z])
      }
      b.tube(R, color, pts, t, 9, 6)
    }
  }
  function lancet(x, y, z, r, h, lit = true, detail = false) {
    const g = grid(8, 2, (u, v) => [(u * 2 - 1) * r, v * (h + sqrt(4 - (1 + abs(u * 2 - 1)) ** 2) * r), 0])
    b.add(lit ? pane : P, lit ? 0xffffff : 0x24222a, g, x, y, z)
    arch(x, y, z + 0.01, r, h, r * 0.117, bright)
    if (detail) {
      arch(x, y, z + 0.035, r * 1.22, h, r * 0.08, midtone)
      for (let s of [-1, 1]) arch(x + s * r * 0.48, y, z + 0.047, r * 0.47, h - 0.19 * r, r * 0.062)
      b.ring(R, bright, x, y + h + 0.87 * r, z + 0.064, 0.41 * r, 0.064 * r, null, 14)
      for (let ky = 0; ky < h; ky += 1.45) b.box(R, midtone, x, y + ky, z + 0.02, r * 2.13, 0.066, 0.11)
    }
    b.box(R, stone, x, y, z, r * 2.36, r * 0.18, 0.3)
  }
  function wheel(x, y, z, r, lit = true) {
    b.add(lit ? sun : P, lit ? 0xffffff : 0x17161c, new T.PlaneGeometry(2, 2), x, y, z, r, r, 1)
    for (let j = 0; j < 4; j++)
      b.ring(R, j % 2 ? bright : midtone, x, y, z + 0.024 * j, r * (1.01 + j * 0.064), r * 0.042, null, 48)
    for (let j = 0; j < 16; j++) {
      let a = (tau * j) / 16
      b.line(
        R,
        black,
        [x + r * 0.18 * cos(a), y + r * 0.18 * sin(a), z + 0.025],
        [x + r * 0.75 * cos(a), y + r * 0.75 * sin(a), z + 0.025],
        r * 0.015,
        r * 0.012,
      )
      b.ring(
        R,
        midtone,
        x + r * 0.81 * cos(a),
        y + r * 0.81 * sin(a),
        z + 0.043,
        0.092 * r,
        r * 0.013,
        null,
        12,
      )
    }
  }
  function banner(x, y, z, size, angle = 0, fabric = flag) {
    const g = grid(16, 23, (u, v) => [
      (u - 0.5) * 1.6,
      4.7 * v + 0.81 * abs(u - 0.5) ** 1.3 - 0.13 * rnd() * (1 - v) ** 5,
      0,
    ])
    const mesh = new T.Mesh(g, fabric)
    mesh.position.set(x, y, z)
    mesh.rotation.y = angle
    mesh.scale.setScalar(size)
    scene.add(mesh)
    waving.push([mesh, g.attributes.position.array.slice()])
    const left = [x - cos(angle) * size, y + size * 4.74, z + sin(angle) * size],
      right = [x + cos(angle) * size, y + size * 4.74, z - sin(angle) * size]
    b.line(S, gold, left, right, 0.035 * size)
    for (let p of [left, right]) b.ball(S, gold, ...p, size * 0.098)
  }
  // Choir front. The central arch has a continuous walkable opening.
  b.at(0, 0, -34)
  b.box(W, stone, 0, 12.48, -1, 14, 12.96, 2)
  for (let d of [-1, 1]) {
    b.box(W, stone, d * 5, 3, -1, 4, 6, 2)
    b.box(W, stone, d * 14, 6, -2, 14, 12, 4)
    b.box(W, stone, d * 9.65, 12, 0.5, 5.9, 24, 5)
    for (let j = -2; j <= 2; j++) {
      let x = d * 9.65 + j * 0.975
      lancet(x, 7.9, 3.116, 0.39, 1.49, false)
      if (j !== 0) spire(x, 23.61, 3.04, 0.371, 2.7 + abs(j) * 0.97, true)
    }
    for (let j = -4; j <= 4; j++) {
      let x = d * 9.65 + j * 0.61
      b.box(R, bright, x, 10.34, 3.21, 0.183, 0.47, 0.22)
      b.ring(R, stone, x + 0.31, 10.34, 3.14, 0.171, 0.042, null, 9)
    }
    for (let i of [0, 2, 3.1, 10, 10.65, 18.4, 19, 23.2, 24]) {
      b.box(R, i % 1 ? bright : midtone, d * 9.65, i, 0.5, 6.32, 0.18, 5.43)
    }
    for (let k of [-1, 1]) {
      let x = d * 9.65 + k * 2.87
      b.box(W, stone, x, 11.7, 3.1, 0.96, 23.4, 1.35)
      for (let j = 0; j < 3; j++) {
        column(x, j * 7.7, 3.9, 0.31, 7.66)
        b.box(R, stone, x, j * 7.7, 3.25, 1.55, 0.4, 2)
      }
      spire(x, 23.18, 3.34, 0.81, d === k ? 6.9 : 5.5, true)
    }
    for (let j = -1; j <= 1; j++) lancet(d * 9.65 + j * 1.4, 19.24, 3.03, 0.49, 2.8, false, true)
    lancet(d * 9.65, 11.21, 3.03, 1.39, 4.27, true, true)
    lancet(d * 9.65, 3.27, 3.03, 1.35, 4.5, false, true)
    spire(d * 9.65, 24, 0.5, 3.05, 12.2, true)
    for (let j = 0; j < 5; j++) {
      let x = d * (3.9 + j * 1.06)
      spire(x, 9.3 - j * 0.37, 2.22, 0.38, 2.5 + rnd(1, 3), true)
      column(x, 0.1, 2.1, 0.35, 9.3 - j * 0.37)
    }
    for (let j = 0; j < 3; j++) {
      lancet(d * (14 + j * 1.65), 4, 0.06, 0.61, 5, j === 1, true)
      spire(d * (14 + j * 1.65), 12, -0.25, 0.82, rnd(3, 9), true)
    }
    lancet(d * 4.57, 11.6, 0.03, 0.63, 4.3, true, true)
    for (let j = 0; j < 2; j++) column(d * (5.68 + j * 0.44), 10.7, 0.4, 0.18, 8.3)
  }
  for (let y of [10.9, 11.16, 18.64, 19.05]) b.box(R, stone, 0, y, 0.18, 13.8, 0.17, 0.68)
  wheel(0, 14.92, 0.12, 2.96)
  // Pediment and crockets
  for (let j = -7; j <= 7; j++) {
    let h = 5.73 - 0.62 * abs(j)
    b.box(W, stone, j * 0.871, 19 + h / 2, -0.3, 0.9, h, 1)
    lancet(j * 0.871, 19.32, 0.26, 0.296, h - 0.94, j % 4 === 0)
  }
  for (let d of [-1, 1]) {
    for (let y of [24.9, 25.24]) b.line(R, bright, [0, y, 0.43], [d * 6.84, y - 4.92, 0.43], 0.19)
    for (let i = 0; i < 10; i++)
      b.cyl(R, stone, d * (0.26 + i * 0.63), 25.32 - i * 0.45, 0.46, 0.022, 0.15, 0.59, 6)
  }
  spire(0, 25, 0, 0.43, 3.18, true)
  for (let i = 0; i < 7; i++)
    arch(0, 2.4, 0.16 + i * 0.28, 2.99 + i * 0.25, 3.4, 0.165, i % 2 ? midtone : bright)
  for (let d of [-1, 1]) {
    b.line(R, bright, [0, 13, 2.21], [d * 5.15, 7.68, 2.21], 0.22)
    b.line(R, stone, [0, 13.47, 2.11], [d * 5.15, 8.15, 2.11], 0.14)
    for (let i = 0; i < 12; i++) b.ball(R, stone, d * i * 0.42, 13.48 - i * 0.442, 2.11, 0.15, 0.26, 0.15)
  }
  wheel(0, 8.05, 0.12, 1.06)
  for (let d of [-1, 1]) lancet(1.87 * d, 6, 0.13, 0.385, 1.57)
  for (let i = 0; i < 24; i++) {
    const y = (i + 1) * 0.1
    b.box(F, bright, 0, y - 0.16, 7.875 - i * 0.25, 14, 0.32, 0.33)
    for (let d of [-1, 1]) b.box(R, stone, d * 7, y + 0.08, 7.875 - i * 0.25, 0.68, 0.64, 0.27)
  }
  b.box(F, bright, 0, 2.22, 0, 15, 0.36, 4.25)
  for (let part of b.parts.values()) {
    for (let i = 0; i < part.p.length; i += 3) {
      let a = Math.abs(part.p[i])
      if (a > 3) part.p[i] *= 0.88 + 0.36 / a
      if (part.p[i + 1] > 6) part.p[i + 1] = 6 + (part.p[i + 1] - 6) * 0.86
    }
  }
  b.at()
  for (let d of [-1, 1]) banner(d * 5.7, 5.57, -29.5, 1.3)
  flush()
  // Surrounding arcades
  for (let d of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const z = 7 - j * 5
      b.at(d * 17.9, 0, z, (-d * pi) / 2)
      b.box(W, stone, 0, 6, -0.94, 5.01, 12, 1.88)
      b.box(R, stone, 0, 1, 0, 5, 0.58, 0.9)
      b.box(R, bright, 0, 8.2, 0, 5.05, 0.23, 0.65)
      b.box(R, midtone, 0, 12, 0, 5.12, 0.41, 0.87)
      lancet(0, 1.6, 0.04, 1.51, 3.51, j % 4 === 2, true)
      for (let k = -1; k <= 1; k++) lancet(k * 1.26, 8.43, 0.02, 0.45, 2.27, false)
      column(-2.32, 0, 0.31, 0.46, 8.26)
      spire(-2.32, 8.12, 0.29, 0.59, rnd(5, 8), j % 2 === 0)
      if (j % 2 === 0) {
        b.box(W, stone, 0, 5, -2, 4.95, 10, 3)
        b.box(W, midtone, 0, 12.4, -2.9, 4.85, 7, 4.85)
        spire(0, 15.73, -2.82, 2.64, rnd(6, 13))
      }
      if (j % 2) banner(d * 16.82, 3.2, z, 1.14, -d * 1.32)
    }
    b.at(d * 17.92, 0, -31.5, (-d * pi) / 2)
    b.box(W, stone, 0, 6, -1, 5, 12, 2)
    column(0, 0, 0.34, 0.55, 12)
    b.at(d * 14.51, 0, -28.56)
    b.box(W, midtone, 0, 1.28, -2.7, 12, 2.9, 5.56)
    for (let j = -3; j <= 3; j++) lancet(j * 1.45, 0.23, 0.12, 0.52, 1.12, false, true)
    b.box(R, stone, 0, 2.68, 0.151, 12, 0.28, 0.52)
    flush()
  }
  // Upper ward, connected to the new outer wall by two vaulted passages.
  b.at(0, 0, 10.8, pi)
  arch(0, 0.13, 0.21, 3.24, 3.68, 0.21)
  arch(14, 0.13, 0.21, 1.69, 2.34, 0.14)
  for (let x of [-16, -12, -8, -4, 4, 8, 12, 16]) {
    column(x, 0, 0.32, 0.4, 10.12)
    if (x !== 12 && x !== 16 && x !== -4) lancet(x + 2, 1.1, 0.09, 1.21, 5.44, x % 3 === 0, true)
  }
  flush()
  // Nave
  b.at()
  b.box(F, bright, 0, 2.23, -53, 27, 0.34, 36)
  for (let d of [-1, 1])
    for (let i = 0; i < 7; i++) {
      let z = -37.5 - i * 5
      b.at(d * 12.7, 2.4, z, (-d * pi) / 2)
      b.box(W, stone, 0, 9.6, -0.8, 5.05, 19.2, 1.61)
      lancet(0, 1, 0.04, 1.78, 9.8, i % 2 === 0, true)
      b.at(0, 2.4, z + 2.12)
      const nave = b
      b = new Batch().at(0, 2.4, z + 2.12)
      column(d * 8.9, 0, 0, 0.62, 10.45)
      const pillar = group(sanctuary)
      b.finish(pillar)
      pillars.push({ mesh: pillar, x: d * 8.9, z: z + 2.12 })
      b = nave
      b.tube(
        R,
        stone,
        [
          [d * 8.9, 10.22, 0],
          [d * 7, 15, 0],
          [d * 4, 17.45, 0],
          [0, 19.3, 0],
        ],
        0.39,
      )
      arch(d * 8.9, 10.4, 0.02, 1.76, 1.5, 0.162)
      obs.push([d * 8.9, z + 2.12, 0.78])
      if (i % 2 === 0) banner(d * 8.9, 5, z + 3.02, 1.28, -d * 0.81)
    }
  b.at(0, 2.4, -70)
  b.box(W, stone, 0, 11, -1, 26, 22, 2)
  b.box(W, black, 0, 20, 13, 25.5, 1, 26)
  b.box(W, black, 0, 16.634, 29.5, 25.5, 0.77, 9.5, [0.74, 0, 0])
  for (let i = -4; i <= 4; i++) lancet(i * 2.56, 1, 0.02, 0.93, 6, true, true)
  wheel(0, 13.9, 0.05, 4.52)
  for (let d of [-1, 1]) {
    column(d * 6, 0, 0.44, 0.69, 18)
    lancet(8 * d, 10, 0.04, 1.17, 7.8, true, true)
  }
  for (let r of [5.7, 5.95, 6.1, 6.6, 6.74, 7, 7.54])
    b.ring(S, bronze, 0, 0.024, 15, r, 0.025, [pi / 2, 0, 0], 88)
  flush(true, sanctuary)
  const port = group(scene, 0, 2.4, -33.44)
  for (let i = -9; i <= 9; i++) {
    b.cyl(S, bronze, i * 0.31, 2.24, 0, 0.044, 0.044, 4.36, 6)
    b.cyl(S, gold, i * 0.31, 0.14, 0, 0.104, 0.002, 0.37, 7)
  }
  for (let y of [0.51, 2.74, 3.62]) b.box(S, bronze, 0, y, 0.04, 5.98, 0.147, 0.12)
  for (let i = 0; i < 2; i++) b.ring(S, gold, 0, 2.14, 0.12, 1.24 - 0.17 * i, 0.043)
  for (let i = 0; i < 16; i++)
    b.line(
      S,
      gold,
      [0, 2.14, 0.12],
      [1.06 * cos((tau * i) / 16), 2.14 + 1.06 * sin((tau * i) / 16), 0.12],
      0.05,
      0.027,
    )
  b.ball(M.glass, 0xffa33b, 0, 2.14, 0.14, 0.26)
  b.finish(port, false)
  // Distant skyline
  for (let d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = d * (16.5 + i * 2.41),
        z = -45.3 - 4 * sin(i)
      b.at(x, 0, z)
      const ht = 12.68 + 5.13 * abs(sin(17.33 * i)) + 1.37 * cos(i * 47)
      b.cyl(W, midtone, 0, ht * 0.5, 0, 2.14, 2.25, ht, 8)
      spire(0, ht - 1.15, 0, 2.12, 6 + 3.1 * sin(3 * i), true)
      for (let side of [-1, 1]) spire(1.67 * side, ht - 2.51, 1, 0.51, 6)
    }
  }
  // Preserve the skyline count and the seeded terrain generation.
  const watchHeights = []
  for (let i = 0; i < 55; i++) {
    const a = rnd(0, tau),
      r = rnd(0.95, 1.12),
      h = rnd(11, 27)
    if (i % 5 > 1 || sin(a) > 0.73) continue
    watchHeights.push(h)
  }
  flush(false)
  // Raised paths and fractured flagstones
  const path = new T.Group()
  scene.add(path)
  b.box(F, midtone, 0, -0.36, -10, 36, 0.35, 42)
  for (let j = 0; j < 38; j++) {
    let z = 9.6 - j * 0.966
    for (let i = -12; i <= 12; i++) {
      let x = i * 1.42 + (j % 2) * 0.71
      const land = z > -1.25 || abs(x) > 13 || (abs(x) < 1.18 && z > -3.23) || z < -24
      if (!land && rnd() < 0.83) continue
      let y = floor(z) + (land ? 0.015 : rnd(-0.048, 0.023))
      const w = rnd(0.675, 0.71),
        d = rnd(0.445, 0.493)
      let shape = new T.Shape()
      for (let [p, q] of [
        [-0.87, -1],
        [0.85, -1],
        [1, -0.77],
        [1, 0.84],
        [0.86, 1],
        [-0.87, 1],
        [-1, 0.83],
        [-1, -0.8],
        [-0.87, -1],
      ]) {
        const px = p * w * rnd(0.93, 1),
          py = q * d * rnd(0.93, 1)
        if (!shape.curves.length && !shape.currentPoint.x) shape.moveTo(px, py)
        else shape.lineTo(px, py)
      }
      let g = new T.ExtrudeGeometry(shape, {
        depth: 0.17,
        bevelSegments: 1,
        bevelSize: 0.027,
        bevelThickness: 0.041,
      })
      b.add(R, pick([0x717a7c, 0x666863, 0x838788, 0x8a9193]), g, x, y - 0.21, z, 1, 1, 1, [
        -pi / 2 + rnd(-0.03, 0.03),
        rnd(-0.038, 0.038),
        rnd(-0.047, 0.047),
      ])
    }
  }
  b.finish(path, false)
  // Large statues
  for (let d of [-1, 1]) {
    let x = d * 6.95,
      z = -9.38
    b.at(x, 0, z, -d * 0.24)
    for (let [y, a, h] of [
      [0.04, 2.08, 0.32],
      [0.32, 1.93, 0.27],
      [1, 1.77, 1.25],
      [1.67, 1.94, 0.18],
      [1.86, 2.03, 0.21],
      [2, 1.87, 0.11],
    ]) {
      b.cyl(R, stone, 0, y, 0, a, a, h, 12)
    }
    for (let i = 0; i < 12; i++) {
      let a = (i * pi) / 6
      b.at(x + sin(a) * 1.717, 0, z + cos(a) * 1.717, a)
      lancet(0, 0.48, 0.03, 0.298, 0.56, false, true)
    }
    b.at(x, 2.02, z, -d * 0.25)
    seraph(b, M, d)
    obs.push([x, z, 1.99])
    flush(true, inner)
    banner(d * 6.56, 2.05, -3.28, 1.09, -d * 0.56)
    b.cyl(S, bronze, d * 7.49, 4, -2.5, 0.061, 0.085, 8.25)
    b.cyl(S, gold, d * 7.49, 8.42, -2.5, 0.001, 0.19, 0.85)
  }
  const lights = []
  for (let [i, [x, z]] of [...fires, ...openFires].entries()) {
    let y = floor(z, x)
    b.at(x, y, z)
    b.add(
      S,
      bronze,
      lathe([
        [0, 0.49],
        [0.14, 0.48],
        [0.19, 0.33],
        [0.26, 0.31],
        [0.32, 0.19],
        [0.65, 0.109],
        [0.79, 0.24],
        [0.85, 0.29],
        [1.13, 0.47],
        [1.18, 0.47],
        [1.19, 0.41],
        [0.96, 0.26],
        [0.95, 0.01],
      ]),
    )
    for (let j = 0; j < 12; j++) {
      let a = (j * pi) / 6
      b.line(
        S,
        gold,
        [0.17 * sin(a), 0.64, 0.17 * cos(a)],
        [0.54 * sin(a), 1.35, 0.54 * cos(a)],
        0.038,
        0.025,
      )
      b.cyl(S, gold, 0.54 * sin(a), 1.4, 0.54 * cos(a), 0.001, 0.05, 0.24, 6)
    }
    for (let [y, r] of [
      [0.28, 0.29],
      [0.73, 0.18],
      [0.82, 0.29],
      [1.12, 0.48],
    ])
      b.ring(S, gold, 0, y, 0, r, 0.034, [pi / 2, 0, 0], 20)
    lights.push([x, y + 1.22, z])
    obs.push([x, z, 0.41])
  }
  flush()
  for (let [x, z] of seals) {
    b.at(x, 0, z)
    column(0, 0.01, 0, 0.42, 1.32)
    b.cyl(S, gold, 0, 1.42, 0, 0.61, 0.32, 0.27)
    for (let i = 0; i < 8; i++)
      b.cyl(S, gold, 0.48 * cos((i * pi) / 4), 1.56, 0.48 * sin((i * pi) / 4), 0.001, 0.1, 0.6, 7)
    obs.push([x, z, 0.59])
  }
  flush()
  garden(inner, M, obs)
  const outer = grounds({ scene, M, U, obs, banner, cam })
  flush()
  settleTowers(scene, M, obs, watchHeights)
  entrances(scene, M, obs)
  const torches = lights.splice(12)
  const aqua = Array.from({ length: 6 }, (_, i) => [-69 + i * 5.98, 6.12, 31.6, 1])
  const allLights = [
    ...archipelago(scene, M),
    ...lights,
    ...torches,
    ...aqua,
    [0, 13, -108, 2],
    [0, 9.1, 105, 3],
    [61, 11, -1, 3],
    [-88, 7, -13, 1],
    [89, 18, 5, 3],
    [12, 25, 142, 3],
    [0, 21, -149, 2],
  ]
  return {
    port,
    outer,
    torches,
    lights,
    pillars,
    update(t, dt, game) {
      outer.update(t, dt, game)
      for (const boat of game.vessels) {
        U.hulls.value[boat.i].set(boat.x, boat.z, boat.yaw, boat.k)
        U.way.value.setComponent(boat.i, boat.v)
      }
      const eye = cam.position
      inner.visible = eye.y > 10 || (abs(eye.x) < 23 && eye.z > -40) || eye.z > 14
      sanctuary.visible = eye.y > 10 || eye.z < 14
      for (let [mesh, base] of waving) {
        // A hanging banner may cross the camera when orbiting a close target.
        const dx = cam.position.x - mesh.position.x,
          dz = cam.position.z - mesh.position.z
        const h = cam.position.y - mesh.position.y
        mesh.visible =
          h < -1.65 || h > mesh.scale.y * 5.15 || dx * dx + dz * dz > (mesh.scale.x * 1.32 + 2.41) ** 2
        let p = mesh.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          let x = base[i * 3],
            y = base[i * 3 + 1],
            f = 1 - y / 4.8
          p.setZ(
            i,
            0.105 * sin(x * 15 + y * 0.68 + t * 1.4) + f * (0.35 + 0.25 * sin(x * 4 + t * 1.5 + y * 1.47)),
          )
        }
        p.needsUpdate = true
        mesh.geometry.computeVertexNormals()
      }
      const dist = ([x, , z]) => (x - cam.position.x) ** 2 + (z - cam.position.z) ** 2
      allLights.sort((a, b) => dist(a) - dist(b))
      for (let [i, [x, y, z, tint]] of allLights.slice(0, 12).entries()) {
        U.lamps.value[i].set(x, y + 0.33, z)
        const k = 1 + 0.09 * sin(t * 9 + i) + 0.057 * cos(t * 13 - i)
        const rgb = U.tints.value[i]
        if (tint === 1) rgb.set(1.9, 11, 14)
        else if (tint === 2) rgb.set(12, 47, 60)
        else if (tint === 3) rgb.set(19, 8.3, 1.6)
        else rgb.set(13, 3.5, 0.57).multiplyScalar(k)
      }
    },
  }
}
