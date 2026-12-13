import { Batch, pi, tau, sin, cos, abs } from './mesh.js'
import { rooms, register, resolveDoors, rail, back, WALK } from './rooms.js'
import { floor } from './land.js'
import { roadDistance, flames, shrines } from './paths.js'

// The same door proportions are used on both sides of a threshold.
export function portal(b, M, small = false, lit = true) {
  const { rock: R, branch: T, steel: S, glass: G } = M
  const stone = 0xb2a28e,
    iron = 0x332a29,
    brass = 0xd1a65e
  const r = small ? 0.79 : 1.204,
    h = small ? 2.01 : 2.43
  for (let k = -7; k <= 7; k++) {
    const x = (k * r) / 7.47,
      y = h + Math.sqrt(Math.max(0, r * r - x * x))
    b.box(T, k % 2 ? 0x583322 : 0x714329, x, y / 2, 0, r * 0.132, y, 0.22)
  }
  for (let side of [-1, 1]) {
    for (let y of [0.4, 1.12, 2.01]) {
      b.box(S, iron, side * r * 0.56, y, 0.151, r * 0.82, 0.127, 0.09)
      for (let u of [0.31, 0.69]) b.ball(S, brass, side * r * u, y, 0.203, 0.035)
    }
    b.box(S, iron, side * r * 0.056, h / 2, 0.139, 0.094, h, 0.062)
    b.ring(S, brass, side * r * 0.243, 1.16, 0.239, 0.118, 0.025, null, 14)
    for (let j = 0; j < 6; j++)
      b.box(
        R,
        j % 2 ? stone : 0x928671,
        side * (r + 0.15),
        (h * (j + 0.5)) / 6,
        0,
        0.31,
        h / 6 - 0.017,
        0.46,
      )
  }
  for (let i = 0; i < 17; i++) {
    let a = ((i + 0.5) * pi) / 17
    b.box(
      R,
      i === 8 ? 0xe0c595 : stone,
      (r + 0.15) * cos(a),
      h + (r + 0.15) * sin(a),
      0,
      0.32,
      (r + 0.12) * 0.177,
      0.48,
      [0, 0, a],
    )
  }
  b.box(S, brass, 0, h + 0.04, 0.18, 0.52, 0.52, 0.14, [0, 0, pi / 4])
  b.box(lit ? G : S, lit ? 0xffcf68 : iron, 0, h + 0.04, 0.26, 0.314, 0.314, 0.066, [0, 0, pi / 4])
  b.box(R, stone, 0, -0.113, 0.07, 2 * r + 0.53, 0.27, 0.94)
}

export function settleTowers(scene, M, obs, heights) {
  const b = new Batch(),
    { wall: W, rock: R, steel: S, glass: G, roof: L } = M
  const places = []
  // Fit the formerly distant towers onto accessible ridges. Keep the existing
  // road splines, quest sites and large trees free, including door approaches.
  for (let side of [-1, 1]) {
    for (let z = -129; z < 137; z += 22) places.push([side * 95, z, (-side * pi) / 2])
    for (let x = -73; x < 80; x += 23)
      if (abs(x) > 19) places.push([x, side > 0 ? 131 : -145, side > 0 ? pi : 0])
  }
  let n = 0
  for (let k = 0; k < places.length && n < heights.length; k++) {
    const [cx, cz, yaw] = places[(k * 13) % places.length]
    for (let j = 0; j < 48; j++) {
      const x = cx + 3.9 * sin(j * 2.23),
        z = cz + 5.8 * cos(j * 3.45)
      const px = x + sin(yaw) * 5.77,
        pz = z + cos(yaw) * 5.77
      if (
        roadDistance(x, z) < 7 ||
        Math.abs(floor(z, x) - floor(pz, px)) > 2.25 ||
        [...flames, ...shrines].some((f) => Math.hypot(f.x - x, f.z - z) < 11) ||
        obs.some(
          ([u, v, r]) => Math.hypot(u - x, v - z) < r + 4.14 || Math.hypot(u - px, v - pz) < r + 1.55,
        )
      )
        continue
      const h = heights[n] * 0.74,
        y = floor(z, x)
      b.at(x, y, z, yaw)
      b.cyl(W, 0xa39686, 0, h / 2 - 2, 0, 3.34, 3.99, h + 4, 16)
      for (let a of [h * 0.34, h * 0.71, h - 0.37, h]) b.cyl(R, 0xc3ae92, 0, a, 0, 3.74, 3.82, 0.32, 16)
      b.cyl(L, 0x676675, 0, h + 5.05, 0, 0.01, 3.87, 10.5, 16)
      for (let i = 0; i < 12; i++) {
        b.at(x, y, z, (i * tau) / 12)
        b.line(S, 0xab8051, [0, h, 3.81], [0, h + 10.38, 0], 0.081, 0.014)
        b.box(R, 0x2b2127, 0, h * 0.833, 3.41, 0.88, 1.99, 0.16)
        b.box(G, 0xffbc61, 0, h * 0.833, 3.52, 0.47, 1.62, 0.03)
        b.box(S, 0x352922, 0, h * 0.833, 3.56, 0.047, 1.65, 0.046)
      }
      obs.push([x, z, 3.83])
      register(
        'march' + n,
        [
          'Frost',
          'Amber',
          'Silver',
          'Gloam',
          'Cedar',
          'Pearl',
          'Copper',
          'Mourning',
          'Iron',
          'Thorn',
          'Crimson',
          'Ivy',
          'Laurel',
          'Star',
          'Onyx',
          'Flint',
          'Sun',
          'Juniper',
          'Opal',
          'Birch',
          'Pine',
          'Ash',
        ][n] + ' Watch',
        x + 3.81 * sin(yaw),
        z + 3.81 * cos(yaw),
        yaw,
        ['archive', 'forge', 'observatory', 'vault', 'banquet', 'chapel'][n % 6],
        'watch',
      )
      n++
      break
    }
  }
  if (n !== heights.length) throw Error('Unplaced watchtowers ' + n + '/' + heights.length)
  b.finish(scene, true, 28)
}

