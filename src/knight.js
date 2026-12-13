import { mantle } from './cape.js'
import { guardians } from './rooms.js'
import * as T from 'three'
import { Batch, grid, lathe, rnd, group, pi, tau, clamp, abs, sin, cos, mix, max } from './mesh.js'
import { cloth } from './ornament.js'
const cloths = new Map()
export function knight(parent, M, kind = 0) {
  const root = group(parent),
    hips = group(root, 0, 0.978, 0),
    body = group(hips),
    head = group(body, 0, 0.717, 0)
  const guardian = guardians[kind - 6]
  const crest = guardian ? ([0, 1, 2, 3, 4][kind - 6] ?? (kind + 2) % 6) : -1
  const boss = kind > 2,
    regent = kind === 4
  const steel = guardian?.steel ?? [0x9b9eab, 0x55545e, 0x73777b, 0x797477, 0xa88a62, 0x86adc9][kind],
    edge = kind === 0 ? 0xe7e1cb : 0xbfb7a1,
    gold = guardian?.trim ?? (kind === 5 ? 0xdbefff : kind === 1 ? 0xa88550 : 0xb4945f),
    iron = 0x444452,
    ink = 0x151720,
    hide = 0x3d2922,
    crimson = kind === 0 ? 0x6f0818 : 0x222333
  const { steel: S, plain: P } = M
  let b = new Batch()
  const shell = (c, p, n = 18, f) => b.add(S, c, lathe(p, n, f))
  const band = (c, y, r, d, t = 0.013) =>
    shell(c, [
      [y - t, r * 0.96, d * 0.96],
      [y - t * 0.68, r, d],
      [y + t * 0.68, r, d],
      [y + t, r * 0.96, d * 0.96],
    ])
  function studs(y, rx, rz, n = 12, r = 0.009) {
    for (let i = 0; i < n; i++)
      b.ball(S, gold, rx * sin((i * tau) / n), y, rz * cos((i * tau) / n), r, r, r, null, 6)
  }
  // Tassets, gorget and fluted breastplate
  b.add(
    P,
    hide,
    lathe(
      [
        [-0.25, 0.256, 0.18],
        [-0.07, 0.229, 0.149],
        [0.25, 0.169, 0.128],
        [0.5, 0.242, 0.138],
        [0.638, 0.081, 0.091],
      ],
      14,
    ),
  )
  for (let i = 0; i < 4; i++) {
    const y = 0.084 - i * 0.074,
      r = 0.2 + i * 0.018
    shell(
      steel,
      [
        [y - 0.067, r + 0.023, r * 0.73],
        [y + 0.027, r - 0.008, r * 0.67],
      ],
      16,
    )
    band(i === 3 ? gold : iron, y - 0.067, r + 0.026, r * 0.74, 0.008)
    studs(y - 0.044, r + 0.019, r * 0.72, 12, 0.007)
  }
  shell(
    steel,
    [
      [0.115, 0.181, 0.135],
      [0.228, 0.177, 0.14],
      [0.363, 0.224, 0.155],
      [0.467, 0.26, 0.189],
      [0.55, 0.255, 0.164],
      [0.61, 0.145, 0.126],
    ],
    32,
    ([x, y, z], a) => [x, y, z + 0.007 * cos(12 * a)],
  )
  for (let i = 0; i < 3; i++) band(iron, 0.158 + i * 0.046, 0.193, 0.148, 0.018)
  band(gold, 0.104, 0.204, 0.148)
  b.box(S, gold, 0, 0.096, -0.15, 0.086, 0.061, 0.015)
  for (let d of [-1, 1]) {
    b.tube(
      S,
      gold,
      [
        [0, 0.249, -0.155],
        [d * 0.114, 0.359, -0.141],
        [d * 0.193, 0.477, -0.126],
        [d * 0.184, 0.571, -0.092],
      ],
      0.009,
    )
    b.ball(S, gold, d * 0.177, 0.54, -0.138, 0.048, 0.05, 0.028)
    b.ball(S, iron, d * 0.177, 0.54, -0.16, 0.029, 0.033, 0.013)
  }
  for (let i = 0; i < 3; i++) band(steel, 0.606 + i * 0.029, 0.18 - i * 0.019, 0.17 - i * 0.015, 0.024)
  band(gold, 0.654, 0.153, 0.146, 0.007)
  b.finish(body)
  if (!kind) {
    // Fitted crown, overlapping cheek plates, rear lames and the lower half of the visor.
    head.scale.set(0.87, 0.875, 0.86)
    head.position.y = 0.761
    b.add(M.skin, 0xe6dbd4, M.scan)
    b.add(
      P,
      0x1a1415,
      lathe(
        [
          [-0.116, 0.101, 0.11],
          [0.002, 0.128, 0.102],
          [0.095, 0.132, 0.105],
          [0.16, 0.061, 0.081],
        ],
        28,
      ),
      0,
      0,
      0.021,
    )
    shell(
      steel,
      [
        [0.083, 0.138, 0.151],
        [0.111, 0.143, 0.159],
        [0.147, 0.132, 0.151],
        [0.18, 0.099, 0.116],
        [0.204, 0.051, 0.065],
        [0.21, 0.001, 0.006],
      ],
      36,
    )
    const arc = (r, d, y, a0, a1, drop = 0) =>
      Array.from({ length: 19 }, (_, j) => {
        let a = mix(a0, a1, j / 18)
        return [sin(a) * r, y + drop * cos(a), d * cos(a)]
      })
    for (let j = 0; j < 4; j++) {
      let end = 2.44 - 0.049 * j,
        r = 0.145 + 0.005 * j
      b.add(
        S,
        steel,
        grid(50, 5, (u, v) => {
          let a = end * (u * 2 - 1)
          return [
            sin(a) * (r - 0.012 * v),
            0.04 - j * 0.044 + 0.066 * v - 0.022 * cos(a),
            cos(a) * (r + 0.018 - 0.013 * v),
          ]
        }),
      )
      b.tube(S, j % 2 ? gold : iron, arc(r, 0.018 + r, 0.039 - j * 0.044, -end, end, -0.022), 0.005, 32)
      for (let a of [-1.94, -1.25, -0.49, 0.49, 1.25, 1.94])
        b.ball(S, gold, r * sin(a), 0.057 - j * 0.044 - 0.022 * cos(a), (r + 0.016) * cos(a), 0.006)
    }
    b.add(
      S,
      steel,
      grid(36, 8, (u, v) => {
        let a = (u - 0.5) * 2.83,
          r = 0.109 + 0.043 * v
        return [
          r * sin(a),
          -0.117 + 0.133 * v - 0.017 * cos(a),
          -(r + 0.013) * cos(a) - 0.019 - 0.016 * v * cos(a) ** 6,
        ]
      }),
    )
    b.tube(
      S,
      gold,
      arc(0.154, 0.177, 0.016, 1.72, 4.56, 0.017).map(([x, y, z]) => [
        x,
        y,
        z - 0.022 - 0.012 * (z / 0.177) ** 6,
      ]),
      0.005,
      29,
    )
    // The brow projects forward above the eyes, with a gap down to the chin guard.
    b.add(
      S,
      steel,
      grid(48, 6, (u, v) => {
        const a = (u - 0.5) * pi,
          r = 0.158 - 0.019 * v
        return [sin(a) * r, 0.049 + 0.074 * v + 0.016 * cos(a), -(r + 0.044 * (1 - v)) * cos(a) - 0.003]
      }),
    )
    b.tube(S, gold, arc(0.159, 0.205, 0.049, pi / 2, 1.5 * pi, -0.016), 0.005, 34)
    b.tube(S, iron, arc(0.158, 0.201, 0.059, pi / 2, 1.5 * pi, -0.016), 0.004, 34)
    for (let d of [-1, 1]) {
      b.ball(S, iron, d * 0.149, 0.047, 0.002, 0.021, 0.041, 0.045)
      b.ball(S, gold, d * 0.166, 0.047, 0.002, 0.011, 0.031, 0.031)
      b.ball(S, steel, d * 0.174, 0.047, 0.002, 0.008, 0.022, 0.022)
      for (let i = 0; i < 6; i++) {
        let a = 0.153 + 0.132 * i
        b.ball(
          P,
          ink,
          d * 0.142 * sin(a),
          -0.037 + 0.014 * a,
          -0.019 - 0.156 * cos(a) - 0.011 * cos(a) ** 6,
          0.0038,
          0.019,
          0.0041,
          [0, -d * a, 0],
        )
        b.ball(S, gold, d * 0.154 * sin(a), 0.092, -0.187 * cos(a), 0.0046)
      }
      b.tube(
        S,
        gold,
        [
          [d * 0.009, 0.073, -0.205],
          [d * 0.011, 0.151, -0.143],
          [d * 0.009, 0.217, -0.02],
          [d * 0.009, 0.19, 0.112],
          [d * 0.009, 0.082, 0.163],
        ],
        0.0067,
        24,
      )
      for (let j = 0; j < 4; j++) {
        let a = 0.44 + j * 0.35
        b.tube(
          S,
          j % 2 ? iron : edge,
          [
            [d * 0.142 * sin(a), 0.103, 0.159 * cos(a)],
            [d * 0.124 * sin(a), 0.157, 0.146 * cos(a)],
            [d * 0.04 * sin(a), 0.208, 0.06 * cos(a)],
          ],
          0.0038,
          9,
          4,
        )
      }
    }
    for (let j of [0, 1, 2]) {
      b.tube(
        S,
        j === 1 ? gold : iron,
        Array.from({ length: 35 }, (_, i) => {
          const a = (i - 17) * 0.073
          return [
            0.125 * sin(a),
            -0.076 + j * 0.0056 - 0.019 * cos(a) - 0.012 * cos(a * 4),
            -0.019 - 0.144 * cos(a) - 0.01 * cos(a) ** 6,
          ]
        }),
        0.0029,
        40,
        5,
      )
    }
    b.tube(
      S,
      gold,
      [
        [0, -0.094, -0.17],
        [0, -0.067, -0.18],
        [0, -0.038, -0.194],
        [0, -0.001, -0.203],
      ],
      0.004,
      18,
    )
    for (let d of [-1, 1]) {
      for (let j = 0; j < 11; j++) {
        let a = 0.16 + 0.092 * j
        b.ball(
          S,
          gold,
          d * 0.14 * sin(a),
          -0.049 - 0.015 * cos(a),
          -0.022 - 0.15 * cos(a) - 0.009 * cos(a) ** 6,
          0.0029,
        )
      }
      for (let j = 0; j < 3; j++) {
        let k = 0.022 * j
        b.tube(
          S,
          j === 1 ? gold : iron,
          Array.from({ length: 13 }, (_, i) => {
            let t = i / 12,
              a = d * (0.052 + t * 1.28),
              v = 0.201 + 0.096 * sin(t * 9) + k * 4
            const r = 0.16 - 0.019 * v
            return [sin(a) * r, 0.049 + 0.074 * v + 0.016 * cos(a), -(r + 0.044 * (1 - v)) * cos(a) - 0.006]
          }),
          0.0024,
          24,
          5,
        )
      }
    }
    b.cyl(S, gold, 0, 0.218, 0.012, 0.022, 0.04, 0.032)
    for (let i = 0; i < 97; i++) {
      const r = rnd(-0.036, 0.036),
        l = rnd(0.39, 0.78)
      b.tube(
        P,
        pickColor(i),
        [
          [0, 0.232, 0.007],
          [r, 0.302 + r, 0.061],
          [r - 0.034, 0.304 + r, 0.187],
          [r - 0.133, 0.174 + r, 0.367],
          [r - 0.233, 0.49 - l, 0.495 + r],
        ],
        rnd(0.0029, 0.009),
        13,
        4,
      )
    }
    function pickColor(i) {
      return [0x5d0f1a, 0xa11e1a, 0x750d18, 0x380b11][i % 4]
    }
    if (kind === 5) {
      b.ring(S, gold, 0, 0.12, 0.27, 0.423, 0.018)
      b.ring(M.glass, 0x75deff, 0, 0.12, 0.267, 0.391, 0.007)
      for (let i = -6; i < 7; i++) {
        const a = (pi * i) / 12,
          len = i % 2 ? 0.52 : 0.66
        b.line(
          S,
          gold,
          [0.391 * sin(a), 0.12 + 0.391 * cos(a), 0.267],
          [len * sin(a), 0.12 + len * cos(a), 0.269],
          0.025,
          0.001,
          5,
        )
        if (!(i % 2)) b.ball(M.glass, 0x7fdfff, 0.42 * sin(a), 0.12 + 0.42 * cos(a), 0.241, 0.016)
      }
    }
    b.finish(head)
    // Raised mantle of overlapping wool and fur tufts over leather fastenings.
    const fur = [0x17181b, 0x372c28, 0x372d25, 0x5c4831, 0x292423, 0x221d18]
    b.add(
      P,
      0x271e19,
      grid(34, 10, (u, v) => {
        const a = (u - 0.5) * 4.06
        return [(0.334 - 0.137 * v) * sin(a), 0.455 + v * 0.222, (0.211 - 0.045 * v) * cos(a)]
      }),
    )
    for (let j = 0; j < 2320; j++) {
      let a = rnd(-1.89, 1.89),
        y = rnd(0.531, 0.688),
        k = 1 - (y - 0.49) * 1.96
      let x = 0.28 * k * sin(a),
        z = (0.203 * k + 0.036) * cos(a)
      const c = fur[j % fur.length]
      const l = rnd(0.023, 0.086)
      b.line(
        P,
        c,
        [x, y, z],
        [x + (x * 0.29 + rnd(-0.022, 0.022)) * l * 9, y - l * 0.62, z + (cos(a) * 0.08 - 0.022) * l * 10],
        rnd(0.0019, 0.0059),
        0.0001,
        4,
      )
    }
    // The seal is echoed in the clasp and along the edge of the bevor.
    b.ball(S, iron, 0, 0.404, -0.18, 0.067, 0.067, 0.019, null, 24)
    b.ball(S, 0x9e3821, 0, 0.404, -0.197, 0.024, 0.024, 0.011, null, 24)
    for (let r of [0.026, 0.057, 0.066]) b.ring(S, gold, 0, 0.404, -0.198, r, 0.00261, null, 32)
    for (let j = 0; j < 20; j++) {
      let a = (j * pi) / 10
      b.line(
        S,
        gold,
        [0.026 * sin(a), 0.404 + 0.026 * cos(a), -0.201],
        [0.056 * sin(a), 0.404 + 0.056 * cos(a), -0.2],
        0.0044,
        0.001,
      )
    }
    for (let d of [-1, 1]) {
      for (let r of [0.021, 0.034]) b.ring(S, edge, d * 0.177, 0.54, -0.173, r, 0.00295, null, 24)
      b.ball(S, 0xa22b1c, d * 0.177, 0.54, -0.177, 0.017, 0.021, 0.009, null, 16)
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6
        b.ball(S, edge, d * 0.177 + 0.037 * sin(a), 0.54 + 0.037 * cos(a), -0.158, 0.0038)
      }
    }
    for (let j = 0; j < 23; j++) {
      let u = j / 22
      b.ring(
        S,
        gold,
        (u - 0.5) * 0.345,
        0.549 - 0.083 * sin(pi * u),
        -0.153 - 0.046 * sin(pi * u),
        0.012,
        0.0034,
        [0, j % 2 ? 0.92 : 0, 0],
        8,
      )
    }
    b.finish(body)
  } else {
    // Visor, cheek plates and layered neck protection
    b.ball(P, ink, 0, 0.044, 0, 0.142, 0.158, 0.157, null, 20)
    shell(
      steel,
      [
        [-0.015, 0.151, 0.165],
        [0.052, 0.156, 0.181],
        [0.119, 0.142, 0.165],
        [0.168, 0.105, 0.124],
        [0.197, 0.053, 0.069],
        [0.205, 0.002, 0.01],
      ],
      28,
    )
    shell(
      steel,
      [
        [-0.106, 0.094, 0.121, 0, -0.02],
        [-0.057, 0.137, 0.164, 0, -0.012],
        [0.003, 0.151, 0.185, 0, -0.005],
        [0.031, 0.151, 0.198, 0, -0.012],
      ],
      24,
      ([x, y, z], a) => [x, y, z - 0.029 * max(0, -cos(a)) ** 10],
    )
    // Narrow dark vision slit at the front
    b.add(
      P,
      0x090810,
      grid(24, 1, (u, v) => {
        let a = (u - 0.5) * 2.57
        return [0.155 * sin(a), 0.021 + 0.033 * v, -0.203 * cos(a) - 0.019]
      }),
    )
    band(gold, 0.063, 0.158, 0.182, 0.008)
    for (let i = 0; i < 3; i++) {
      let y = -0.029 * i
      b.add(
        S,
        steel,
        grid(24, 2, (u, v) => {
          const a = (u - 0.5) * 3.34,
            r = 0.162 + 0.012 * i - 0.015 * v
          return [sin(a) * r, y + v * 0.04 - 0.032 * cos(a), cos(a) * (r + 0.02)]
        }),
      )
      for (let d of [-1, 1]) b.ball(S, gold, d * (0.124 + 0.009 * i), y - 0.004, 0.118, 0.009)
    }
    for (let d of [-1, 1]) {
      b.ball(S, gold, d * 0.154, 0.049, -0.01, 0.021, 0.037, 0.042)
      b.ball(S, iron, d * 0.171, 0.049, -0.01, 0.011, 0.019, 0.021)
      for (let j = 0; j < 6; j++)
        b.ball(P, ink, d * (0.031 + 0.014 * j), -0.018, -0.206 + 0.011 * j, 0.004, 0.027, 0.005)
    }
    b.tube(
      S,
      gold,
      [
        [0, 0.047, -0.196],
        [0, 0.18, -0.101],
        [0, 0.214, 0.004],
        [0, 0.16, 0.134],
        [0, 0.053, 0.182],
      ],
      0.013,
    )
    studs(0.087, 0.154, 0.179, 18, 0.0065)
    for (let d of [-1, 1]) {
      const s = boss ? 1 : 0.63
      if (!guardian || crest === 0) {
        b.tube(
          S,
          gold,
          [
            [d * 0.13, 0.04, 0.03],
            [d * 0.24 * s, 0.14, 0.06],
            [d * 0.31 * s, 0.27 * s, 0.134],
          ],
          0.033,
        )
        b.line(
          S,
          gold,
          [d * 0.31 * s, 0.27 * s, 0.134],
          [d * (regent ? 0.48 : 0.276) * s, 0.48 * s, 0.15],
          0.043,
          0.001,
        )
      }
      b.ball(
        M.glass,
        guardian?.sigil ?? (kind === 5 ? 0x71e6ff : regent ? 0xff3651 : 0xff9922),
        d * 0.061,
        0.038,
        -0.214,
        0.043,
        0.008,
        0.008,
      )
    }
    if (boss && (!guardian || crest === 0 || crest === 3))
      for (let i = 0; i < 11; i++) {
        let a = (i * tau) / 11
        b.line(
          S,
          gold,
          [sin(a) * 0.133, 0.094, cos(a) * 0.156],
          [sin(a) * 0.22, 0.31 + 0.12 * cos(a * 4), cos(a) * 0.22],
          0.049,
          0.002,
        )
      }
  }
  if (kind === 5) {
    b.ring(S, gold, 0, 0.12, 0.27, 0.423, 0.018)
    b.ring(M.glass, 0x75deff, 0, 0.12, 0.267, 0.391, 0.007)
    for (let i = -6; i < 7; i++) {
      const a = (pi * i) / 12,
        len = i % 2 ? 0.52 : 0.66
      b.line(
        S,
        gold,
        [0.391 * sin(a), 0.12 + 0.391 * cos(a), 0.267],
        [len * sin(a), 0.12 + len * cos(a), 0.269],
        0.025,
        0.001,
        5,
      )
      if (!(i % 2)) b.ball(M.glass, 0x7fdfff, 0.42 * sin(a), 0.12 + 0.42 * cos(a), 0.241, 0.016)
    }
  }
  if (guardian) {
    const flame = guardian.sigil
    const count = [5, 9, 13, 6, 11][kind - 6] ?? guardian.rays
    if (crest === 1) {
      // An organ-pipe mitre for the choir.
      for (let j = -4; j <= 4; j++) {
        const h = 0.79 - 0.101 * abs(j)
        b.cyl(S, j % 2 ? steel : gold, j * 0.081, 0.136 + h / 2, 0.186, 0.032, 0.045, h, 8)
        b.ball(M.glass, flame, j * 0.081, 0.139 + h, 0.184, 0.038, 0.08, 0.038)
      }
    } else if (crest === 4) {
      // Three nested crescents mounted behind a full veil.
      for (let j = 0; j < 3; j++) {
        const rad = 0.38 + j * 0.124
        const path = Array.from({ length: 21 }, (_, i) => [
          rad * sin(i * 0.22 - 2.2),
          0.394 - rad * cos(i * 0.22 - 2.2),
          0.28,
        ])
        b.tube(S, gold, path, 0.028, 24, 6)
        for (let k of [0, 20]) b.ball(M.glass, flame, ...path[k], 0.054)
      }
      for (let i = -4; i <= 4; i++)
        b.line(
          S,
          i % 2 ? gold : steel,
          [i * 0.036, 0.034, -0.185],
          [i * 0.048, -0.24 + 0.028 * abs(i), -0.174],
          0.016,
          0.007,
        )
    } else if (crest === 3) {
      // Crooked branches with luminous buds.
      for (let d of [-1, 1]) {
        b.tube(
          S,
          steel,
          [
            [d * 0.09, 0.06, 0.11],
            [d * 0.51, 0.23, 0.15],
            [d * 0.48, 0.39, 0.11],
            [d * 0.72, 0.74, 0.1],
          ],
          0.043,
          16,
        )
        for (let j = 0; j < 4; j++) {
          const x = d * (0.36 + j * 0.075),
            y = 0.19 + j * 0.111,
            dx = j % 2 ? -0.14 : 0.19
          b.line(S, gold, [x, y, 0.12], [x + dx * d, y + 0.34, 0.136], 0.052, 0.002)
          b.ball(M.glass, flame, x + dx * d, y + 0.34, 0.136, 0.021)
        }
      }
    } else if (crest === 5) {
      // Two fans of hammered plates.
      for (let d of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const a = 0.26 + i * 0.21,
            h = 0.74 - 0.053 * i
          b.line(
            S,
            i % 2 ? steel : gold,
            [0.143 * d, 0.071, 0.064],
            [d * (0.16 + h * sin(a)), 0.11 + h * cos(a), 0.17],
            0.09,
            0.002,
            4,
          )
          b.ball(M.glass, flame, d * (0.16 + h * sin(a)), 0.11 + h * cos(a), 0.17, 0.021)
        }
    } else
      for (let i = 0; i < count; i++) {
        const a = (i / (count - 1) - 0.5) * pi * 1.19
        const h = (kind === 6 ? 0.38 : kind === 9 ? 0.46 : 0.63) + 0.166 * cos(i * pi)
        b.line(
          S,
          gold,
          [sin(a) * 0.17, 0.092 + 0.17 * cos(a), 0.106],
          [h * sin(a), 0.13 + h * cos(a), 0.197],
          kind === 6 ? 0.076 : 0.041,
          0.003,
          6,
        )
        b.ball(M.glass, flame, 0.3 * sin(a), 0.132 + 0.3 * cos(a), 0.193, 0.024)
      }
    if (guardian.halo || kind === 8 || kind === 10 || kind === 7) {
      b.ring(S, gold, 0, 0.125, 0.205, 0.421, 0.017)
      b.ring(M.glass, flame, 0, 0.125, 0.2, 0.388, 0.007)
    }
    if (guardian.horns || kind === 6 || kind === 9)
      for (const d of [-1, 1])
        b.tube(
          S,
          steel,
          [
            [d * 0.112, 0.04, 0.12],
            [d * 0.38, 0.09, 0.129],
            [d * 0.41, 0.392, 0.12],
            [d * 0.31, 0.51, 0.131],
          ],
          0.058,
          12,
          8,
        )
  }
  if (guardian?.veil)
    for (const side of [-1, 1]) {
      for (let i = 0; i < guardian.veil; i++) {
        const x = side * (0.16 + i * 0.043)
        b.line(S, gold, [x, 0.143, 0.09], [x * 1.34, -0.21 - i * 0.041, 0.17], 0.014, 0.008)
        b.ball(M.glass, guardian.sigil, x * 1.34, -0.216 - i * 0.041, 0.17, 0.017, 0.056, 0.018)
      }
    }
  b.finish(head)
  const joints = []
  for (let d of [-1, 1]) {
    const thigh = group(hips, d * 0.124, -0.031, 0),
      shin = group(thigh, 0, -0.431, 0),
      foot = group(shin, 0, -0.412, 0)
    b.ball(P, ink, 0, -0.18, 0, 0.111, 0.254, 0.128)
    shell(
      steel,
      [
        [-0.39, 0.095, 0.108],
        [-0.21, 0.103, 0.113],
        [-0.07, 0.124, 0.13],
      ],
      12,
    )
    band(iron, -0.33, 0.106, 0.114)
    b.finish(thigh)
    b.ball(S, iron, 0, 0, 0, 0.102, 0.099, 0.106)
    b.ball(S, steel, 0, 0, -0.079, 0.104, 0.127, 0.072)
    b.ball(S, gold, d * 0.095, 0, 0, 0.025, 0.038, 0.033)
    shell(
      steel,
      [
        [-0.406, 0.067, 0.084],
        [-0.316, 0.063, 0.074],
        [-0.19, 0.086, 0.104],
        [-0.096, 0.091, 0.097],
        [-0.06, 0.071, 0.079],
      ],
      14,
    )
    for (let i of [-0.353, -0.124]) band(gold, i, i < -0.2 ? 0.075 : 0.097, i < -0.2 ? 0.084 : 0.111, 0.011)
    b.finish(shin)
    b.ball(P, hide, 0, -0.013, -0.042, 0.089, 0.079, 0.16)
    b.box(P, ink, 0, -0.073, -0.045, 0.159, 0.036, 0.28)
    for (let i = 0; i < 5; i++)
      b.ball(S, steel, 0, 0.003 - i * 0.009, -0.034 * i, 0.092, 0.073 - i * 0.009, 0.097)
    b.finish(foot)
    const arm = group(body, d * (kind ? 0.282 : 0.263), 0.505, 0),
      fore = group(arm, 0, -0.306, 0),
      hand = group(fore, 0, -0.293, 0)
    if (!kind) arm.scale.set(0.91, 1.02, 0.91)
    joints.push({ thigh, shin, foot, arm, fore, hand, d })
    b.ball(P, ink, 0, -0.13, 0, 0.095, 0.244, 0.104)
    b.ball(S, steel, 0, -0.003, 0, 0.159, 0.138, 0.179, null, 18)
    for (let j = 0; j < 4; j++) {
      let y = 0.049 - j * 0.077,
        r = 0.168 - 0.018 * j
      shell(steel, [
        [y - 0.062, r, r * 1.05],
        [y - 0.047, r, r * 1.06],
        [y + 0.03, r * 0.89, r * 0.94],
        [y + 0.054, r * 0.74, r * 0.86],
      ])
      band(j % 2 ? edge : gold, y - 0.056, r + 0.005, r * 1.08, 0.007)
      studs(y - 0.03, r * 0.995, r * 1.066, 12, 0.007)
    }
    b.ball(S, gold, d * 0.16, -0.059, 0, 0.036, 0.055, 0.047)
    if (boss)
      for (let j = 0; j < 4; j++)
        b.line(
          S,
          gold,
          [d * 0.087, 0.059, 0.09 - 0.066 * j],
          [d * (0.24 - 0.045 * j), 0.31 - 0.04 * j, 0.115 - 0.066 * j],
          0.052,
          0.001,
        )
    b.finish(arm)
    b.ball(S, iron, 0, 0.006, 0, 0.093, 0.101, 0.092)
    shell(steel, [
      [-0.285, 0.069, 0.068],
      [-0.233, 0.058, 0.061],
      [-0.121, 0.085, 0.083],
      [-0.058, 0.096, 0.09],
    ])
    for (let i = 0; i < 4; i++)
      band(i % 2 ? iron : gold, -0.254 + i * 0.065, 0.073 + 0.009 * i, 0.073 + 0.009 * i, 0.009)
    b.ball(S, steel, d * 0.062, 0, 0.024, 0.051, 0.088, 0.082)
    b.finish(fore)
    b.ball(P, ink, 0, -0.032, 0, 0.077, 0.088, 0.08)
    for (let j = 0; j < 4; j++) b.ball(S, steel, d * 0.036, -0.058 + j * 0.027, -0.026, 0.052, 0.017, 0.068)
    b.finish(hand)
  }
  // The two sovereigns carry different regalia and silhouettes.
  const vanes = []
  if (boss) {
    if (regent) {
      for (let d of [-1, 1]) {
        let wing = group(body, d * 0.164, 0.467, 0.156)
        vanes.push({ wing, d })
        const s = d
        b.tube(
          S,
          iron,
          [
            [0, 0, 0],
            [s * 0.42, 0.13, 0.04],
            [s * 0.78, 0.49, 0.09],
            [s * 1.01, 0.72, 0.18],
          ],
          0.067,
          14,
          8,
        )
        for (let j = 0; j < 17; j++) {
          const a = j / 16,
            h = 0.44 + a * 0.59,
            dx = 0.091 + 0.87 * a,
            y0 = 0.005 + 0.67 * a * a
          const long = 1.23 - 0.36 * a + 0.17 * sin(j * 5.31)
          let coords = (t) => {
            const x = dx + t * (0.48 + 0.72 * a) + 0.12 * sin(t * pi)
            const y = y0 + t * long * (1.68 * a - 1.24) - 0.14 * sin(t * pi)
            return [s * x, y, 0.085 + 0.211 * t + 0.1 * a - 0.25 * t * t]
          }
          for (let k = 0; k < 2; k++) {
            b.add(
              S,
              k ? 0x574658 : 0x342f43,
              grid(5, 9, (u, t) => {
                let [x, y, z] = coords(t)
                const v = (u - 0.5) * 0.26 * (1 - 0.92 * t * t)
                return [
                  x + s * v,
                  y - v * (a * 2 - 1) + k * 0.034,
                  z + (k ? 0.081 : 0) - 0.083 * sin(pi * u),
                ]
              }),
            )
          }
          b.tube(
            S,
            j % 3 ? 0xb28a4a : 0xf2be79,
            [0, 0.25, 0.5, 0.78, 1].map((t) => {
              const [x, y, z] = coords(t)
              return [x, y, z - 0.089]
            }),
            0.009,
            11,
            4,
          )
          if (j % 3 === 0) {
            let [x, y, z] = coords(0.9)
            b.line(M.glass, 0xff4024, [x, y, z - 0.091], coords(1), 0.012, 0.001)
          }
        }
        b.finish(wing)
      }
      for (let i = 0; i < 3; i++)
        b.ring(S, i === 1 ? iron : gold, 0, 0.813, 0.247, 0.482 + 0.046 * i, 0.011, null, 52)
      for (let i = 0; i < 32; i++) {
        let a = (i * pi) / 16,
          l = i % 4 === 0 ? 0.753 : 0.606
        b.line(
          S,
          gold,
          [0.471 * cos(a), 0.813 + 0.471 * sin(a), 0.247],
          [l * cos(a), 0.813 + l * sin(a), 0.247],
          0.025,
          0.002,
        )
        b.ball(M.glass, 0xff6633, 0.523 * cos(a), 0.813 + 0.523 * sin(a), 0.244, 0.012)
      }
    } else {
      if (guardian && crest !== 1 && crest !== 0) {
        for (let d of [-1, 1]) {
          for (let j = 0; j < 3 + crest; j++) {
            const a = j / (2 + crest),
              x = d * (0.38 + a * 0.2),
              y = 0.54 - a * 0.16
            b.line(
              S,
              j % 2 ? gold : steel,
              [x, y, 0.155],
              [x + d * (0.32 + 0.09 * sin(j + kind)), y + 0.55 - a * 0.61, 0.23],
              0.11,
              0.004,
              5,
            )
            b.ball(M.glass, guardian.sigil, x, y, 0.054, 0.024)
          }
        }
      } else
        for (let d of [-1, 1]) {
          b.tube(
            S,
            0xad8342,
            [
              [0, 0.57, 0.132],
              [d * 0.241, 0.794, 0.132],
              [d * 0.52, 0.91, 0.131],
              [d * 0.72, 1.11, 0.14],
            ],
            0.041,
          )
          for (let k = 0; k < 3; k++) {
            let x = d * (0.441 + 0.122 * k),
              y = 0.592 - k * 0.108
            b.line(S, gold, [x, 0.845 + 0.071 * k, 0.14], [x, y, 0.14], 0.009)
            b.add(
              S,
              gold,
              lathe(
                [
                  [-0.18, 0.091],
                  [-0.151, 0.069],
                  [-0.039, 0.048],
                  [0, 0.01],
                ],
                10,
              ),
              x,
              y,
              0.14,
            )
            b.ball(S, iron, x, y - 0.19, 0.14, 0.026)
          }
        }
      b.add(
        S,
        guardian?.steel ?? 0x6c5942,
        lathe(
          [
            [0.49, 0.42, 0.312],
            [0.535, 0.4, 0.3],
            [0.618, 0.294, 0.268],
            [0.68, 0.186, 0.174],
          ],
          32,
          ([x, y, z], a) => [x, y + 0.014 * sin(a * 15), z],
        ),
      )
      for (let i = 0; i < 29; i++) {
        let a = (tau * i) / 29
        b.line(
          S,
          gold,
          [0.29 * sin(a), 0.62, 0.26 * cos(a)],
          [0.421 * sin(a), 0.49, 0.314 * cos(a)],
          0.008,
          0.019,
        )
      }
    }
    for (let d of [-1, 1]) {
      b.tube(
        S,
        gold,
        [
          [0, 0.41, -0.24],
          [d * 0.13, 0.442, -0.211],
          [d * 0.29, 0.537, -0.169],
        ],
        0.016,
      )
      for (let j = 0; j < 9; j++)
        b.ball(S, gold, d * j * 0.031, 0.264 + 0.177 * (j / 8) ** 2, -0.21 + j * 0.006, 0.019)
    }
    b.ball(
      M.glass,
      kind === 5 ? 0x9ee4ff : regent ? 0xff1232 : 0xffac33,
      0,
      0.394,
      -0.236,
      0.05,
      0.081,
      0.037,
    )
    b.finish(body)
  }
  // Heraldic shield
  const shield = group(joints[0].hand, -0.072, -0.017, 0)
  shield.rotation.y = -1.15
  if (kind !== 4) {
    b.ball(S, iron, 0, 0, 0, 0.318, 0.417, 0.083, null, 24)
    for (let r of [0.293, 0.26, 0.116, 0.086])
      b.ring(S, gold, 0, 0, 0.054 + (r < 0.2 ? 0.036 : 0), r, 0.011, null, 32, 1.29)
    b.ball(S, gold, 0, 0, 0.084, 0.073, 0.085, 0.044)
    for (let j = 0; j < 16; j++) {
      let a = (tau * j) / 16
      b.ball(S, edge, 0.277 * sin(a), 0.36 * cos(a), 0.057, 0.01)
      b.line(
        S,
        gold,
        [0.09 * sin(a), 0.123 * cos(a), 0.09],
        [0.237 * sin(a), 0.301 * cos(a), 0.07],
        0.013,
        0.002,
      )
    }
    b.finish(shield)
  }
  const blade = group(joints[1].hand, 0, -0.035, 0)
  b.cyl(P, hide, 0, -0.028, 0, 0.033, 0.033, 0.402)
  for (let i = 0; i < 12; i++) b.cyl(S, i % 4 ? iron : gold, 0, -0.193 + 0.028 * i, 0, 0.035, 0.035, 0.008)
  b.ball(S, gold, 0, -0.272, 0, 0.058, 0.075, 0.055)
  b.ball(S, iron, 0, 0.167, 0, 0.063, 0.061, 0.061)
  for (let d of [-1, 1]) {
    b.tube(
      S,
      gold,
      [
        [0, 0.154, 0],
        [d * 0.114, 0.137, 0],
        [d * 0.212, 0.19, 0],
        [d * 0.253, 0.259, 0],
      ],
      0.021,
      12,
    )
    b.line(S, gold, [d * 0.225, 0.21, 0], [d * 0.275, 0.322, 0], 0.03, 0.002)
  }
  const length = boss ? 1.78 : 1.36
  const width = boss ? 0.118 : 0.059
  shell(
    edge,
    [
      [0.16, width, 0.024],
      [0.275, width * 1.2, 0.022],
      [0.34, width, 0.023],
      [length - 0.156, width * 0.59, 0.012],
      [length, 0.001, 0.001],
    ],
    4,
  )
  for (let d of [-1, 1]) b.line(S, iron, [0, 0.254, d * 0.023], [0, length - 0.15, d * 0.012], 0.008, 0.002)
  if (regent)
    for (let d of [-1, 1])
      b.line(M.glass, 0xf32612, [d * 0.072, 0.291, 0.005], [0, length - 0.02, 0.003], 0.014, 0.004)
  b.finish(blade)
  const tip = group(blade, 0, length, 0)
  const pattern = guardian?.cloth ?? kind
  if (!cloths.has(pattern))
    cloths.set(
      pattern,
      M.paint(
        cloth(guardian?.cloth ?? ['#951529', '#29303b', '#213c44', '#381927', '#560d28', '#174366'][kind]),
      ),
    )
  const capeGeo = grid(36, 32, (u, v) => [u, v, 0]),
    cape = new T.Mesh(capeGeo, cloths.get(pattern))
  capeGeo.setAttribute(
    'color',
    new T.Float32BufferAttribute(Array(capeGeo.attributes.position.count * 3).fill(1), 3),
  )
  if (kind === 0) root.add(cape)
  else body.add(cape)
  cape.frustumCulled = false
  const fringe = Array.from({ length: 37 }, () => rnd(0, 0.087))
  const simulate = kind === 0 ? mantle(root, hips, body, joints, capeGeo, fringe) : null
  let low = 0,
    gait = 0,
    moving = 0
  function pose(t, dt, state) {
    const { speed = 0, act = '', phase = 0, block = false, back = 1, side = 0 } = state
    let a = phase,
      roll = act === 'roll' ? sin(a * pi) : 0,
      jump = act === 'jump' ? sin(a * pi) : 0,
      hurt = act === 'hurt' ? sin(a * pi) : 0
    const dead = act === 'dead' ? clamp(a) : 0,
      guard = block ? 1 : 0,
      drink = act === 'drink' ? sin(pi * a) : 0
    const stagger = act === 'stun' ? clamp(a * 7) * clamp((1 - a) * 5) : 0
    const recoil = act === 'step' ? sin(pi * a) : 0
    low = mix(low, state.crouch ? 1 : 0, 1 - Math.exp(-dt * 14))
    const strike = [
      'rush',
      'riposte',
      'cut',
      'slash',
      'power',
      'smash',
      'nova',
      'counter',
      'plunge',
    ].includes(act)
    const heavy = strike && act !== 'cut' && act !== 'slash',
      dir = act === 'slash' ? -1 : 1
    const wind = strike ? clamp(a / (heavy ? 0.54 : 0.32)) : 0,
      thrust = strike ? clamp((a - (heavy ? 0.51 : 0.28)) / (heavy ? 0.22 : 0.26)) : 0
    const relax = 1 - clamp((a - 0.73) / 0.27),
      swing = (wind - thrust * 2) * relax
    const ext = sin(thrust * pi),
      pull = (wind - thrust) * relax,
      effort = sin(pi * a) * (strike ? 1 : 0)
    moving = mix(moving, clamp(speed / 3.7), 1 - Math.exp(-dt * 15))
    const run = clamp((speed - 3.65) / 3.45),
      walk = moving * (1 - roll) * (1 - dead)
    gait += dt * (6.55 + speed * 1.019) * (speed > 0.1 ? 1 : 0)
    const breath = sin(t * 2.64) * 0.013
    hips.position.y =
      0.973 -
      0.272 * stagger -
      0.128 * recoil -
      0.256 * low -
      abs(sin(gait)) * 0.048 * walk -
      0.374 * roll -
      0.19 * jump -
      0.134 * effort -
      0.706 * dead
    hips.rotation.x = (act === 'roll' ? -tau * a : 0) + dead * 1.51
    body.rotation.set(
      -0.05 -
        0.61 * stagger +
        0.13 * recoil -
        0.46 * low +
        breath -
        0.25 * run -
        0.13 * walk -
        0.42 * roll -
        0.33 * ext +
        0.31 * hurt -
        0.22 * guard,
      0.09 + 0.093 * walk * sin(gait) + dir * swing * 0.89,
      -0.05 * walk * cos(gait) + 0.12 * hurt - 0.11 * effort,
    )
    head.rotation.set(
      0.048 - 0.38 * stagger + 0.31 * low + 0.21 * run + 0.1 * walk - 0.39 * roll + 0.38 * drink,
      -body.rotation.y * 0.59 + 0.04 * sin(t * 1.6),
      0,
    )
    for (let { thigh, shin, foot, arm, fore, hand, d } of joints) {
      let step = sin(gait) * d * walk,
        flex = max(0, -cos(gait) * d) * walk
      thigh.rotation.set(
        0.095 +
          0.62 * stagger +
          0.36 * recoil +
          0.697 * low +
          step * (0.52 + run * 0.21) * back +
          0.31 * flex +
          roll * 1.26 +
          jump * (d > 0 ? 0.97 : 0.42) +
          effort * (d > 0 ? 0.55 : 0.08),
        0,
        d * (0.053 + 0.14 * effort) + step * 0.39 * side,
      )
      shin.rotation.x =
        -0.18 -
        1.42 * stagger -
        0.72 * recoil -
        1.39 * low -
        flex * (0.85 + 0.41 * run) -
        roll * 1.62 -
        jump * 0.72 -
        effort * 0.42
      foot.rotation.x = 0.08 + 0.68 * stagger + 0.627 * low - step * 0.29 + 0.29 * flex
      arm.rotation.set(
        -0.25 + 0.54 * stagger - step * (0.29 + run * 0.22) + 0.12 * run - 0.24 * roll,
        0,
        d * (0.178 + 0.045 * walk + 0.042 * roll),
      )
      fore.rotation.set(0.41 + 0.22 * walk + 1.01 * roll, 0, 0)
      if (d === 1) {
        arm.rotation.x += effort * 0.81 + 0.69 * ext + pull * (heavy ? 1.37 : 0.47)
        arm.rotation.z += effort * 0.53 * dir * swing
        fore.rotation.x += pull * 0.6 + 0.12 * ext
        if (act === 'riposte' || act === 'rush') {
          arm.rotation.x += 0.42 * ext
          fore.rotation.x -= 0.37 * ext
        }
      } else {
        arm.rotation.x += guard * 0.97 + drink * 0.76
        arm.rotation.z -= 0.18 * effort
        fore.rotation.x += 0.71 * guard + 1.53 * drink
      }
    }
    shield.visible = drink < 0.16
    shield.rotation.y = -1.21 - 1.49 * guard
    blade.rotation.set(-0.39 - 0.13 * walk - 0.96 * effort + 0.73 * pull, -0.35, 0, 'ZXY')
    blade.rotation.z = -2.055 * (1 - effort) - 0.42 * walk + 0.56 * ext - dir * swing * 0.85
    if (roll) blade.rotation.x = -1.96 + 2.13 * roll
    for (let { wing, d } of vanes) {
      wing.rotation.y = -d * (0.38 + 0.119 * sin(t * 2.1) + 0.31 * ext - 0.21 * pull)
      wing.rotation.z = d * (0.067 * sin(t * 2.1) + 0.47 * pull - 0.28 * ext - 0.64 * dead)
    }
    if (simulate) return simulate(t, dt, state, Math.min(1, roll * 1.8 + dead))
    // Distant enemies use a lower-cost procedural drape.
    const positions = capeGeo.attributes.position
    for (let j = 0; j <= 32; j++) {
      let v = j / 32,
        f = 1 - v,
        k = f * f
      for (let i = 0; i <= 36; i++) {
        let u = i / 36,
          x = u - 0.5,
          sway = sin(5 * u + 2.2 * t - 5 * f)
        let fold =
          (sin(u * 28 + 1.8 * f + sway * 0.53) * 0.048 + 0.018 * sin(u * 52 + f * 1.6)) * mix(0.42, 1, f)
        positions.setXYZ(
          j * 37 + i,
          x * (0.486 + f * 0.524) - k * (0.15 + 0.137 * sin(t * 2.3 - f * 2) + side * 0.59) + fold * f,
          0.59 -
            f * (1.337 + fringe[i] * (k * k)) +
            0.096 * abs(x) * 2 * k +
            k * (0.061 * sway + moving * 0.34 + run * 0.1 + roll * 0.49),
          0.212 +
            0.14 * f +
            low * 0.24 * f +
            fold +
            0.063 * cos(u * 17 + f * 4) * f +
            0.117 * sway * k +
            moving * f * (0.79 + 0.13 * cos(t * 7 - f * 3)) -
            0.058 * x * x,
        )
      }
    }
    positions.needsUpdate = true
    capeGeo.computeVertexNormals()
  }
  pose(0, 0, {})
  return { root, head, pose, tip, blade }
}
