import { houseDoor } from './rooms.js'
import { Batch, cos, sin, rnd, pick, pi, lathe, grid } from './mesh.js'
import { floor } from './land.js'

// The houses of the watch, with steep slate gables. Each facade
// uses local coordinates, including the volumes used for movement and camera.
export function hamlet(parent, M, glass, obs) {
  const b = new Batch(),
    { wall: W, rock: R, plain: P, steel: S, branch: T } = M
  const wood = 0x593f2b,
    mortar = 0xc1b8a4,
    slate = 0x474854
  function mullions(x, y, z, w, h, lit) {
    b.box(T, wood, x, y, z, 1.14 * w, h + 0.18, 0.19)
    b.box(lit ? glass : P, lit ? 0xffe6ba : 0x201715, x, y, z + 0.1, w, h, 0.07)
    for (let i of [-1, 1]) b.box(T, wood, x + w * i * 0.215, y, z + 0.17, 0.047, h, 0.066)
    b.box(T, wood, x, y, z + 0.17, w, 0.087, 0.056)
    b.box(R, mortar, x, y - h / 2, z + 0.11, w + 0.43, 0.13, 0.48)
  }
  let home = 0
  function house(x, z, a, k) {
    houseDoor(home++, x, z, a, k)
    const y = floor(z, x)
    b.at(x, y, z, a, k)
    const c = pick([0xa49e93, 0xb7a586, 0xa39d82])
    b.box(W, c, 0, 1.33, 0, 6.2, 6.3, 5.3)
    b.box(R, mortar, 0, -0.51, 0, 6.53, 2.12, 5.59)
    b.box(T, wood, 0, 3.01, 0, 6.42, 0.23, 5.63)
    b.box(T, wood, 0, 4.46, 0, 6.56, 0.24, 5.71)
    for (let d of [-1, 1]) {
      const face = grid(1, 1, (u, v) => [(u - 0.5) * 6.2 * (1 - v), 4.42 + v * 3.94, 2.65 * d])
      b.add(W, mortar, face)
      const ang = d * 0.917
      b.box(R, slate, d * 1.74, 6.29, 0, 5.7, 0.34, 6.47, [0, 0, -ang])
      for (let j = 0; j < 16; j++) {
        const v = j / 15
        b.box(
          R,
          pick([0x4f5163, 0x686b77, 0x626375]),
          d * (v * 3.45 + 0.133),
          8.63 - v * 4.49,
          0,
          0.45,
          0.12,
          6.49,
          [0, 0, -ang],
        )
      }
      for (let f of [-1, 1]) {
        b.box(T, wood, 1.72 * d, 6.29, 3.15 * f, 5.72, 0.24, 0.23, [0, 0, -ang])
        b.box(T, wood, 2.99 * d, 2.2, 2.59 * f, 0.39, 4.9, 0.35)
        b.box(T, wood, 1.27 * d, 2.29, 2.66 * f, 0.17, 4.47, 0.17)
      }
      b.box(T, wood, 0, 6.2, d * 2.64, 0.21, 3.57, 0.23)
      mullions(d * 0.7, 5.65, d * 2.67, 0.79, 1.41, d > 0)
      mullions(d * 2.07, 1.89, 2.68, 1.04, 1.46, rnd() > 0.35)
      for (let i = -1; i <= 1; i++) mullions(i * 1.89, 3.81, 2.693, 1.11, 0.92, rnd() > 0.35)
      b.at(x, y, z, a + (d * pi) / 2, k)
      for (let j of [-1.43, 1.43]) mullions(j, 1.86, 3.11, 1.26, 1.43, rnd() > 0.47)
      b.at(x, y, z, a, k)
    }
    b.cyl(T, wood, 0, 8.62, 0, 0.155, 0.155, 6.55, 8, [pi / 2, 0, 0])
    b.box(W, mortar, 1.43, 7.3, -0.86, 0.92, 3.55, 1.1)
    b.box(R, slate, 1.43, 9.19, -0.86, 1.13, 0.29, 1.31)
    for (let i = -4; i <= 4; i++) b.box(T, i % 2 ? wood : 0x45352b, i * 0.164, 1.28, 2.75, 0.16, 2.59, 0.12)
    for (let j of [0.46, 1.99]) b.box(S, 0x302822, 0, j, 2.87, 1.38, 0.098, 0.07)
    b.ring(S, 0xb48659, 0.49, 1.14, 2.89, 0.091, 0.024)
    for (let j = 0; j < 3; j++) b.box(W, c, 0, -0.15 * j, 2.97 + 0.28 * j, 2.21, 0.32, 0.44)
    for (let u of [-1.92, 0, 1.92])
      for (let v of [-1.42, 1.42])
        obs.push([x + (u * cos(a) + v * sin(a)) * k, z + (v * cos(a) - u * sin(a)) * k, k * 1.49])
  }
  for (const side of [-1, 1]) {
    for (const [i, z] of (side < 0
      ? [-76, -57, -46, -34, 4, 13]
      : [-74, -64, -43, -32, -23, 12, 21, 52]
    ).entries()) {
      house(side * (i % 2 ? 42.6 : 41.53), z, (-side * pi) / 2 + rnd(-0.21, 0.21), rnd(0.91, 1.24))
    }
    for (let j = 0; j < 4; j++) house(side * (13 + 9.31 * j), 82.2, pi + rnd(-0.13, 0.13), rnd(0.89, 1.18))
  }
  b.finish(parent)
  // A roofless memorial garden guards the northern signet.
  for (let j = 0; j < 39; j++) {
    let x = rnd(-25, 23),
      z = rnd(-89, -86)
    if (Math.abs(x) < 2.22) x += x > 0 ? 2.95 : -9.86
    const k = rnd(0.51, 1.08)
    b.at(x, floor(z, x) - 0.23, z, rnd(-0.63, 0.61), k)
    b.box(R, mortar, 0, 0.19, 0, 1.14, 0.46, 0.72)
    b.box(R, 0x96948e, 0, 1, 0, 0.88, 1.3, 0.34)
    b.cyl(R, 0x96948e, 0, 1.63, 0, 0.44, 0.44, 0.34, 12, [pi / 2, 0, 0])
    b.ring(S, 0x8c7238, 0, 1.45, 0.19, 0.24, 0.029, null, 12)
    for (let i = 0; i < 4; i++) b.box(P, 0x302b24, 0, 0.73 + 0.092 * i, 0.176, 0.52 - 0.03 * i, 0.038, 0.02)
    obs.push([x, z, k * 0.38])
  }
  for (let i = 0; i < 5; i++) {
    const x = -6,
      z = -85.04
    b.at(x, floor(z, x), z)
    if (!i) {
      b.box(W, mortar, 0, 0.23, 0, 3.7, 0.75, 2.54)
      b.add(
        R,
        mortar,
        lathe(
          [
            [0, 1.33],
            [0.96, 1.01],
            [1.06, 1.18],
            [1.32, 1.18],
            [1.46, 0.76],
            [4.09, 0.51],
            [4.28, 0.79],
            [4.45, 0.77],
            [6.84, 0],
          ],
          8,
        ),
      )
      b.ring(S, 0xd4ad64, 0, 4.68, 0.02, 1.31, 0.106)
      for (let j = 0; j < 16; j++) {
        let a = (j * pi) / 8
        b.line(
          S,
          0xd4ad64,
          [sin(a) * 1.28, 4.68 + cos(a) * 1.28, 0.02],
          [sin(a) * 1.87, 4.68 + cos(a) * 1.87, 0.02],
          0.079,
          0.003,
        )
      }
      obs.push([x, z, 1.56])
    } else {
      const dx = (i % 2 ? 1 : -1) * (i > 2 ? 3.25 : 1.98)
      b.cyl(W, mortar, dx, 1.37, 0, 0.28, 0.46, 3.3, 8)
      b.cyl(S, 0xe3c977, dx, 3.14, 0, 0.52, 0.27, 0.42)
      b.cyl(M.glass, 0xffda99, dx, 3.62, 0, 0.246, 0.23, 0.59, 8)
      b.cyl(S, 0x685139, dx, 4.22, 0, 0.008, 0.49, 0.7, 8)
      obs.push([x + dx, z, 0.39])
    }
  }
  b.finish(parent)
}
