import { rooms } from './rooms.js'
import { roadDistance } from './paths.js'
import * as T from 'three'
import { Batch, grid, lathe, rnd, pick, pi, tau, sin, cos, abs, clamp, min, max, mix } from './mesh.js'
import { hillside, trail, floor } from './land.js'

export function highlands(land, scene, M, obs) {
  const b = new Batch()
  function patch(x0, x1, z0, z1, detail) {
    const g = grid(Math.ceil((x1 - x0) * detail), Math.ceil((z1 - z0) * detail), (u, v) => {
      const x = mix(x0, x1, u),
        z = mix(z1, z0, v)
      return [x, hillside(x, z) - 0.015, z]
    })
    b.add(M.earth, 0xffffff, g)
    b.finish(land, false, 32)
  }
  // The four patches share exact coordinates and sample spacing at seams.
  patch(-82, 82, 14, 124, 2)
  patch(-82, -23, -74, 14, 2)
  patch(23, 82, -74, 14, 2)
  patch(-82, 82, -124, -74, 2)
  patch(-116, -82, -124, 124, 2)
  patch(82, 116, -124, 124, 2)
  patch(-116, 116, -168, -124, 2)
  patch(-116, 116, 124, 168, 2)
  // Cragged silhouette, with separate profiles for each layer of the mountains.
  const horizon = new Batch()
  for (let i = 0; i < 3; i++) {
    const g = grid(
      740,
      21,
      (u, v) => {
        let a = tau * u,
          x = sin(a) * (0.97 + i * 0.043),
          z = cos(a)
        let range = 1 / max(abs(x) / (143 + i * 18), abs(z) / (191 + i * 14))
        let r = range - 18 * (1 - v) + rnd(-0.49, 0.49) + 4.06 * sin(a * 15.0)
        let ridges =
          7.6 * sin(a * 12 + 4 * i) + 4.76 * cos(a * 23) + 8.7 * sin(a * 7 + i) + 3.65 * cos(67 * a)
        let y = -7 + (18 + 11 * i + ridges) * v + (cos(a * 135) * 1.65 + rnd(-0.94, 0.99)) * v
        return [x * r, y - 104 * clamp((z * r - 154) / 14), z * r]
      },
      true,
    )
    horizon.add(M.cliff, pick([0x7a8184, 0x96a0ad]), g)
  }
  horizon.finish(scene, false, 54)
  function crag(x, y, z, w, h) {
    // Keep the silhouette rocks out of the entrance and camera corridors.
    // Preserve the procedural stream used to place the rest of the valley.
    if (
      w > 0.29 &&
      rooms.some(
        (r) => Math.hypot(x - r.dx - sin(r.yaw) * 1.65, z - r.dz - cos(r.yaw) * 1.65) < w * 1.32 + 2.93,
      )
    ) {
      w *= 0.12
      h *= 0.08
    }
    const n = 8
    const a = Array.from({ length: n }, () => rnd(0.72, 1.23))
    let shear = rnd(-0.39, 0.36)
    const g = lathe(
      [
        [-0.55, 1],
        [0.07, 1],
        [0.73, 0.83],
        [0.96, 0.55],
        [1, 0.001],
      ],
      n,
      ([px, py, pz], th, t, i) => {
        let f = a[Math.round((th * n) / tau) % n]
        return [px * f + shear * t, py + f * 0.211, pz * f]
      },
    ).toNonIndexed()
    g.computeVertexNormals()
    b.add(M.cliff, pick([0x9d9681, 0xcecabd, 0xbfc7c8, 0x727979]), g, x, y, z, w, h, w * rnd(0.6, 1.25), [
      rnd(-0.29, 0.29),
      rnd(0, pi),
      rnd(-0.31, 0.31),
    ])
  }
  for (let side of [-1, 1]) {
    for (let z = -165; z <= 165; z += 3.8) {
      const x = rnd(113.6, 115.6) * side
      crag(x, hillside(x, z) - 2, z, rnd(3.4, 4.62), rnd(6.4, 16.1))
    }
    for (let x = -112; x <= 112; x += 3.62) {
      const z = side * rnd(165.58, 167.2)
      crag(x, hillside(x, z) - (side > 0 && abs(x) < 87 ? 31 : 2), z, rnd(3.32, 4.36), rnd(6.4, 14.5))
    }
    for (let z = -69; z < 10; z += 0.98) crag(side * 24.1, 0.1, z, rnd(0.39, 2.49), rnd(1, 4.1))
    for (let j = 0; j < 38; j++) {
      let x = side * rnd(7, 26),
        z = rnd(17, 24)
      if (abs(x + 14) < 3) continue
      crag(x, floor(z, x) - 0.31, z, rnd(0.4, 1.5), rnd(0.2, 1.6))
    }
  }
  for (let j = 0; j < 9; j++) {
    let x = -21 + sin(j * 0.76) * 0.33,
      z = 27 + j * 2.59
    crag(x, -0.32, z, 1.17, 0.62)
  }
  b.finish(land, true, 34)
  for (let j = 0; j < 1150; j++) {
    let x = rnd(-45, 45),
      z = rnd(14.6, 86)
    if (z < 48 && z > 27 && abs(x) < 5) continue
    let size = rnd(0.062, 0.54) * (abs(x - trail(z)) < 2 ? 0.19 : 1)
    crag(x, hillside(x, z), z, size, size * rnd(0.16, 0.82))
  }
  b.finish(land, false, 32)
  // Clumps share indexed buffers. Their tip weights animate in the wind shader.
  const color = new T.Color()
  function leaf(m, x, y, z, a, w, h, lean, tint, tree = false) {
    const data = b.data(m),
      i = data.p.length / 3,
      c = cos(a),
      s = sin(a)
    const dx = w * c,
      dz = w * s,
      l = -s * lean,
      k = c * lean
    const root = tree ? 0 : w * 0.47
    data.p.push(
      x - root * c,
      y,
      z - root * s,
      x + root * c,
      y,
      z + root * s,
      x + dx + l * 0.33,
      y + h * 0.55,
      z + dz + k * 0.33,
      x - dx + l * 0.33,
      y + h * 0.55,
      z - dz + k * 0.33,
      x + l,
      y + h,
      z + k,
    )
    data.uv.push(0, 0, 1, 0, 1, 0.39, 0, 0.39, 0.5, tree ? 0.47 : 1)
    data.i.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 3, i + 2, i + 4)
    color.set(tint)
    for (let p = 0; p < 5; p++) {
      let f = (p < 2 ? 0.21 : p === 4 ? 1.2 : 0.78) * (tree ? 1.09 : 1)
      data.n.push(-s * 0.74, 0.66, c * 0.74)
      data.c.push(f * color.r, f * color.g, f * color.b)
    }
  }
  const herbs = [0xb49a4c, 0x958550, 0x797a3d, 0x7a7334, 0x555d34, 0x7d7233, 0xab9544]
  function turf(x, z, density) {
    let y = hillside(x, z)
    if (y < -0.1 || (abs(x) < 4.63 && z > 26 && z < 49) || (abs(x + 21) < 2 && abs(z - 37) < 12)) return
    let k = clamp((abs(x - trail(z)) - 1.29 + 0.3 * sin(z * 2.4)) * 0.61)
    if (z < 11) k = clamp((abs(abs(x) - 32 - 1.6 * sin(z * 0.172)) - 1.1) * 0.6)
    if (k < 0.1) return
    let h = rnd(0.16, 0.62) * k
    const tint = pick(herbs)
    for (let j = 0; j < density; j++) {
      let u = x + rnd(-0.62, 0.62),
        v = z + rnd(-0.62, 0.62),
        alt = hillside(u, v),
        a = rnd(0, tau),
        t = rnd(0.45, 1.22) * h
      leaf(M.reeds, u, alt - 0.042, v, a, rnd(0.005, 0.014), t, t * rnd(0.21, 0.88), tint)
      if (j === 1 && density > 12) {
        let hue = pick([0xebba36, 0xffda6c, 0xf6e7c0, 0xf0b04b])
        for (let ii = 0; ii < 5; ii++)
          leaf(M.reeds, u, alt + t * 0.71, v, (ii * tau) / 5, 0.019, 0.042, 0.059, hue)
      }
    }
  }
  for (let i = 0; i < 4500; i++) turf(rnd(-47, 47), rnd(16, 87), 11)
  for (let i = 0; i < 1850; i++) turf(rnd(-10, 10), rnd(49, 75), 24)
  b.finish(land, false, 32)
  for (let d of [-1, 1]) {
    for (let i = 0; i < 1541; i++) turf(d * rnd(24, 48), rnd(-89, 15), 11)
    b.finish(land, false, 32)
  }
  // Twisted trunks and sprays of autumn foliage.
  const bark = 0x6c5842
  function tree(x, z, h, rich) {
    // Keep the shoulders of every marked trail clear in both directions.
    if (!rich && roadDistance(x, z) < 2.34) {
      findVerge: for (let radius = 0.46; radius < 6; radius += 0.46) {
        for (let j = 0; j < 14; j++) {
          const u = x + radius * cos((tau * j) / 14),
            v = z + radius * sin((tau * j) / 14)
          if (
            roadDistance(u, v) < 2.34 ||
            hillside(u, v) < 0.07 ||
            obs.some(([a, b, k]) => (a - u) ** 2 + (b - v) ** 2 < (k + 1.1) ** 2)
          )
            continue
          x = u
          z = v
          break findVerge
        }
      }
    }
    let y = hillside(x, z)
    let amber = pick([
      [0xe0a530, 0xffc94b, 0xc37617, 0x9d621b],
      [0xb05218, 0xcd721d, 0xf2a432, 0x985322],
      [0x62632c, 0x969638, 0xb6a338, 0xd68e27],
    ])
    obs.push([x, z, h * 0.052])
    const branch = (p, axis, len, width, depth) => {
      let end = p.map((v, i) => v + axis[i] * len)
      b.line(M.branch, bark, p, end, width, width * 0.64, depth > 2 ? 8 : 5)
      if (depth > 1) b.ball(M.branch, bark, ...end, width * 0.69)
      if (depth > 0) {
        for (let i = 0; i < (depth === 3 ? 4 : 2); i++) {
          const a = rnd(0, tau),
            f = rnd(0.46, 0.99)
          const next = new T.Vector3(
            axis[0] * 0.61 + cos(a) * f,
            axis[1] * 0.6 + rnd(0.047, 0.49),
            axis[2] * 0.66 + sin(a) * f,
          )
            .normalize()
            .toArray()
          branch(end, next, len * rnd(0.58, 0.876), width * (i ? 0.54 : 0.71), depth - 1)
        }
      } else {
        const size = h * 0.135
        for (let j = 0; j < (rich ? 95 : 36); j++) {
          const a = rnd(0, tau),
            r = rnd(0.06, 1) * size,
            ang = rnd(0, tau)
          leaf(
            M.foliage,
            end[0] + cos(a) * r,
            end[1] + rnd(-0.61, 0.48) * size,
            end[2] + sin(a) * r,
            ang,
            rnd(0.028, 0.116) * size,
            rnd(-0.21, 0.32) * size,
            rnd(0.04, 0.287) * size,
            pick(amber),
            true,
          )
        }
      }
    }
    branch([x, y - 0.3, z], [0.052, 1, -0.058], h * 0.322, h * 0.057, rich ? 5 : 4)
    for (let j = 0; j < 8; j++)
      b.line(
        M.branch,
        bark,
        [x, y + 0.12 * h, z],
        [x + h * 0.14 * sin(j), y - 0.12, z + h * 0.14 * cos(j)],
        h * 0.033,
        0.044,
      )
  }
  for (let d of [-1, 1]) {
    tree(d * (d < 0 ? 10.22 : 10.35), d < 0 ? 61 : 59.4, d < 0 ? 9.2 : 7.05, true)
    tree(d * 11, 52, 6.8, true)
    for (let i = 0; i < 23; i++) {
      let x = d * rnd(14, 46),
        z = rnd(50, 85)
      tree(x, z, rnd(4.61, 10.72), false)
    }
    b.finish(land, true, 34)
    for (let i = 0; i < 21; i++) tree(d * rnd(36.5, 39.1), rnd(-90, 40), rnd(4, 12), false)
    b.finish(land, true, 34)
  }

  // Irregular scree and reeds break up the waterline on both shores.
  for (let i = 0; i < 585; i++) {
    const x = rnd(-32, 32),
      z = i % 2 ? rnd(25.1, 29.8) : rnd(45.3, 50.34)
    if (abs(x) < 5.28 || abs(x + 21) < 2) continue
    const y = hillside(x, z)
    let r = rnd(0.28, 1.45)
    if (y > -0.88 && y < 2.1) crag(x, y - r * 0.37, z, r, r * rnd(0.35, 0.84))
    if (y < 1.47 && y > -0.44)
      for (let j = 0; j < 25; j++) {
        const u = x + rnd(-0.43, 0.43),
          v = z + rnd(-0.36, 0.36)
        leaf(
          M.reeds,
          u,
          hillside(u, v) - 0.06,
          v,
          rnd(0, tau),
          0.019,
          rnd(0.56, 1.43),
          rnd(0.18, 0.57),
          pick(herbs),
        )
      }
  }
  for (let i = 0; i < 840; i++) turf(rnd(-44, 44), rnd(-90, -75), 10)
  b.finish(land, false, 32)
  // Extend alpine scree and hand-shaped grasses all the way to the tree line.
  for (let i = 0; i < 11200; i++) {
    const x = rnd(-73, 73),
      z = rnd(-114, 114)
    if ((abs(x) < 46 && z > -89 && z < 86) || (abs(x) < 10.6 && abs(z) > 90)) continue
    const y = hillside(x, z)
    const dry = y > -0.01
    const verge = roadDistance(x, z)
    if (i % 4 === 0 || !dry || abs(x) > 69 || abs(z) > 111) {
      const size = rnd(0.08, 0.64) * (verge < 1.6 ? 0.14 : abs(x) > 69 || abs(z) > 111 ? 2.1 : 1)
      crag(x, y - size * 0.24, z, size, rnd(0.35, 1.4) * size)
    }
    if (z > -95 && verge > 1.6 && dry) turf(x, z, 10)
    if (!dry && x < -44 && y > -0.25)
      for (let j = 0; j < 12; j++)
        leaf(
          M.reeds,
          x + rnd(-0.21, 0.21),
          y - 0.06,
          z + rnd(-0.21, 0.21),
          rnd(0, tau),
          0.023,
          rnd(0.53, 1.4),
          rnd(0.11, 0.54),
          pick(herbs),
        )
  }
  b.finish(land, false, 24)
}
