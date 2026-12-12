import * as T from 'three'
import { Batch, lathe, grid, rnd, pick, cos, sin, tau, pi, abs, max } from './mesh.js'

export function seraph(b, M, dir) {
  const R = M.rock,
    P = M.plain,
    S = M.steel,
    C = 0xc3bfb3,
    D = 0x747b7b,
    H = 0xe2dcca,
    G = 0xb09c6d
  // Fan of carved pinions on either side of the mantle
  for (let d of [-1, 1]) {
    b.tube(
      R,
      D,
      [
        [d * 0.5, 3.23, -0.19],
        [d * 1.1, 4.13, -0.48],
        [d * 1.84, 4.2, -0.6],
        [d * 2.74, 5.15, -0.62],
      ],
      0.23,
      15,
      8,
    )
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 14; i++) {
        let u = i / 13,
          sz = 1 - 0.253 * k
        let sx = 0.56 + 0.69 * u,
          sy = 2.28 + u * 1.74,
          ex = 0.83 + 1.06 * sin(pi * u) + 1.54 * u,
          ey = -1.67 + 3.64 * u
        const feather = lathe(
          Array.from({ length: 9 }, (_, j) => {
            let t = j / 8
            let r = 0.375 * powSin(t) * sz
            return [
              sy + sz * (ey * t - 0.43 * sin(pi * t)),
              r,
              0.255 * powSin(t),
              d * (sx + sz * ex * t ** 0.76),
              -0.44 + 0.17 * k - 0.38 * t * t + (0.089 * i) / 14,
            ]
          }),
          8,
          ([x, y, z], a) => [x, y, z + 0.074 * max(0, cos(a)) ** 6],
        )
        b.add(R, pick([C, C, D, 0x9ea6a4]), feather)
      }
  }
  function powSin(t) {
    return max(0, sin(pi * t)) ** 0.68
  }
  // Travelling folds, split overskirt and shadow beneath the cowl
  const drape = (profile, scale) =>
    lathe(profile, 80, ([x, y, z], a, v) => {
      const f = scale * (sin(a * 14 + v * 2) + 0.51 * sin(a * 24 - v * 3) + 0.25 * cos(a * 7))
      return [x + f * sin(a), y, z + f * cos(a)]
    })
  b.add(
    R,
    C,
    drape(
      [
        [0, 1.37, 1],
        [0.24, 1.28, 0.94],
        [0.62, 1.09, 0.87],
        [1.48, 0.88, 0.68],
        [2.2, 0.67, 0.62],
        [2.78, 0.56, 0.49],
        [3.33, 0.81, 0.61],
        [3.75, 0.95, 0.62],
        [4.04, 0.54, 0.48],
        [4.28, 0.24],
      ],
      0.082,
    ),
  )
  b.add(
    R,
    D,
    grid(64, 14, (u, v) => {
      let a = 0.09 + (tau - 0.18) * u,
        r = 1.28 - 0.54 * v + 0.13 * cos(a * 13 + 2 * v)
      return [
        sin(a) * r,
        0.28 + v * 3.69 + (1 - v) * (0.6 + 0.35 * sin(3 * a) + 1.57 * abs(u - 0.5) ** 3),
        cos(a) * r * 0.76,
      ]
    }),
    0,
    0,
    -0.19,
  )
  b.ball(P, 0x181a21, 0, 4.46, 0.15, 0.56, 0.75, 0.48)
  b.ball(R, C, 0, 4.42, 0.35, 0.4, 0.544, 0.417, null, 22)
  b.add(
    R,
    C,
    lathe(
      [
        [4.28, 0.065, 0.08, 0, 0.739],
        [4.31, 0.1, 0.096, 0, 0.744],
        [4.61, 0.043, 0.053, 0, 0.734],
      ],
      9,
    ),
  )
  b.ball(R, D, 0, 4.165, 0.707, 0.099, 0.021, 0.045)
  b.ball(R, C, 0, 4.139, 0.708, 0.083, 0.02, 0.03)
  for (let d of [-1, 1]) {
    b.ball(P, 0x36373a, d * 0.159, 4.444, 0.73, 0.107, 0.026, 0.02, [0, 0, d * 0.17])
    b.ball(R, H, d * 0.16, 4.49, 0.727, 0.147, 0.04, 0.042, [0, 0, d * 0.2])
    b.ball(R, C, d * 0.23, 4.33, 0.65, 0.111, 0.09, 0.07)
    b.tube(
      R,
      C,
      [
        [0, 5.21, 0.61],
        [d * 0.36, 5.03, 0.59],
        [d * 0.57, 4.57, 0.55],
        [d * 0.46, 4.05, 0.74],
        [d * 0.76, 3.62, 0.58],
        [d * 0.52, 3.25, 0.79],
      ],
      0.112,
      22,
      8,
    )
    b.add(
      R,
      D,
      grid(24, 20, (u, v) => {
        let a = 0.88 + u * pi * 0.72,
          f = 0.52 + 0.06 * sin(a * 8 + v * 3)
        return [
          d * f * sin(a) * (1.11 + 0.41 * (1 - v)),
          3.4 + 1.79 * v - 0.21 * sin(pi * u),
          cos(a) * 0.74 + 0.07,
        ]
      }),
    )
    b.ball(R, C, d * 0.872, 3.55, 0, 0.407, 0.452, 0.416)
    // Hanging sleeves
    let sleeve = drape(
      [
        [1.02, 0.13, 0.12, d * 0.99, 0.44],
        [1.34, 0.32, 0.35, d * 0.93, 0.43],
        [2.25, 0.42, 0.47, d * 0.88, 0.48],
        [2.76, 0.449, 0.482, d * 0.798, 0.62],
        [3.44, 0.353, 0.32, d * 0.874, 0.055],
        [3.76, 0.26, 0.34, d * 0.867, 0.04],
      ],
      0.045,
    )
    b.add(R, C, sleeve)
    b.line(R, C, [d * 0.81, 2.68, 0.72], [d * 0.216, 3.14, 1], 0.31, 0.159, 14)
    b.line(R, H, [d * 0.356, 3.04, 0.97], [d * 0.32, 3.07, 0.982], 0.245, 0.227, 14)
    b.ball(R, C, d * 0.134, 3.17, 1.061, 0.165, 0.138, 0.139)
    for (let j = 0; j < 4; j++) b.ball(R, H, d * (0.035 + 0.061 * j), 3.16, 1.172, 0.044, 0.105, 0.061)
    for (let i = 0; i < 16; i++) {
      let u = i / 15
      b.ball(R, G, d * (0.871 - 0.69 * u), 3.84 - 0.29 * sin(u * pi) - 0.38 * u, 0.57 + 0.39 * u, 0.048)
    }
    for (let i = 0; i < 7; i++)
      b.ball(
        R,
        H,
        d * 0.841 + sin((i * tau) / 7) * 0.128,
        3.844 + cos((i * tau) / 7) * 0.128,
        0.5,
        0.087,
        0.111,
        0.089,
      )
    b.ball(R, G, d * 0.841, 3.844, 0.5, 0.114)
  }
  b.ball(R, D, 0, 4.83, -0.16, 0.636, 0.54, 0.66)
  for (let r of [0.885, 0.989, 1.064]) b.ring(R, r === 0.989 ? G : H, 0, 4.56, -0.56, r, 0.042, null, 48)
  for (let i = 0; i < 31; i++) {
    let a = (i - 15) * 0.146
    let r = i % 2 === 0 ? 1.34 : 1.15
    b.line(
      R,
      G,
      [0.96 * sin(a), 4.56 + 0.96 * cos(a), -0.56],
      [r * sin(a), 4.56 + r * cos(a), -0.56],
      0.067,
      0.006,
    )
    b.ball(R, H, 0.915 * sin(a), 4.56 + 0.915 * cos(a), -0.56, 0.045)
  }
  for (let i = -4; i <= 4; i++) {
    let a = i * 0.38
    b.line(
      R,
      G,
      [0.6 * sin(a), 4.81, 0.69 * cos(a)],
      [0.73 * sin(a), 5.24 + 0.27 * (1 - abs(i) / 4), 0.83 * cos(a)],
      0.105,
      0.008,
    )
  }
  b.ring(R, G, 0, 4.88, 0, 0.628, 0.063, [pi / 2, 0, 0])
  b.add(
    S,
    G,
    lathe(
      [
        [0.19, 0.012, 0.01],
        [0.66, 0.122, 0.056],
        [2.64, 0.145, 0.058],
        [2.85, 0.219, 0.079],
        [2.96, 0.13, 0.067],
      ],
      8,
    ),
    0,
    0,
    1.08,
  )
  b.tube(
    R,
    H,
    [
      [-0.72, 2.74, 1.08],
      [-0.47, 2.933, 1.08],
      [0, 2.964, 1.08],
      [0.47, 2.933, 1.08],
      [0.72, 2.74, 1.08],
    ],
    0.068,
  )
  b.cyl(S, G, 0, 3.24, 1.08, 0.069, 0.069, 0.655)
  b.ball(S, G, 0, 3.62, 1.08, 0.136)
  b.ball(M.glass, 0xffbf55, 0, 3.61, 1.19, 0.039)
}

