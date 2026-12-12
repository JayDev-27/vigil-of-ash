import * as T from 'three'
import { Batch, group, grid, lathe, pi, tau, sin, cos, mix } from './mesh.js'
import { hillside } from './land.js'
import { roadDistance, shrines } from './paths.js'

// The four outer shrines are independent of the two castle seals.
export function frontier(parent, M, obs, pane, pennant, banner) {
  const { wall, rock, branch, steel, glass, roof, plain } = M
  const b = new Batch(),
    chalk = 0xdccbb0,
    stone = 0xa59583,
    iron = 0x42445a,
    gold = 0xc28c4d,
    copper = 0x936842,
    wood = 0x675036
  function pillar(x, z, y, h, r) {
    obs.push([x, z, r * 1.14])
    b.cyl(wall, stone, x, y + h * 0.5, z, r * 0.84, r, h, 12)
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4
      b.line(
        rock,
        chalk,
        [x + r * cos(a), y, z + r * sin(a)],
        [x + 0.84 * r * cos(a), y + h, z + 0.84 * r * sin(a)],
        0.117 * r,
        0.087 * r,
      )
    }
    for (const [v, k] of [
      [0.04, 1.32],
      [0.11, 1.18],
      [0.16, 1.08],
      [0.74, 1],
      [0.87, 1.12],
      [0.92, 1.32],
      [0.97, 1.43],
    ]) {
      b.cyl(rock, chalk, x, y + h * v, z, k * r, k * r + 0.017, 0.31 * r, 12)
    }
  }
  function lamp(x, y, z, k, color) {
    b.cyl(steel, copper, x, y + 0.1 * k, z, 0.43 * k, 0.33 * k, 0.24 * k, 8)
    b.cyl(glass, color, x, y + 0.74 * k, z, 0.28 * k, 0.24 * k, k, 8)
    for (let j = 0; j < 5; j++)
      b.cyl(
        steel,
        iron,
        x + 0.246 * k * sin((tau * j) / 5),
        y + 0.71 * k,
        z + 0.246 * k * cos((tau * j) / 5),
        0.027 * k,
        0.04 * k,
        k,
        5,
      )
    b.cyl(steel, gold, x, y + 1.51 * k, z, 0.013 * k, 0.47 * k, 0.61 * k, 8)
  }
  // Cloister of the drowned spring. The broken section faces the road.
  const spring = []
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16,
      x = -89 + 9.7 * sin(a),
      z = -14 + 9.7 * cos(a)
    if (roadDistance(x, z) < 2.21) {
      spring.push(null)
      continue
    }
    const h = j === 12 || j === 13 ? 5.8 : 11.3
    pillar(x, z, -1.31, h, 0.76)
    spring.push([x, h - 1.31, z])
    lamp(x, h - 1.25, z, 1.29, 0x83fff7)
    for (let k = 0; k < 7; k++) {
      const theta = (k * tau) / 7
      b.tube(
        branch,
        0x516438,
        [
          [x + sin(theta), h - 1.6, z + cos(theta)],
          [x + 0.67 * sin(theta), h - 3, z + 0.68 * cos(theta)],
          [x + 0.97 * sin(theta), h - 4.2 + 1.8 * sin(j + k), z + 0.93 * cos(theta)],
        ],
        0.066,
        8,
        4,
      )
    }
  }
  spring.forEach((a, j) => {
    const c = spring[(j + 1) % 16]
    if (!a || !c || a[1] !== c[1]) return
    b.line(rock, stone, a, c, 0.526, 0.526, 8)
    for (let i = 0; i < 12; i++) {
      const angle = ((i + 0.5) * pi) / 12
      const centre = (1 + cos(angle)) * 0.5
      b.ball(
        rock,
        chalk,
        mix(a[0], c[0], centre),
        a[1] - 1.91 + 1.72 * sin(angle),
        mix(a[2], c[2], centre),
        0.33,
        0.35,
        0.34,
        null,
        6,
      )
    }
    if (j % 4 === 0) {
      const pts = Array.from({ length: 17 }, (_, k) => {
        let t = k / 16
        return [mix(a[0], -89, t), a[1] + 7.9 * sin(t * 1.54), mix(a[2], -14, t)]
      })
      b.tube(steel, gold, pts, 0.174, 16, 7)
    }
  })
  for (let r of [1.9, 3.6, 5.5]) b.ring(steel, copper, -89, 17.87, -14, r, 0.092, [pi / 2, 0, 0], 48)
  for (let i = 0; i < 20; i++) {
    let a = (tau * i) / 20
    b.line(steel, gold, [-89 + 5.5 * sin(a), 17.87, -14 + 5.5 * cos(a)], [-89, 22, -14], 0.086, 0.026)
  }
  b.ball(glass, 0x83e1e6, -89, 17.87, -14, 0.78)
  // The great bell hangs on trunnions above the eastern road.
  const bell = group(parent, 89, 24.7, 5)
  b.finish(parent, true, 32)
  b.add(
    steel,
    0xb08a42,
    lathe(
      [
        [-5.81, 2.86],
        [-5.48, 2.83],
        [-5.26, 2.4],
        [-4.74, 2.1],
        [-3.53, 1.63],
        [-1.42, 1.47],
        [-0.95, 0.91],
        [-0.84, 0.19],
      ],
      40,
    ),
  )
  for (let [y, r] of [
    [-5.74, 2.86],
    [-5.39, 2.66],
    [-4.61, 2.1],
    [-3.6, 1.72],
    [-2.03, 1.56],
    [-1.7, 1.54],
  ])
    b.ring(steel, gold, 0, y, 0, r, 0.087, [pi / 2, 0, 0], 48)
  b.cyl(steel, copper, 0, -0.43, 0, 0.58, 0.57, 1.43, 12)
  b.cyl(steel, iron, 0, -3, 0, 0.13, 0.16, 6.06, 10)
  b.ball(steel, gold, 0, -6.18, 0, 0.45)
  for (let j = 0; j < 19; j++) {
    let a = (tau * j) / 19
    b.line(
      glass,
      0xef8d34,
      [1.86 * sin(a), -4.14, 1.86 * cos(a)],
      [1.76 * sin(a), -3.76, 1.76 * cos(a)],
      0.053,
      0.021,
      4,
    )
  }
  b.finish(bell, false)
  for (const d of [-1, 1]) {
    for (const z of [2, 8]) {
      const x = 89 + d * 6.3
      pillar(x, z, 9.43, 18.4, 1.21)
      b.cyl(roof, iron, x, 32, z, 0.025, 1.86, 8.96, 9)
      b.cyl(steel, gold, x, 36.68, z, 0.001, 0.099, 1.96, 6)
      b.line(rock, stone, [x, 22, z], [89 + d * 2.27, 27, z], 0.79, 0.53)
      if (z === 8) banner(x, 14.2, 9.63, 1.1, 0, pennant)
    }
    for (let i = 0; i < 4; i++)
      b.line(branch, wood, [89 + d * 6.3, 25.1 + i * 0.7, 2], [89 + d * 6.3, 25.1 + i * 0.7, 8], 0.35)
    for (let j = 0; j < 13; j++)
      b.ring(
        steel,
        copper,
        89 + d * (5.2 + j * 0.51),
        26.97 - 0.31 * j + 0.012 * j * j,
        8,
        0.37,
        0.085,
        [0, j % 2 ? 1.28 : 0, 0],
        10,
      )
  }
  for (const z of [2, 5, 8]) {
    b.box(branch, wood, 89, 24.7, z, 15.85, 0.77, 0.77)
    b.box(rock, chalk, 89, 27.46, z, 15.75, 1.1, 1.44)
    for (const d of [-1, 1]) b.line(rock, chalk, [89 + d * 6.36, 27.47, z], [89, 33.36, z], 0.42, 0.2, 7)
  }
  for (let d of [-1, 1]) b.box(roof, iron, 89 + d * 3.73, 30.17, 5, 10.54, 0.44, 9.52, [0, 0, -d * 0.734])
  for (let j = 0; j < 6; j++) b.cyl(steel, copper, 89, 33.62, 1 + j * 1.61, 0.013, 0.241, 1.56, 6)
  // Salt Strand. Two wrecks lie beyond the strand in deeper water.
  const tx = 12,
    tz = 142
  obs.push([tx, tz, 3.45])
  b.cyl(wall, 0xdfd1bc, tx, 12, tz, 2.26, 3.49, 24.4, 24)
  for (let j = 0; j < 6; j++) {
    const h = 3.4 + j * 3.84,
      r = 3.61 - h * 0.051
    b.cyl(rock, stone, tx, h, tz, r, r + 0.086, 0.43, 24)
    for (let i = 0; i < 4; i++) {
      b.at(tx, 0, tz, (i * pi) / 2 + j * 0.52)
      b.box(plain, 0x19131b, 0, h + 1.43, r - 0.144, 0.81, 1.72, 0.16)
      b.box(pane, 0xffd297, 0, h + 1.43, r - 0.04, 0.57, 1.48, 0.04)
      b.box(steel, iron, 0, h + 1.41, r - 0.01, 0.061, 1.51, 0.094)
    }
  }
  b.at()
  for (let h of [23.31, 24.13, 28.6]) b.cyl(rock, chalk, tx, h, tz, 3.41, 3.28, 0.43, 24)
  for (let j = 0; j < 24; j++) {
    const a = (tau * j) / 24
    b.cyl(steel, copper, tx + 3.31 * sin(a), 24.98, tz + 3.31 * cos(a), 0.044, 0.09, 1.72)
    if (j % 2 === 0) b.cyl(steel, iron, tx + 2.34 * sin(a), 26.52, tz + 2.34 * cos(a), 0.135, 0.176, 4.76)
  }
  b.ring(steel, gold, tx, 25.75, tz, 3.31, 0.077, [pi / 2, 0, 0], 36)
  b.cyl(glass, 0xffd281, tx, 26.6, tz, 1.49, 1.49, 3.99, 16)
  b.cyl(roof, iron, tx, 31.58, tz, 0.08, 3.53, 6.2, 12)
  b.cyl(steel, gold, tx, 35, tz, 0.012, 0.139, 3.14)
  for (let side of [-1, 1]) {
    b.at(side * 46, 0, 174, -0.7 * side, 1.26)
    for (let d of [-1, 1]) {
      b.add(
        branch,
        wood,
        grid(24, 4, (u, v) => [
          (u - 0.5) * 26,
          v * 5.31 - 1.6 + 2 * (2 * u - 1) ** 4,
          d * 4.7 * sin(pi * u) ** 0.65 * (0.56 + 0.44 * v),
        ]),
      )
      const beam = Array.from({ length: 25 }, (_, i) => [
        (i / 24 - 0.5) * 26,
        3.71 + 2 * (i / 12 - 1) ** 4,
        d * 4.7 * sin((pi * i) / 24) ** 0.65,
      ])
      b.tube(steel, copper, beam, 0.19, 24, 5)
      for (let i = 0; i < 10; i++)
        b.ball(
          pane,
          0xffaa4b,
          (i - 4.5) * 1.9,
          1.82,
          d * 4.18 * sin(pi * (0.5 + ((i - 4.5) * 1.9) / 26)) ** 0.65,
          0.28,
          0.33,
          0.25,
        )
    }
    for (let x of [-6, 1, 8]) {
      const h = x === 1 ? 24 : 18
      b.cyl(branch, wood, x, h / 2, 0, 0.117, 0.276, h)
      for (let d of [-1, 1]) b.line(branch, wood, [x, h - 0.39, 0], [x + d * 3, 3.52, 3.61 * d], 0.043)
      for (let f of [0.49, 0.73, 0.95]) {
        const w = 6.54 - f * 2.51
        b.line(branch, wood, [x - w * 0.5, h * f, 0], [x + w * 0.5, h * f, 0], 0.107)
        b.add(
          plain,
          side === 1 ? 0x862a23 : 0xb7b297,
          grid(7, 8, (u, v) => [
            x + (u - 0.5) * w * (1.23 - 0.23 * v),
            h * (f - 0.21 + 0.21 * v) + 0.28 * cos(pi * u),
            sin(pi * v) * 1.26 + 0.33 * sin(pi * u),
          ]),
        )
      }
    }
  }
  b.at()
  // Starfall's pierced gate and moving astrolabe.
  for (let d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = d * (8.43 + 2.32 * i)
      const h = 23 - i * 4.5
      pillar(x, -149, 13, h, 1.03)
      b.cyl(rock, 0xabceed, x, 13 + h + 3.2, -149, 0.01, 1.73, 7.84, 8)
    }
    for (let j = 0; j < 19; j++) {
      const a = ((j + 0.5) * pi) / 57
      const x = d * (16.8 * cos(a) - 8.4),
        y = 23 + 16.8 * sin(a)
      b.box(wall, j % 2 ? 0x79859b : 0x8994ac, x, y, -149, 1.39, 0.94, 2.09, [0, 0, d * a])
      b.box(steel, gold, x, y, -147.91, 0.115, 0.91, 0.096, [0, 0, d * a])
    }
  }
  b.finish(parent, true, 28)
  const stars = group(parent, 0, 25.68, -149)
  for (let r of [5.21, 5.64, 6.31]) b.ring(steel, gold, 0, 0, 0, r, 0.084, null, 54)
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    b.line(
      i % 4 ? steel : glass,
      i % 4 ? gold : 0x7acfff,
      [5.21 * sin(a), 5.21 * cos(a), 0],
      [(i % 4 ? 6.41 : 7.9) * sin(a), (i % 4 ? 6.41 : 7.9) * cos(a), 0],
      0.09,
      0.018,
      6,
    )
  }
  b.finish(stars, false)
  const shards = shrines.map(({ x, z }, index) => {
    const y = Math.max(-0.25, hillside(x, z))
    b.cyl(rock, stone, x, y + 0.45, z, 0.46, 0.67, 1.24, 8)
    for (let j = 0; j < 3; j++) b.cyl(steel, gold, x, y + 0.23 + j * 0.42, z, 0.58, 0.64, 0.135, 8)
    b.ring(steel, gold, x, y + 2.27, z, 0.89, 0.051, null, 24)
    b.finish(parent, true)
    obs.push([x, z, 0.55])
    const rune = group(parent, x, y + 2.27, z)
    for (let d of [-1, 1])
      b.cyl(
        glass,
        index === 0 || index === 3 ? 0xa4ffff : 0xffc65e,
        0,
        d * 0.32,
        0,
        d > 0 ? 0.01 : 0.336,
        d > 0 ? 0.336 : 0.01,
        0.64,
        6,
      )
    b.finish(rune, false)
    return rune
  })
  const beacon = group(parent, tx, 26.6, tz)
  const ray = new T.Mesh(
    new T.CylinderGeometry(8, 0.89, 62, 24, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 v;void main(){gl_FragColor=vec4(1.,.72,.32,.147*pow(1.-v.y,2.));}',
    }),
  )
  ray.rotation.z = -pi / 2
  ray.position.x = 31
  beacon.add(ray)
  return (time, save) => {
    bell.rotation.z = 0.18 * sin(time * 0.72)
    stars.rotation.z = time * 0.124
    beacon.rotation.y = time * 0.47
    shards.forEach((r, i) => {
      r.visible = !save.notes[i]
      r.rotation.y = time * 1.21
      r.position.y =
        Math.max(-0.25, hillside(shrines[i].x, shrines[i].z)) + 2.27 + 0.13 * sin(time * 1.83 + i)
    })
  }
}