function battlements(b, M) {
  const { wall: W, rock: R, paving: F, steel: S, glass: G } = M
  const stone = 0xaaa394,
    edge = 0xd3c8b4
  function run(x, z, yaw, length) {
    b.at(x, WALK, z, yaw)
    const count = Math.ceil(length / 1.69),
      step = length / count
    b.box(W, stone, 0, -0.621, 0, length, 1.06, 4.21)
    b.box(R, edge, 0, -0.189, 0, length, 0.29, 4.36)
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * step - length * 0.5
      for (let j of [-1, 0, 1])
        b.box(F, (i + j) % 3 ? stone : edge, u, -0.071, j * 1.32, step - 0.016, 0.142, 1.31)
      for (const d of [-1, 1]) {
        // Leave the inside edge open at the north bridge and all twenty portals.
        // The model's local x axis points toward decreasing world z.
        if (yaw && d === -Math.sign(x)) {
          const along = z - u
          if (
            Math.abs(along - back) < 2.54 ||
            rooms.some((r) => r.walk?.x === x && Math.abs(r.walk.z - along) < 1.45)
          )
            continue
        }
        b.box(W, stone, u, 0.34, 1.99 * d, step, 0.7, 0.41)
        b.box(R, edge, u, 0.72, 1.99 * d, step, 0.097, 0.47)
        b.box(W, stone, u, 1.01, 1.99 * d, 0.81, 0.51, 0.42)
        b.box(R, edge, u, 1.29, 1.99 * d, 0.89, 0.11, 0.51)
        if (i % 6 === 1) {
          b.cyl(S, 0x82623a, u, 1.52, 1.99 * d, 0.13, 0.18, 0.41, 8)
          b.cyl(G, 0xffbf70, u, 1.91, 1.99 * d, 0.127, 0.177, 0.44, 8)
          b.cyl(S, 0x9a6a33, u, 2.28, 1.99 * d, 0, 0.241, 0.33, 8)
        }
      }
    }
  }
  // Short cantilevered galleries bridge the gaps between round towers.
  for (let d of [-1, 1]) {
    run(rail * d, (-80 + 16.65) / 2, pi / 2, 96.65)
    b.at(rail * d, WALK, 0)
    for (let z = 15; z > -80; z -= 3.71) {
      b.line(R, stone, [0, -0.9, z], [-5.58 * d, -5.1, z], 0.39, 0.81)
      b.box(W, stone, -3.26 * d, -1.73, z, 5.36, 1.35, 0.81)
    }
    b.box(W, stone, 0, 0.49, 16.68, 4, 0.98, 0.42)
  }
  run(0, back, 0, rail * 2 - 4.18)
  b.at(0, WALK, back)
  for (let x = -27; x <= 27; x += 3.16) b.line(R, stone, [x, -0.72, 0], [x, -6.8, 6.5], 0.39, 0.91)
}
export function entrances(scene, M, obs) {
  resolveDoors(obs)
  const b = new Batch()
  battlements(b, M)
  for (const r of rooms) {
    const { dx: x, dz: z, yaw: a } = r
    let y = floor(z, x)
    if (!r.existing) {
      b.at(x, y, z, a)
      portal(b, M)
      b.box(M.wall, 0x655951, 0, 1.18, -0.48, 3.02, 4.72, 0.82)
      b.box(M.rock, 0x817868, 0, 3.71, -0.32, 3.3, 0.31, 1.38)
      for (let i = 0; i < 2; i++)
        b.box(M.rock, 0xb4a186, 0, -0.26 - 0.16 * i, 0.64 + 0.31 * i, 3.16, 0.49, 0.54)
    }
    b.at(x, y, z, a)
    if (r.existing) {
      b.box(M.steel, 0xe1ae61, 0, 2.12, 0.154, 0.43, 0.43, 0.08, [0, 0, pi / 4])
      b.box(M.glass, 0xffd375, 0, 2.12, 0.209, 0.25, 0.25, 0.08, [0, 0, pi / 4])
    }
    if (r.walk) {
      const d = Math.sign(r.walk.x)
      b.at(d * (rail - 1.73), WALK, r.walk.z, (d * pi) / 2)
      portal(b, M, true)
      b.box(M.wall, 0x877b68, 0, 1.43, -1.77, 2.71, 3.31, 3.31)
      b.box(M.rock, 0xbcb6a8, 0, 3.25, -1.61, 2.94, 0.24, 3.52)
    }
  }
  b.finish(scene, true, 22)
}