export function garden(scene, M, obs) {
  const b = new Batch(),
    R = M.rock,
    L = M.leaf
  const p = [],
    n = [],
    c = [],
    ind = []
  const color = new T.Color()
  function blade(x, y, z, a, h, w, bend, tint, flat = 0) {
    let i = p.length / 3,
      dx = cos(a) * w,
      dz = sin(a) * w,
      ex = -sin(a) * bend,
      ez = cos(a) * bend
    p.push(
      x,
      y,
      z,
      x + ex * 0.42 + dx,
      y + h * 0.57,
      z + ez * 0.42 + dz,
      x + ex * 0.42 - dx,
      y + h * 0.57,
      z + ez * 0.42 - dz,
      x + ex,
      y + h,
      z + ez,
    )
    color.set(tint)
    for (let k of [0.29, 0.88, 0.73, 1.15]) {
      c.push(color.r * k, color.g * k, color.b * k)
      n.push(-sin(a) * 0.6, 0.62 + flat, cos(a) * 0.6)
    }
    ind.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
  }
  const leaf = [0x385231, 0x38503d, 0x6d703f, 0x324334, 0x6a744d, 0x738251]
  function bush(x, z, y, f) {
    for (let i = 0; i < 92; i++) {
      const a = rnd(0, tau),
        r = rnd(0.01, 0.69) * f,
        h = rnd(0.087, 0.547) * f
      let u = x + r * cos(a),
        v = z + r * sin(a)
      blade(u, y, v, a, h, rnd(0.004, 0.015) * f, rnd(-0.22, 0.22) * f, pick(leaf))
      if (i % 7 === 1) {
        let w = pick([0xe2ac44, 0xd28122, 0xe9daac])
        for (let j = 0; j < 4; j++)
          blade(u, y + h * 0.93, v, rnd(0, tau), rnd(0.016, 0.073), 0.014, rnd(0.017, 0.051), w)
      }
    }
    for (let i = 0; i < 5; i++) {
      let a = rnd(0, tau),
        k = rnd(0.27, 0.66) * f
      for (let j = 0; j < 10; j++) {
        let v = j * 0.1
        for (let d of [-1, 1])
          blade(
            x + v * k * cos(a),
            y + sin(v * 2) * k * 0.57,
            z + v * k * sin(a),
            a - 0.46 * d,
            0.056,
            0.026,
            k * 0.31 * (1 - v * 0.68) * d,
            pick(leaf),
            0.38,
          )
      }
    }
  }
  for (let d of [-1, 1]) {
    for (let i = 0; i < 113; i++) {
      let z = rnd(-26, 6),
        x = d * rnd(13, 16)
      if (i < 49) {
        z = rnd(-6, 3.5)
        x = d * rnd(2 + abs(z) * 0.12, 7.3)
      }
      if (i > 88) {
        z = rnd(-24, -6)
        x = d * rnd(5.7, 12)
      }
      bush(x, z, z > -2 ? 0.108 : 0, rnd(0.66, 1.57))
      if (i % 2)
        b.ball(
          R,
          0x93928a,
          x,
          0.04,
          z,
          rnd(0.19, 0.76),
          rnd(0.12, 0.41),
          rnd(0.21, 0.61),
          [0.3, x, 0.18],
          7,
        )
    }
    for (let i = 0; i < 180; i++) {
      let z = rnd(-25, 8),
        x = d * rnd(0.24, 15)
      b.ball(
        R,
        pick([0xb1a688, 0x636558, 0x8d8674]),
        x,
        z > -2 ? 0.13 : 0,
        z,
        rnd(0.031, 0.22),
        rnd(0.025, 0.094),
        rnd(0.09, 0.22),
        [0, x, 0.05],
        6,
      )
    }
    // Ivy descending from the plinths, wall ledges and around the great door.
    function ivy(x, y, z, length, depth) {
      for (let j = 0; j < depth; j++) {
        let len = rnd(0.27, length),
          offset = rnd(-0.34, 0.34)
        for (let i = 0; i < len; i += 0.048) {
          const px = x + offset + 0.088 * sin(i * 5 + offset * 6) + rnd(-0.04, 0.04),
            py = y - i
          blade(
            px,
            py,
            z + 0.122 * cos(i * 4 + offset * 6) + rnd(-0.036, 0.036),
            rnd(-0.63, 0.63),
            -rnd(0.094, 0.194),
            rnd(0.022, 0.061),
            rnd(0.02, 0.112),
            pick(leaf),
            0.73,
          )
        }
      }
    }
    for (let j = 0; j < 8; j++) {
      let a = rnd(-1.28, 1.28)
      ivy(d * 6.95 + 2 * sin(a), 1.97, -9.38 + 2.01 * cos(a), rnd(0.86, 1.84), 7)
    }
    for (let j = 0; j < 18; j++) {
      ivy(d * rnd(5.4, 11.34), rnd(8.97, 10.49), -30.12, rnd(1.72, 4.84), 7)
      ivy(d * 16.86, rnd(5.35, 9.41), rnd(-25.7, 7.42), rnd(1.6, 4.32), 9)
    }
    for (let i = 0; i < 20; i++) bush(d * rnd(1.92, 4.72), rnd(-3.87, 1.02), 0.04, rnd(0.66, 1.11))
    function branch(x, y, z, a, t, h, r, depth) {
      let X = x + h * sin(a) * cos(t),
        Y = y + h * cos(a),
        Z = z + h * sin(a) * sin(t)
      b.line(M.branch, 0x695346, [x, y, z], [X, Y, Z], r, r * 0.63, depth > 2 ? 8 : 4)
      if (depth > 0) {
        branch(X, Y, Z, a + rnd(-0.49, 0.3), t + rnd(-0.4, 0.41), h * rnd(0.65, 0.91), r * 0.72, depth - 1)
        branch(X, Y, Z, a + rnd(0.43, 1.17), t + rnd(-1.65, 1.65), h * rnd(0.54, 0.88), r * 0.53, depth - 1)
        if (depth % 3 === 1)
          branch(X, Y, Z, a - rnd(0.51, 0.94), t + rnd(-1.78, 0.8), h * 0.76, r * 0.52, depth - 1)
      } else {
        for (let i = 0; i < 19; i++)
          blade(
            X + rnd(-0.41, 0.41),
            Y + rnd(-0.31, 0.44),
            Z + rnd(-0.49, 0.49),
            rnd(0, tau),
            rnd(-0.14, 0.18),
            rnd(0.017, 0.046),
            rnd(0.036, 0.16),
            pick([0xb27327, 0xa49a57, 0xbb8b38, 0x5e5130, 0xd19c44, 0x774916]),
            0.11,
          )
      }
    }
    for (let [x, z, h] of [
      [7.2, -0.3, 1.56],
      [11, -8, 2.17],
      [10.6, -24.52, 1.91],
      [13, 7, 2.33],
    ]) {
      obs.push([x * d, z, 0.48])
      for (let i = 0; i < 3; i++) branch(x * d, 0, z, rnd(-0.21, 0.35), rnd(0, tau), h, 0.29, 5)
      for (let i = 0; i < 7; i++)
        b.line(R, 0x564634, [x * d, 0.81, z], [x * d + rnd(-1, 1), 0.02, z + rnd(-1, 1)], 0.18, 0.04)
    }
  }
  b.finish(scene)
  const g = new T.BufferGeometry()
  for (let [key, arr] of [
    ['position', p],
    ['normal', n],
    ['color', c],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(arr, 3))
  g.setIndex(ind)
  scene.add(new T.Mesh(g, L))
}
