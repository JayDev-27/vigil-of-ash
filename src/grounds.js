import { frontier } from './frontier.js'
import { marches } from './marches.js'
import { woodland } from './woodland.js'
import * as T from 'three'
import {
  Batch,
  group,
  grid,
  lathe,
  rnd,
  pick,
  pi,
  tau,
  sin,
  cos,
  abs,
  clamp,
  min,
  max,
  mix,
} from './mesh.js'
import { floor, hillside, trail } from './land.js'
import { cloth, glass, rose } from './ornament.js'
import { hamlet } from './hamlet.js'
import { highlands } from './highlands.js'

export function grounds({ scene, M, obs, banner, cam }) {
  const { wall: W, rock: R, paving: F, steel: S, cliff: C, plain: P } = M
  const stone = 0xb7b3a9,
    slate = 0x63677a,
    pale = 0xe0d9c5,
    ash = 0x7b7c79,
    dark = 0x17191c,
    gold = 0xc9954b
  const pennant = M.paint(cloth('#6b1822')),
    glassM = M.paint(glass(), 3.25),
    dial = M.paint(rose(), 3.8)
  const land = group(scene),
    keep = group(scene)
  let b = new Batch()
  function flush(parent = keep, shadow = true) {
    b.finish(parent, shadow)
    b = new Batch()
  }
  // Layer each battlement so it has a silhouette from above and below.
  function crown(x, y, z, r, n) {
    for (let [k, j, h] of [
      [1.02, -0.52, 0.16],
      [1.08, -0.17, 0.27],
      [1.13, 0, 0.18],
      [1.09, 0.48, 0.79],
      [1.14, 0.89, 0.16],
    ])
      b.cyl(R, k > 1.1 ? pale : stone, x, y + j, z, k * r, k * r, h, n * 2)
    for (let i = 0; i < n; i++) {
      let a = (tau * i) / n
      const u = x + sin(a) * r * 1.02,
        v = z + cos(a) * r * 1.02
      b.box(W, stone, u, y + 1.42, v, (3.41 * r) / n, 1.04, 0.6, [0, a, 0])
      b.box(R, pale, u, y + 1.97, v, (3.8 * r) / n, 0.134, 0.74, [0, a, 0])
      b.box(R, ash, u, y - 0.61, v, 0.4, 1.21, 0.42, [0, a, 0])
    }
  }
  function needle(x, y, z, r, h, n = 8) {
    b.cyl(W, stone, x, y + 0.19 * h, z, r * 0.91, r, h * 0.38, n)
    for (let v of [0.06, 0.31, 0.38]) b.cyl(R, pale, x, y + h * v, z, 1.06 * r, 1.1 * r, 0.136 * r, n)
    b.cyl(R, slate, x, y + 0.68 * h, z, 0.001, 1.033 * r, 0.66 * h, n)
    for (let j = 0; j < n; j += 2) {
      let a = (tau * j) / n
      b.line(
        R,
        ash,
        [x + sin(a) * 1.03 * r, y + 0.35 * h, z + cos(a) * 1.03 * r],
        [x, y + h, z],
        0.052 * r,
        0.008 * r,
        4,
      )
    }
    b.cyl(S, gold, x, y + h, z, 0.006, 0.097 * r, r * 0.99, 5)
    b.ball(R, pale, x, y + h * 0.972, z, r * 0.122)
  }
  function arch(x, y, z, r, h, t, mat = R, c = pale) {
    for (let d of [-1, 1]) {
      b.cyl(mat, c, x + d * r, y + h * 0.5, z, t, t, h, 8)
      let p = []
      for (let j = 0; j <= 9; j++)
        p.push([x + d * r * (2 * cos((pi * j) / 27) - 1), y + h + 2 * r * sin((pi * j) / 27), z])
      b.tube(mat, c, p, t, 11, 6)
    }
  }
  function windowSlot(y, z, r, h, lit) {
    b.add(
      lit ? glassM : P,
      lit ? 0xffdfbf : dark,
      grid(6, 1, (u, v) => [(2 * u - 1) * r, v * (h + Math.sqrt(4 - (1 + abs(u * 2 - 1)) ** 2) * r), 0]),
      0,
      y,
      z,
    )
    arch(0, y, z + 0.033, r, h, r * 0.13)
    b.box(R, pale, 0, y, z + 0.03, 2.51 * r, 0.136, 0.24)
    if (r > 0.44) {
      b.box(R, stone, 0, y + h * 0.5, z + 0.078, 0.094, h, 0.14)
      b.ring(R, ash, 0, y + h + 0.59 * r, z + 0.06, 0.391 * r, 0.057, null, 12)
      b.box(R, ash, 0, y + h * 0.58, z + 0.049, r * 2, 0.089, 0.132)
    }
  }
  // Deep lancets with a glowing inset, stone surround and lead mullions.
  function lantern(x, y, z, w, h, on) {
    b.box(R, ash, x, y, z, w + 0.19, h + 0.22, 0.105)
    b.box(P, dark, x, y, z + 0.06, w + 0.05, h + 0.07, 0.044)
    if (on) {
      b.add(glassM, on > 1 ? 0xffe8c6 : 0xfcbd7d, new T.PlaneGeometry(w, h), x, y, z + 0.085)
      b.box(P, dark, x, y, z + 0.11, 0.049, h, 0.042)
      b.box(P, dark, x, y + 0.114 * h, z + 0.11, w, 0.061, 0.044)
    }
    b.box(R, pale, x, y - 0.5 * h, z + 0.06, w + 0.33, 0.116, 0.34)
    for (let d of [-1, 1])
      b.line(
        R,
        pale,
        [x, y + 0.5 * h + 0.48 * w, z + 0.05],
        [x + d * w * 0.63, y + 0.5 * h, z + 0.05],
        0.063,
      )
  }
  function tower(x, z, r, h, roof, detail = true) {
    b.at()
    const n = 16,
      trim = r * 0.071
    b.cyl(W, stone, x, h / 2 - 0.62, z, r, r, h + 1.24, n)
    b.cyl(C, stone, x, h * 0.108, z, r + 0.03, r * 1.21, h * 0.23, n)
    for (let v of [0.19, 0.21, 0.48, 0.53, 0.878, 0.904])
      b.cyl(
        R,
        v === 0.48 ? ash : pale,
        x,
        v * h,
        z,
        r + trim,
        r + trim * 0.94,
        trim * (v === 0.48 ? 2.17 : 0.75),
        n,
      )
    crown(x, h, z, r, Math.floor(r * 4.4))
    if (z > 0 || h > 25) {
      for (let j = 0; j < 16; j++) {
        const a = ((j + 0.5) * tau) / 16
        b.at(x, 0, z, a)
        for (const v of [0.211, 0.523, 0.883]) {
          b.box(R, 0x887f72, 0, h * v - 0.44, r + 0.065, 0.312, 0.74, 0.42)
          b.box(R, pale, 0, h * v - 0.22, r + 0.12, 0.474, 0.26, 0.59)
        }
        // The upper parapet rests on projecting corbels.
        b.line(R, ash, [0, h - 1.56, r], [0, h - 0.25, r + 0.58], 0.163, 0.245, 5)
        b.box(W, 0xa99882, 0, h * 0.77, r - 0.047, 0.24, h * 0.212, 0.32)
        if (z > 0 && j % 2 === 0) {
          for (let k = 0; k < 3; k++)
            b.cyl(R, pale, 0, h * 0.757 + 0.2 * k, r + 0.12, 0.199, 0.21, 0.116, 8)
          b.cyl(R, stone, 0, h * 0.815, r + 0.128, 0.01, 0.233, h * 0.071, 6)
        }
      }
      b.at()
    }
    if (roof) {
      needle(x, h + 0.54, z, r * 0.91, roof)
      for (let j = 0; j < 6; j++) {
        let a = (j * pi) / 3
        needle(x + r * 0.86 * sin(a), h + 1.02, z + r * 0.86 * cos(a), r * 0.195, roof * 0.53, 6)
      }
    }
    for (let j = 0; j < 16; j++) {
      const t = Math.floor(abs(x + z) * 171 + j * 1.86)
      b.at(x, 0, z, (j * pi) / 8)
      if (roof) {
        lantern(0, h + 0.229 * roof, r * 0.94, 0.376, roof * 0.118, t % 5 > 1 ? 2 : 0)
        if (j % 2 === 0 && roof > 11) {
          b.box(R, slate, 0, h + 0.56 * roof, r * 0.711, 0.73, 1.46, 0.65)
          b.cyl(R, slate, 0, h + 0.56 * roof + 1.12, r * 0.711, 0.013, 0.584, 1.07, 5)
          lantern(0, h + 0.56 * roof, r * 0.711 + 0.339, 0.341, 1.01, t % 4 > 0 ? 1 : 0)
        }
      }
      if (j % 2 === 0) {
        lantern(0, h * 0.397, r + 0.04, 0.416, h * 0.085, t % 4 ? 1 : 0)
        for (let d of [-1, 1])
          lantern(d * r * 0.204, h * 0.7, r - 0.04, 0.362, h * 0.102, (t + d) % 5 ? 1 : 0)
      }
    }
    if (detail)
      for (let j = 0; j < 8; j++) {
        const a = (j * pi) / 4
        b.at(x, 0, z, a)
        windowSlot(h * 0.568, r + 0.014, r * 0.145, h * 0.184, j % 4 !== 2)
        windowSlot(h * 0.298, r + 0.016, r * 0.067, h * 0.068, j % 3 === 2)
        b.at(x, 0, z, a + pi / 8)
        b.box(W, stone, 0, h * 0.46, r, 0.56, h * 0.92, 0.53)
        for (let v of [0.215, 0.516, 0.889]) b.box(R, pale, 0, h * v, r, 0.76, 0.216, 0.86)
        if (r > 3) needle(0, h * 0.89, r + 0.126, r * 0.109, h * 0.24, 6)
      }
    b.at()
  }
  function aureole(x, y, z, r) {
    for (let i = 0; i < 24; i++) {
      let a = (i * tau) / 24
      const at = (k, dy = 0) => [x + sin(a) * k * r, y + cos(a) * k * r, z + dy]
      b.line(S, 0xc7913f, at(0.97), at(i % 2 ? 1.17 : 1.28), r * 0.029, 0.011, 6)
      if (!(i % 2)) b.ball(S, gold, ...at(1.182, 0.048), r * 0.052)
      b.ring(R, 0xb8a387, ...at(0.836), r * 0.109, r * 0.019, null, 9)
    }
    b.ring(S, gold, x, y, z, r * 1.043, r * 0.034, null, 48)
    b.ring(S, gold, x, y, z, r * 0.69, r * 0.015, null, 40)
  }
  // Main entrance and the smaller vaulted postern at the west end.
  b.box(W, stone, 0, 10.57, 12.4, 48, 7.14, 3.21)
  for (let [x, w] of [
    [-19.84, 8.32],
    [-7.61, 9.42],
    [13.45, 21.1],
  ])
    b.box(W, stone, x, 3.45, 12.4, w, 7.1, 3.2)
  b.box(W, stone, -14, 5.75, 12.4, 3.4, 2.5, 3.21)
  b.box(F, stone, 0, -0.071, 12, 47, 0.4, 4.41)
  for (let y of [10.42, 10.79, 13.55, 14.1]) b.box(R, pale, 0, y, 12.49, 48, 0.22, 3.75)
  for (let i = -15; i <= 15; i++) {
    b.box(W, stone, i * 1.54, 14.64, 12.6, 0.92, 1.23, 2.91)
    b.box(R, pale, i * 1.54, 15.33, 12.6, 1.08, 0.16, 3.14)
    b.box(R, ash, i * 1.54, 13.14, 14.04, 0.42, 0.93, 0.58)
  }
  for (let i = 0; i < 4; i++) {
    arch(0, 0.13, 14.06 + i * 0.228, 2.89 + i * 0.316, 3.77, 0.188, R, i % 2 ? ash : pale)
    if (i < 2) arch(-14, 0.13, 14.09 + i * 0.26, 1.65 + i * 0.266, 2.29, 0.163)
  }
  for (let j = 0; j < 4; j++) {
    arch(0, 0.14, 11 + j * 0.996, 2.917, 3.31, 0.148)
    arch(-14, 0.14, 11 + j * 0.992, 1.632, 1.92, 0.098)
  }
  for (let d of [-1, 1]) {
    b.line(R, pale, [0, 14.78, 14.96], [d * 5, 6.45, 14.96], 0.218)
    b.line(R, ash, [0, 15.24, 14.83], [d * 5, 6.86, 14.83], 0.135)
    for (let i = 0; i < 12; i++)
      b.ball(R, stone, d * i * 0.409, 15.23 - i * 0.698, 14.82, 0.139, 0.226, 0.139)
    needle(d * 4.54, 5.1, 14.65, 0.58, 6.82)
    for (let i = 0; i < 3; i++) b.ring(R, pale, 0, 11.69, 14.23, 1.18 + i * 0.155, 0.081)
    for (let j = 0; j < 4; j++) {
      b.at(d * (11.47 + 2.36 * j), 0, 14.02)
      windowSlot(7.01, 0, 0.49, 2.21, j % 2 === 1)
    }
    b.at()
    if (d > 0) banner(14.01, 4.19, 14.55, 1.71, 0, pennant)
  }
  b.add(dial, 0xffffff, new T.PlaneGeometry(2.31, 2.31), 0, 11.69, 14.06)
  needle(0, 14, 13, 0.83, 4.64)
  aureole(0, 11.69, 14.41, 1.18)
  for (let d of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const t = (j + 0.5) / 12,
        a = (t * pi) / 3
      const radius = 7.61
      b.box(
        R,
        j % 3 ? 0xb8aa93 : 0x817561,
        d * (radius * cos(a) - 3.81),
        3.89 + radius * sin(a),
        14.93,
        0.4,
        0.635,
        0.37,
        [0, 0, d * a],
      )
    }
    for (let j = 0; j < 12; j++) {
      const x = d * (4.79 + j * 1.49)
      b.box(W, ash, x, 11.67, 14.034, 0.33, 2.97, 0.28)
      b.box(R, pale, x, 12.93, 14.14, 0.66, 0.39, 0.42)
    }
    for (let x of [3.6, 4.36, 12.57, 15.07, 17.36]) {
      b.cyl(R, ash, d * x, 6.06, 14.38, 0.29, 0.43, 11.95, 8)
      for (let h of [1.4, 3.19, 6.52, 8.94, 11.58]) b.cyl(R, pale, d * x, h, 14.35, 0.44, 0.47, 0.176, 8)
      needle(d * x, 11.6, 14.44, 0.44, 4.63)
    }
    for (let j = 0; j < 12; j++) {
      let f = (j + 0.4) / 12
      b.cyl(S, 0xb29860, d * (4.93 * f), 15.61 - 8.59 * f, 14.89, 0.015, 0.119, j % 3 ? 0.41 : 0.78, 6)
    }
  }
  flush()
  const gate = group(scene, 0, 0.13, 13.89)
  rearGate()
  function rearGate() {
    for (let j = -9; j <= 9; j++) {
      b.box(S, 0x6a6050, j * 0.31, 3.54, 0, 0.08, 6.91, 0.115)
      b.cyl(S, gold, j * 0.31, 0.21, 0, 0.123, 0.004, 0.369, 6)
    }
    for (let y of [0.51, 1.12, 3.8, 5.23, 6.4]) b.box(S, 0x86704a, 0, y, 0, 5.86, 0.12, 0.18)
    for (let r of [0.745, 0.9]) b.ring(S, gold, 0, 2.45, 0.13, r, 0.046)
    for (let j = 0; j < 12; j++)
      b.line(
        S,
        gold,
        [0, 2.45, 0.138],
        [0.87 * sin((j * pi) / 6), 2.45 + 0.87 * cos((j * pi) / 6), 0.135],
        0.051,
        0.015,
      )
    b.ball(M.glass, 0xffae32, 0, 2.45, 0.183, 0.155)
    b.finish(gate, false)
  }
  for (let d of [-1, 1]) {
    tower(d * 8.36, 12.59, 3.76, 18.9, 10.7)
    banner(d * 8.36, 5.28, 16.82, 1.34, 0, pennant)
    tower(21.7 * d, 11.48, 3.94, 16.4, 0)
    obs.push([8.36 * d, 12.59, 4.38], [21.7 * d, 11.48, 4.55])
    // Curtain walls and watchtowers along the long side of the citadel.
    b.at(22.3 * d, 0, -30, (pi / 2) * d)
    b.box(W, stone, 0, 6, -0.42, 84, 14, 3.83)
    for (let i = -22; i < 23; i++) {
      let x = i * 1.86
      b.box(R, stone, x, 13.62, 0, 0.97, 1.4, 2.99)
      b.box(R, pale, x, 14.36, 0, 1.14, 0.17, 3.04)
      b.box(R, stone, x, 12.34, 1.45, 0.44, 1.47, 0.68)
      if (i % 3 === 0) {
        b.box(W, ash, x, 6, 1.46, 1.2, 12, 1.28)
        b.box(R, pale, x, 7.54, 1.46, 1.43, 0.235, 1.61)
        needle(x, 9.94, 1.72, 0.66, 7.57)
      }
    }
    for (let y of [1.49, 8.21, 12.89]) b.box(R, pale, 0, y, -0.08, 84, 0.43, 3.45)
    for (let [i, z] of [-6, -29, -51, -71].entries()) {
      tower(d * 22.1, z, 3.99, i === 1 ? 29 : 19 + i, 12 + i * 3, i !== 2)
      obs.push([d * 22.1, z, 4.6])
      banner(d * 26.68, 7.6, z, 1.93, (d * pi) / 2, pennant)
    }
    // Inner skyline rises above the lower parapets.
    tower(d * 20.36, 3, 3.38, d > 0 ? 24.7 : 19.6, d > 0 ? 18.9 : 11.9)
    tower(d * 18.86, -18, 3.48, 28.1, 14.34, false)
    tower(d * 17.35, -44, 3.76, 32 + 4 * d, 16.6 + 3 * d)
    tower(d * 14.7, -63, 3.23, 28.1, 13.6)
    flush()
  }
  b.box(W, stone, 0, 7, -72.62, 46, 16, 3.19)
  for (let i = -12; i <= 12; i++) {
    b.box(W, stone, i * 1.86, 15.58, -73.17, 1, 1.36, 2.11)
    if (i % 3 === 0) needle(i * 1.86, 11.7, -74.05, 0.72, 8.3)
  }
  b.at(0, 0, -74.4, pi)
  for (let i = -5; i <= 5; i++) {
    b.at(i * 3.48, 0, -74.32, pi)
    windowSlot(3.43, 0, 0.83, 7.3, i % 2 === 0)
  }
  b.at()
  // A raised lantern and four corner spires straddle the nave roof.
  const cz = -39
  b.box(W, stone, 0, 30, cz, 18, 17, 18)
  for (let y of [24.1, 27.3, 33.7, 36.3, 38.5]) b.box(R, pale, 0, y, cz, 18.59, 0.35, 18.59)
  for (let j = 0; j < 4; j++) {
    b.at(0, 0, cz, (j * pi) / 2)
    for (let d of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        let x = d * (4.49 + i * 1.41)
        lantern(x, 31.5, 9.05, 0.63, 3.26, (j + i) % 3 ? 2 : 0)
        b.box(W, stone, x + 0.68, 30.21, 9.12, 0.25, 13, 0.36)
      }
      needle(d * 3.74, 31.1, 9.35, 0.62, 9.42)
      b.line(R, pale, [0, 37.96, 9.58], [d * 4.12, 33.11, 9.58], 0.21)
    }
    aureole(0, 31.93, 9.76, 2.94)
    for (let d of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const x = d * (4.56 + k * 1.36)
        arch(x, 29.77, 9.28, 0.54, 3.62, 0.077)
        arch(x, 34.76, 9.31, 0.53, 1.8, 0.072)
      }
      for (let i = 0; i < 12; i++)
        b.cyl(S, gold, d * (0.12 + i * 0.313), 38.71 - i * 0.372, 9.54, 0.02, 0.149, i % 3 ? 0.66 : 1.26, 6)
    }
    b.add(dial, 0xffe7b6, new T.PlaneGeometry(5.75, 5.75), 0, 31.93, 9.39)
    for (let i = 0; i < 4; i++) b.ring(R, i % 2 ? ash : pale, 0, 31.93, 9.47, 2.84 + i * 0.194, 0.123)
    for (let i = -5; i <= 5; i++) lantern(i * 1.42, 25.87, 9.16, 0.58, 1.72, (i + j) % 4 ? 1 : 0)
  }
  b.at()
  for (let d of [-1, 1])
    for (let f of [-1, 1]) {
      let x = d * 8.17,
        z = cz + f * 8.17
      b.cyl(W, stone, x, 30, z, 1.68, 1.82, 18, 12)
      needle(x, 37.4, z, 1.86, 12.1 + f * 2 + d)
      for (let j = 0; j < 8; j++) {
        b.at(x, 0, z, (j * pi) / 4)
        lantern(0, 39.57, 1.77, 0.47, 1.78, j % 3 ? 1 : 2)
      }
      b.at()
    }
  b.cyl(W, stone, 0, 40, cz, 6.5, 7.7, 5, 16)
  needle(0, 40.6, cz, 6.87, 24, 16)
  for (let i = 0; i < 16; i++) {
    b.at(0, 0, cz, (i * pi) / 8)
    for (let j of [-1, 1]) lantern(0.54 * j, 45.26, 6.59, 0.646, 4.06, (i + j) % 5 ? 2 : 0)
    b.box(W, ash, 1.19, 44.41, 6.56, 0.35, 8.4, 0.46)
    if (i % 2 === 0) needle(1.19, 47.6, 6.58, 0.43, 5.7)
    for (let j = 0; j < 2; j++) {
      let z = 5.82 - j * 2.01
      b.box(R, slate, 0, 52 + j * 4.74, z, 1.32, 1.65, 1.45)
      b.cyl(R, slate, 0, 53.52 + j * 4.74, z, 0.01, 1.02, 1.76, 6)
      lantern(0, 52 + j * 4.74, z + 0.75, 0.48, 1.25, i % 3 ? 2 : 0)
    }
  }
  b.at()
  flush()
  // A pair of open arcades and flying buttresses frame the high lantern.
  for (const d of [-1, 1]) {
    for (let tier of [0, 1]) {
      let y = 18.55 + tier * 7.73,
        z = -23.33 - tier * 7.4
      for (let j = 0; j < 4; j++) {
        const x = d * (8.45 + j * 2.87)
        if (j > 0) arch(x - d * 1.435, y, z, 1.416, 2.78, 0.182)
        b.box(W, stone, x, y + 2.52, z, 0.71, 6.86, 0.95)
        b.box(R, pale, x, y + 5.34, z, 0.87, 0.252, 1.25)
        needle(x, y + 5.78, z, 0.448, 3.82)
        if (j === 0) continue
        b.box(W, stone, x - d * 1.435, y + 5.74, z, 2.96, 1.26, 1.12)
        b.box(R, pale, x - d * 1.435, y + 6.46, z, 3.03, 0.26, 1.44)
        for (let k = 0; k < 4; k++)
          b.cyl(R, pale, x - d * (k * 0.59 + 0.58), y + 6.93, z, 0.084, 0.154, 0.89, 6)
        b.box(R, ash, x - d * 1.435, y + 7.38, z, 3, 0.19, 0.33)
      }
    }
    for (let j = 0; j < 3; j++) {
      const x = 16.95 + j * 0.63,
        z = -11.3 - j * 6.42
      b.cyl(W, stone, d * x, 16.54, z, 1.02, 1.31, 13.5, 8)
      needle(d * x, 22.56, z, 1.19, 8.61 - j)
      b.tube(
        R,
        pale,
        [
          [d * x, 15.2, z],
          [d * x, 20.29, z - 3.11],
          [d * (x - 0.6), 21.6, z - 7],
        ],
        0.51,
        12,
        6,
      )
      b.line(R, stone, [d * x, 20.37, z], [d * (x - 0.6), 23.32, z - 7], 0.324, 0.23)
    }
  }
  flush()
  // Causeway across the moat.
  // The bridge is supported by a succession of vaulted stone spans.
  b.box(W, stone, 0, 1.21, 37.5, 8.32, 0.34, 21.2)
  for (let j = 0; j < 6; j++) {
    const z = 27 + 4.2 * j
    b.box(W, stone, 0, 0.21, z, 8.51, 1.92, 0.96)
    for (let d of [-1, 1]) {
      b.cyl(W, stone, 4.12 * d, 0.38, z, 0.72, 0.91, 2.01, 8)
      b.cyl(R, pale, 4.12 * d, 1.34, z, 0.77, 0.83, 0.17, 8)
      if (j < 5) {
        const span = Array.from({ length: 15 }, (_, i) => [
          4.12 * d,
          1.04 * sin((i * pi) / 14),
          z + 2.1 - 1.77 * cos((i * pi) / 14),
        ])
        b.tube(R, pale, span, 0.237, 15, 6)
      }
    }
  }
  for (let i = 0; i < 24; i++) {
    const z = 27.44 + i * 0.875
    for (let j = -3; j <= 3; j++) {
      b.box(F, pick([stone, pale, 0xc7c2ac]), j * 1.17, 1.391 + rnd(-0.018, 0.018), z, 1.16, 0.195, 0.862)
    }
    for (let d of [-1, 1]) {
      const y = rnd(0.32, 0.49)
      b.box(W, stone, d * 4.01, 1.44 + y, z, 0.52, y * 2, 0.862)
      if (i % 6 === 2) {
        b.box(W, stone, d * 4.06, 0.81, z, 1.1, 3.5, 1.08)
        b.box(R, pale, d * 4.06, 2.63, z, 1.3, 0.25, 1.3)
        needle(d * 4.06, 2.75, z, 0.417, 2.13)
        b.cyl(M.glass, 0xffd696, d * 4.06, 3.12, z, 0.456, 0.456, 0.468, 8)
        for (let j = 0; j < 8; j++)
          b.cyl(
            S,
            dark,
            d * 4.06 + 0.457 * sin((j * pi) / 4),
            3.11,
            z + 0.457 * cos((j * pi) / 4),
            0.033,
            0.033,
            0.51,
            4,
          )
      } else b.box(R, pale, d * 4.01, 1.51 + 2 * y, z, 0.69, 0.151, 0.88)
    }
  }
  flush(land)
  // Two eroded gateposts frame the first view.
  for (let d of [-1, 1]) {
    b.at()
    for (let [x, z, k] of [
      [d * 6.21, 61.38, 1],
      [d * 6.98, 50.12, 0.56],
      [d * 5.62, 22.14, 0.63],
    ]) {
      const y = floor(z, x)
      b.at(x, y, z)
      b.box(C, stone, 0, 0.23, 0, 1.82, 0.54, 1.86)
      for (let j = 0; j < 6 * k; j++)
        b.box(W, pick([ash, stone]), 0, 0.78 + j * 0.646, 0, 1.31, 0.645, 1.36, [0, rnd(-0.027, 0.03), 0])
      for (let yy of [0.55, 2.09 * k, 3.91 * k]) b.box(R, pale, 0, yy, 0, 1.53, 0.174, 1.61)
      needle(0, 4.23 * k, 0, 0.87 * k, 3.67 * k)
      obs.push([x, z, 0.84])
    }
    b.at()
    b.line(S, gold, [d * 6.48, 6.63, 61.92], [d * 4.09, 6.63, 61.92], 0.052)
    banner(d * 5.26, 2.8, 61.92, 0.799, 0, pennant)
  }
  flush(land)
  // Ruined abbey in the west and a roofless gallery on the east road.
  for (let [x, z, yaw] of [
    [-36, 56, -1.02],
    [-39, -18, 1.57],
    [39, -3, -1.57],
    [17, -85, 0],
    [37, 61, -0.65],
  ]) {
    let y = floor(z, x)
    b.at(x, y, z, yaw)
    for (let i = -2; i <= 2; i++) {
      let h = rnd(3.3, 6.43)
      b.cyl(W, stone, i * 4, h / 2 - 1, 0, 0.52, 0.74, h + 2, 8)
      b.cyl(R, pale, i * 4, h, 0, 0.75, 0.75, 0.23, 8)
      if (i < 2) arch(i * 4 + 2, -0.74, 0, 2, 3.94, 0.32)
      obs.push([x + i * 4 * cos(yaw), z - i * 4 * sin(yaw), 0.72])
    }
  }
  flush(land)
  highlands(land, scene, M, obs)
  hamlet(land, M, glassM, obs)
  const spin = marches(land, M, obs, glassM)
  const animateFrontier = frontier(land, M, obs, glassM, pennant, banner)
  woodland(land, M, obs)
  return {
    gate,
    land,
    update(t, dt, game) {
      spin(t)
      animateFrontier(t, game.s, game.vessels)
      gate.position.y = 0.13 + game.gateLift * 7.5
      land.visible =
        cam.position.z > -35 || abs(cam.position.x) > 19 || cam.position.z < -70 || cam.position.y > 11
    },
  }
}
