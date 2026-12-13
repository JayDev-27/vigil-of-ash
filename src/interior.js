import { directions, opening } from './architecture.js'
import { fire } from './fx.js'
import * as T from 'three'
import { Batch, group, grid, lathe, canvas, pi, tau, sin, cos, clamp, mix } from './mesh.js'
import { cloth, glass, rose } from './ornament.js'
import { BASE, guardians } from './rooms.js'
import { portal } from './thresholds.js'

const oak = 0x785035,
  ebony = 0x39231a,
  honey = 0xaa7141,
  stone = 0xb6aa96,
  chalk = 0xded0ac,
  bronze = 0xa06c39,
  gold = 0xdab16b,
  iron = 0x433836,
  wax = 0xf5db99,
  red = 0x712219
const palette = [0x723629, 0x354953, 0x5d4731, 0x443038, 0x475244, 0x55424a]
function stream(seed) {
  return (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return mix(a, b, seed / 4294967296)
  }
}
function runner() {
  return canvas(512, 1024, (c, w, h) => {
    const rng = stream(93)
    c.fillStyle = '#f1d7c9'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#fff2b3'
    for (let x of [5, 11, 34, 40, 60, 68]) {
      c.lineWidth = x === 34 ? 6 : 2
      c.strokeRect(x, x, w - 2 * x, h - 2 * x)
    }
    function star(x, y, r) {
      c.beginPath()
      for (let j = 0; j < 17; j++) {
        const a = (j * pi) / 8
        const v = j % 2 ? 0.52 * r : r
        c.lineTo(x + cos(a) * v, y + sin(a) * v)
      }
      c.stroke()
    }
    for (let d of [23, 489]) for (let i = 1; i < 32; i++) star(d, i * 32, 11)
    for (let i = 0; i < 3; i++) {
      const x = 256,
        y = 230 + i * 282
      for (let r of [144, 130, 103, 62, 27]) star(x, y, r)
      for (let j = 0; j < 8; j++) star(x + cos((j * pi) / 4) * 92, y + sin((j * pi) / 4) * 92, 22)
    }
    for (let i = 0; i < 36000; i++) {
      c.fillStyle = rng() > 0.5 ? '#150c0b38' : '#ffdf9719'
      c.fillRect(rng(0, w), rng(0, h), rng(1, 8), rng(1, 4))
    }
  })
}
export function interior(app) {
  const { scene, M, U } = app
  const textiles = ['#611526', '#1c4055', '#33402c', '#481c45'].map((c) => M.paint(cloth(c)))
  const panes = M.paint(glass(), 2.41),
    rosePane = M.paint(rose(), 2.97),
    rug = M.paint(runner())
  let active = null,
    root,
    animate
  return (t, dt, game) => {
    const r = game.room
    if (active !== r) {
      if (root) {
        scene.remove(root)
        root.traverse((o) => {
          if (o.geometry) o.geometry.dispose()
          if (o.userData.own) o.material.dispose()
        })
        root = null
      }
      active = r
      if (r) {
        root = group(scene, 0, BASE, 0)
        animate = furnish(root, M, U, r, game.s, { textiles, panes, rosePane, rug })
      }
    }
    if (r) animate(t, dt, game.dormant)
  }
}
function furnish(root, M, U, r, state, art) {
  const { w, d, cut, lift, seed, style } = r
  const { rock: R, paving: F, wall: W, plain: P, steel: S, glass: G, branch: Twood } = M
  const { panes, rosePane, rug } = art
  const timber = r.ship != null || r.group === 'village' || style === 'mill'
  const chapel = style === 'chapel'
  const fabric = art.textiles[seed % 4],
    rng = stream(seed)
  const b = new Batch(),
    lights = [],
    flicker = [],
    moving = []
  const H = r.ceiling,
    L = lift
  const stoneTint =
    r.id === 'light'
      ? 0x477f9a
      : r.id === 'lantern'
        ? 0x964b42
        : [0xbaa992, 0x9798ab, 0x9d8372, 0xa7a692, 0x97756b, 0x66818d, 0x96806e][r.index % 7]
  const plane = new T.PlaneGeometry()
  const ln = (x, y, z, watts = 1, cold = false) => lights.push([x, y, z, watts, cold])
  function ring(x, y, z, r, t = 0.04, m = S, c = gold) {
    b.ring(m, c, x, y, z, r, t, [pi / 2, 0, 0], 36)
  }
  function candle(x, y, z, k = 1) {
    b.cyl(S, bronze, x, y + 0.052 * k, z, 0.105 * k, 0.147 * k, 0.09 * k, 8)
    b.cyl(P, wax, x, y + 0.227 * k, z, 0.065 * k, 0.09 * k, 0.34 * k, 8)
    b.cyl(P, iron, x, y + 0.41 * k, z, 0.011, 0.012, 0.07, 5)
    b.ball(G, 0xffb02d, x, y + 0.51 * k, z, 0.048 * k, 0.121 * k, 0.047 * k, null, 7)
  }
  function pillar(x, y, z, h, rad = 0.3) {
    const mat = timber ? Twood : R
    if (timber) b.box(mat, oak, x, y + h / 2, z, rad * 1.71, h, rad * 1.71)
    else b.cyl(mat, stone, x, y + h / 2, z, rad * 0.85, rad, h, 10)
    for (let [v, size] of [
      [0.014, 1.46],
      [0.055, 1.22],
      [0.102, 1],
      [0.89, 1],
      [0.936, 1.29],
      [0.976, 1.51],
    ]) {
      b.cyl(
        v === 0.89 || v === 0.102 ? S : mat,
        timber ? bronze : chalk,
        x,
        y + v * h,
        z,
        size * rad,
        size * rad * 1.07,
        rad * 0.51,
        10,
      )
    }
    if (!timber)
      for (let j = 0; j < 6; j++) {
        let a = (j * pi) / 3
        b.cyl(
          R,
          chalk,
          x + 0.91 * rad * sin(a),
          y + h * 0.498,
          z + 0.91 * rad * cos(a),
          rad * 0.084,
          rad * 0.144,
          h * 0.83,
          6,
        )
      }
  }
  function vault(x, y, z, a, height, size = 0.12) {
    for (let q of [-1, 1]) {
      const path = Array.from({ length: 13 }, (_, i) => {
        const u = (i * pi) / 36
        return [x + q * a * (2 * cos(u) - 1), y + (height * sin(u)) / 0.866, z]
      })
      b.tube(timber ? Twood : R, timber ? oak : chalk, path, size, 18, 7)
    }
    b.ball(S, bronze, x, y + height, z, size * 1.65)
  }
  function window(x, y, z, a, h) {
    const wide = a * 0.79
    b.box(R, 0x534636, x, y + h * 0.5, z, 2 * a + 0.14, h + 0.41, 0.13)
    b.add(
      panes,
      r.id === 'light'
        ? 0x69ffff
        : r.id === 'lantern'
          ? 0xff6466
          : style === 'forge'
            ? 0xff9e65
            : seed % 2
              ? 0xfce5d3
              : 0xa0e2ff,
      plane,
      x,
      y + h * 0.5,
      z + 0.09,
      1.68 * a,
      h,
      1,
    )
    for (let j of [-1, 1]) pillar(x + j * a, y - 0.14, z + 0.135, h + 0.34, 0.116)
    for (let j = -1; j <= 1; j++)
      b.box(S, iron, x + j * wide * 0.51, y + h * 0.5, z + 0.13, 0.051, h, 0.081)
    for (let j of [0.24, 0.52, 0.78]) b.box(S, bronze, x, y + h * j, z + 0.149, wide * 2, 0.052, 0.084)
    vault(x, y + h * 0.8, z + 0.17, a, 0.203 * h, 0.087)
    b.box(R, chalk, x, y - 0.12, z + 0.13, 2 * a + 0.47, 0.21, 0.52)
  }
  function roseWindow(x, y, z, a) {
    b.add(rosePane, 0xffddab, plane, x, y, z, a * 2, a * 2, 1)
    for (let i = 0; i < 5; i++)
      b.ring(
        i % 2 ? S : R,
        i % 2 ? gold : stone,
        x,
        y,
        z + 0.07,
        a * (0.98 + 0.057 * i),
        a * 0.038,
        null,
        56,
      )
    for (let j = 0; j < 16; j++) {
      const v = (tau * j) / 16
      b.line(
        S,
        bronze,
        [x + 0.22 * a * sin(v), y + 0.22 * a * cos(v), z + 0.086],
        [x + 0.966 * a * sin(v), y + 0.966 * a * cos(v), z + 0.089],
        0.018,
        0.037,
        5,
      )
      b.ring(S, gold, x + 0.79 * a * sin(v), y + 0.79 * a * cos(v), z + 0.082, 0.13 * a, 0.023, null, 14)
    }
    b.ring(S, gold, x, y, z + 0.09, a * 0.239, 0.067)
  }
  function shelf(x, y, z) {
    b.box(Twood, ebony, x, y + 1.49, z, 2.55, 2.98, 0.18)
    for (let side of [-1, 1]) b.box(Twood, oak, x + side * 1.24, y + 1.5, z + 0.19, 0.111, 3, 0.57)
    for (let j = 0; j <= 5; j++) {
      b.box(Twood, oak, x, y + 0.15 + j * 0.551, z + 0.19, 2.59, 0.1, 0.64)
      for (let u = -1.09; j < 5 && u < 1.09;) {
        const wide = rng(0.092, 0.235),
          h = rng(0.319, 0.477)
        b.box(
          P,
          palette[Math.floor(rng(0, palette.length))],
          x + u,
          y + 0.203 + j * 0.551 + h * 0.5,
          z + 0.26,
          wide - 0.009,
          h,
          0.387,
        )
        for (let k of [0.06, h - 0.06])
          b.box(S, bronze, x + u, y + 0.203 + j * 0.551 + k, z + 0.46, wide * 0.83, 0.018, 0.026)
        u += wide
      }
    }
  }
  function barrel(x, z, k) {
    b.add(
      Twood,
      oak,
      lathe(
        [
          [0, 0.37],
          [0.54, 0.481],
          [1.09, 0.38],
        ],
        12,
      ),
      x,
      0,
      z,
      k,
      k,
      k,
    )
    b.cyl(Twood, oak, x, k * 1.09, z, 0.38 * k, 0.38 * k, 0.04, 12)
    for (let v of [0.092, 0.28, 0.865, 1.036])
      ring(x, v * k, z, (0.37 + 0.117 * sin(v * 2.88)) * k, 0.036, S, iron)
  }
  function table(x, z, books = false) {
    for (let s of [-1, 1])
      for (let c of [-1, 1]) b.cyl(Twood, oak, x + s * 1.21, 0.5, z + c * 0.397, 0.089, 0.126, 1, 8)
    for (let j = -2; j <= 2; j++) b.box(Twood, j % 2 ? oak : honey, x, 1, z + 0.24 * j, 2.85, 0.14, 0.231)
    for (let j = -1; j <= 1; j++) {
      if (books) {
        b.box(P, 0xcaa36c, x + 0.746 * j, 1.109, z, 0.57, 0.048, 0.44, [0, rng(-0.21, 0.21), 0])
        b.box(P, red, x + 0.746 * j, 1.149, z, 0.61, 0.039, 0.48)
      } else {
        b.cyl(S, bronze, x + 0.71 * j, 1.12, z, 0.245, 0.18, 0.08, 16)
        b.cyl(S, gold, x + 0.71 * j + 0.24, 1.245, z + 0.27, 0.079, 0.026, 0.34)
        for (let i = 0; i < 4; i++)
          b.ball(
            P,
            i % 2 ? 0xa44121 : 0x8b913e,
            x + 0.71 * j + rng(-0.11, 0.11),
            1.19 + i * 0.027,
            z + rng(-0.13, 0.13),
            0.088,
          )
      }
    }
    candle(x - 1.21, 1.08, z)
    candle(x + 1.21, 1.08, z)
  }
  function hearth() {
    b.box(W, stone, 0, 1.39, 0, 3.08, 2.8, 0.55)
    b.box(P, 0x1f1615, 0, 0.79, 0.31, 2.09, 1.47, 0.23)
    for (let s of [-1, 1]) pillar(1.22 * s, 0, 0.47, 1.82, 0.217)
    b.box(R, chalk, 0, 1.97, 0.42, 3.1, 0.277, 0.98)
    const f = new T.Mesh(
      new T.PlaneGeometry(2.34, 1.79),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { time: { value: 0 }, blue: { value: r.id === 'light' ? 1 : 0 } },
        blending: T.AdditiveBlending,
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: fire,
      }),
    )
    f.position.set(0, 0.92, 0.746).applyMatrix4(b.base)
    f.quaternion.setFromRotationMatrix(b.base)
    f.userData.own = true
    root.add(f)
    flicker.push(f)
    for (let j = -4; j <= 4; j++)
      b.ball(G, j % 2 ? 0xff3708 : 0xff8021, j * 0.18, 0.17, 0.669, 0.13, rng(0.11, 0.22), 0.18, null, 7)
    b.line(Twood, ebony, [-0.97, 0.19, 0.81], [0.91, 0.25, 0.91], 0.125)
    for (let i = -2; i <= 2; i++) candle(i * 0.54, 2.11, 0.521, rng(0.62, 1.24))
  }
  function shrine() {
    b.box(R, chalk, 0, 0.565, 0.38, 2.52, 1.11, 0.89)
    for (let y of [0.15, 1, 1.15]) b.box(S, bronze, 0, y, 0.37, 2.69, 0.088, 1.02)
    for (let i = -4; i <= 4; i++) candle(i * 0.26, 1.2, 0.654, rng(0.7, 1.76))
    b.ring(S, gold, 0, 2.28, 0.16, 0.836, 0.048)
    for (let j = 0; j < 18; j++)
      b.line(
        S,
        gold,
        [0.83 * sin((j * pi) / 9), 2.28 + 0.83 * cos((j * pi) / 9), 0.16],
        [1.04 * sin((j * pi) / 9), 2.28 + 1.04 * cos((j * pi) / 9), 0.16],
        0.041,
        0.007,
      )
    b.ball(G, 0x7aefff, 0, 2.29, 0.21, 0.141, 0.276, 0.141)
  }
  function bed() {
    b.box(Twood, ebony, 0, 0.352, 0.62, 2.91, 0.61, 1.3)
    b.box(P, 0xc5b79e, 0, 0.762, 0.62, 2.81, 0.33, 1.23)
    b.box(P, accent, 0.37, 0.957, 0.62, 1.97, 0.104, 1.29)
    b.ball(P, 0xe3d4bc, -0.91, 0.976, 0.63, 0.41, 0.164, 0.47)
    for (let x of [-1.41, 1.41])
      for (let z of [0, 1.26]) {
        b.cyl(Twood, oak, x, 1.31, z, 0.06, 0.111, 2.62)
        b.ball(S, gold, x, 2.64, z, 0.127)
      }
    b.box(P, accent, 0, 2.55, 0.63, 2.89, 0.13, 1.3)
  }
  function greenery() {
    for (let k = -1; k < 2; k++) {
      let x = k * 0.859
      b.cyl(R, 0x985637, x, 0.43, 0.59, 0.287, 0.166, 0.84, 9)
      ring(x, 0.84, 0.59, 0.291, 0.048, S, bronze)
      for (let j = 0; j < 14; j++) {
        const a = (tau * j) / 14
        b.ball(
          P,
          j % 2 ? 0x557347 : 0x879652,
          x + 0.19 * sin(a),
          1.11,
          0.59 + 0.19 * cos(a),
          0.131,
          rng(0.361, 0.78),
          0.092,
          [0.42 * cos(a), 0, -0.44 * sin(a)],
        )
      }
    }
  }
  function folio() {
    b.cyl(Twood, oak, 0, 0.55, 0, 0.137, 0.219, 1.09)
    b.cyl(S, bronze, 0, 0.08, 0, 0.28, 0.53, 0.13)
    b.box(Twood, honey, 0, 1.14, 0, 1.42, 0.091, 0.89, [0.29, 0, 0])
    for (let d of [-1, 1]) {
      b.box(P, 0xefdaa1, d * 0.289, 1.22, 0, 0.58, 0.11, 0.741, [0.29, 0, d * 0.06])
      for (let j = 0; j < 8; j++) {
        let z = (j - 3.5) * 0.062
        b.box(P, 0x442819, d * 0.28, 1.287 - z * 0.31, z, 0.321 + rng(0.013, 0.119), 0.008, 0.012, [
          0.29,
          0,
          d * 0.06,
        ])
      }
    }
    candle(0.584, 1.27, -0.23)
  }
  const accent = palette[r.index % palette.length]
  const patron = guardians[r.boss]
  const blueHour = r.ship === 1 || ['observatory', 'vault', 'garden'].includes(style) || r.id === 'light'
  const fixture = patron.sigil
  const { size, cells, index } = r,
    half = size / 2
  const open = () => !!state.passages[r.id]
  let slab
  const roofMat = timber ? Twood : R
  const plaster = r.ship == null && timber && index % 3 !== 0
  const wallMat = plaster ? R : timber ? Twood : W
  const floorMat = timber ? Twood : F
  const wallTint = plaster
    ? index % 2
      ? 0xe1c197
      : 0xbbac98
    : timber
      ? [oak, 0x70482e, 0x896042][index % 3]
      : stoneTint

  const high = style === 'observatory' || chapel || style === 'archive'
  function lamp(x, y, z, k, metal = bronze) {
    b.cyl(S, metal, x, y + 0.35 * k, z, 0.039 * k, 0.31 * k, 0.34 * k, 8)
    b.cyl(G, fixture, x, y, z, 0.17 * k, 0.16 * k, 0.45 * k, 8)
    b.cyl(S, metal, x, y - 0.29 * k, z, 0.239 * k, 0.04 * k, 0.205 * k, 8)
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6
      b.line(
        S,
        metal,
        [x + 0.207 * k * sin(a), y + 0.22 * k, z + 0.207 * k * cos(a)],
        [x + 0.179 * k * sin(a), y - 0.21 * k, z + 0.179 * k * cos(a)],
        0.021 * k,
      )
    }
  }
  function pendant(x, h, z, top, k) {
    b.line(S, iron, [x, top, z], [x, h, z], 0.036)
    for (let i = 0; i < Math.min(9, (top - h) / 0.26); i++)
      b.ring(S, bronze, x, h + 0.36 + i * 0.26, z, 0.096, 0.021, [0, (i * pi) / 2, 0], 10, 1.43)
    lamp(x, h, z, k)
  }
  function wheel(x, y, z, radius, teeth, clock) {
    b.ring(S, bronze, x, y, z, radius, 0.128, null, 48)
    b.ring(S, gold, x, y, z + 0.09, radius * 0.862, 0.028, null, 36)
    for (let i = 0; i < teeth; i++) {
      const a = (tau * i) / teeth
      b.box(
        S,
        i % 3 ? bronze : gold,
        x + (radius + 0.084) * sin(a),
        y + (radius + 0.084) * cos(a),
        z,
        0.113,
        0.258,
        0.212,
        [0, 0, -a],
      )
      if (i % 4 === 0)
        b.line(
          clock ? S : Twood,
          clock ? gold : honey,
          [x, y, z],
          [x + radius * sin(a), y + radius * cos(a), z],
          clock ? 0.039 : 0.094,
        )
    }
    b.cyl(S, brassColor, x, y, z, 0.17, 0.22, 0.5, 12, [pi / 2, 0, 0])
    if (clock)
      for (let j = 0; j < 2; j++)
        b.line(
          S,
          gold,
          [x, y, z + 0.28],
          [x + (j ? 0.21 : -0.42) * radius, y + (j ? 0.78 : 0.32) * radius, z + 0.28],
          0.06,
          0.017,
        )
  }
  const brassColor = 0xd19b57
  function organ(count) {
    for (let j = -count; j <= count; j++) {
      const x = j * 0.27,
        h = 1.7 + 0.99 * (1 + cos(j * 0.55))
      b.cyl(S, j % 2 ? brassColor : bronze, x, h * 0.5 + 0.47, 0.31, 0.116, 0.128, h, 12)
      for (let dh of [h + 0.46, 0.62]) b.cyl(S, gold, x, dh, 0.31, 0.137, 0.144, 0.1)
    }
    b.box(Twood, ebony, 0, 0.54, 0.53, count * 0.57, 0.94, 0.67)
    for (let j = -18; j <= 18; j++)
      b.box(P, j % 3 ? chalk : iron, j * 0.071, 1.04, 0.73, 0.065, 0.04, j % 3 ? 0.29 : 0.22)
  }
  function bell(x, h, z, k) {
    b.line(S, iron, [x, h + 1.17 * k, z], [x, H - 0.12, z], 0.084)
    b.add(
      S,
      brassColor,
      lathe(
        [
          [0, 1],
          [0.11, 1],
          [0.19, 0.89],
          [0.5, 0.71],
          [1, 0.6],
          [1.21, 0.31],
          [1.23, 0.06],
        ],
        36,
      ),
      x,
      h,
      z,
      k,
      k,
      k,
    )
    for (const [dy, dr] of [
      [0, 1],
      [0.2, 0.9],
      [0.8, 0.68],
    ])
      ring(x, h + k * dy, z, k * dr, 0.038)
    b.ball(S, bronze, x, h - 0.11 * k, z, 0.171 * k)
  }
  function detail(c, j, focus) {
    const t = (c.n * 7 + j * 17 + index) % 13
    const h = c.hidden ? 4.18 : H
    if (c.hidden) {
      if (t % 2 === 0) {
        b.box(R, stone, 0, 1.39, 0.21, 0.84, 0.15, 0.56)
        candle(0, 1.47, 0.42, 1.17)
      }
      if (t % 5 === 1) barrel(-0.6, 0.37, 0.78)
      for (let side of [-1, 1]) pillar(side * (half - 0.47), 0, 0.16, h - 0.02, 0.16)
      return
    }
    if (r.ship != null) {
      // Frames, riveted portholes and fittings follow the hull's curved ribs.
      for (const side of [-1, 1]) {
        const sx = side * (half - 0.34)
        b.tube(
          Twood,
          ebony,
          [
            [sx * 0.8, 0.13, 0.3],
            [sx, 1.31, 0.18],
            [sx, h - 1.22, 0.17],
            [sx * 0.64, h - 0.17, 0.22],
          ],
          0.17,
          11,
          7,
        )
        lamp(sx * 0.9, 2.58, 0.49, 0.76)
      }
      for (let y of [0.37, h - 0.43]) b.box(Twood, ebony, 0, y, 0.14, size, 0.25, 0.284)
      const port = (x, y, k) => {
        b.cyl(G, r.ship ? 0x3887bb : 0xb9541f, x, y, 0.24, k, k, 0.114, 24, [pi / 2, 0, 0])
        for (let u of [0.84, 1.03]) b.ring(S, gold, x, y, 0.36, k * u, 0.062, null, 26)
        for (let j = 0; j < 12; j++)
          b.ball(S, bronze, x + k * cos((j * pi) / 6), y + k * sin((j * pi) / 6), 0.42, 0.054)
        for (const a of [-1, 1]) b.box(S, bronze, x, y, 0.41, 0.049, 1.79 * k, 0.04, [0, 0, a * 0.7])
      }
      if (focus) {
        for (let d of [-1, 1]) port(d * 1.58, 2.73, 0.55)
        wheel(0, 2.77, 0.41, 1.07, 16, false)
        if (r.hold) for (let j = -2; j <= 2; j++) barrel(j * 0.87, 0.5, 0.91)
        else table(0, 0.66, true)
      } else if (r.hold || t < 4) {
        for (let j = -2; j <= 2; j++) {
          if ((t + j) % 2) barrel(j * 0.92, 0.47, 1.02)
          else
            for (let row = 0; row < 1 + ((t + j + 13) % 3); row++) {
              b.box(Twood, oak, j * 0.92, 0.423 + 0.83 * row, 0.49, 0.86, 0.81, 0.84)
              for (let a of [-1, 1])
                b.box(S, bronze, j * 0.92, 0.42 + 0.83 * row, 0.93, 0.069, 1.07, 0.037, [
                  0,
                  0,
                  (a * pi) / 4,
                ])
            }
        }
        port(0, 3.43, 0.55)
      } else if (t < 7) {
        bed()
        port(0, 2.58, 0.59)
      } else if (t < 10) {
        shelf(0, 0, 0)
        port(1.76, 2.58, 0.51)
      } else {
        table(0, 0.61, true)
        for (let k = -1; k <= 1; k++) port(k * 1.36, 2.54, 0.52)
      }
      return
    }
    if (focus) {
      if (r.id === 'light') {
        // Blue lancets and the brass star of a navigator's compass.
        for (let d of [-1, 1]) window(d * half * 0.615, 0.95, 0.11, 0.62, H * 0.73)
        wheel(0, 3.52, 0.39, 1.57, 16, false)
        for (let n = 0; n < 16; n++) {
          const a = (n * pi) / 8,
            r = n % 4 === 0 ? 2.41 : n % 2 ? 1.29 : 1.81
          b.line(
            S,
            n % 2 ? bronze : gold,
            [0, 3.52, 0.51],
            [r * cos(a), 3.52 + r * sin(a), 0.51],
            0.163,
            0.012,
          )
        }
        b.ball(G, 0x87ffff, 0, 3.52, 0.53, 0.22)
      } else if (style === 'forge') hearth()
      else if (style === 'chapel') organ(7)
      else if (style === 'vault') shrine()
      else if (style === 'mill' || r.name.includes('Clock')) wheel(0, 2.16, 0.38, 1.52, 32, true)
      else if (style === 'garden') greenery()
      else if (style === 'lodging') bed()
      else if (style === 'cellar') for (let i = -2; i <= 2; i++) barrel(0.79 * i, 0.43, 0.84)
      else if (style === 'archive') shelf(0, 0, 0)
      else table(0, 0.53, blueHour)
      if (!timber && r.id !== 'light') {
        if (r.id === 'lantern') {
          roseWindow(0, H * 0.55, 0.21, half * 0.77)
          for (let i = -5; i <= 5; i++)
            b.cyl(S, gold, i * 0.427, 1.62, 0.17, 0.06, 0.14, 2.95 - 0.3 * Math.abs(i))
        } else if (style === 'observatory') {
          const k = Math.min(half * 0.76, H * 0.226)
          b.add(P, 0x101627, new T.CircleGeometry(k, 48), 0, H * 0.61, 0.17)
          for (let i = 0; i < 96; i++) {
            const a = rng(0, tau),
              p = rng(0.12, k)
            b.ball(G, fixture, p * sin(a), H * 0.61 + p * cos(a), 0.27, rng(0.014, 0.043))
          }
          for (let j = 0; j < 4; j++)
            b.ring(S, gold, 0, H * 0.61, 0.35, k * (1 - j * 0.17), 0.034, null, 48)
        } else if (style === 'archive') for (let j = 1; j * 3 + 2.97 < H; j++) shelf(0, j * 3, 0)
        else roseWindow(0, H * 0.628, 0.29, Math.min(half * 0.69, H * 0.205))
      }
    } else if (t < 3 || (style === 'archive' && t < 7)) {
      if (!timber && t < 2 && style !== 'archive')
        for (let s of [-1, 1]) window(s * half * 0.44, 1.13, 0.08, half * 0.324, h * 0.61)
      else {
        shelf(0, 0, 0.03)
        if (!timber && style === 'archive') shelf(0, 3.02, 0.03)
      }
    } else if (t === 4 && style !== 'garden') hearth()
    else if (t === 5 || t === 6) {
      if (timber) greenery()
      else shrine()
    } else if (t === 7 && timber) bed()
    else if (t === 8 || t === 9) table(0, 0.5, style !== 'banquet')
    else if (t === 10) for (let j = -1; j <= 1; j++) barrel(j * 0.91, 0.43, rng(0.74, 0.94))
    else window(0, 1.28, 0.06, half * 0.51, Math.min(h - 1.95, 6.15))
    if (timber) {
      if (plaster) {
        for (let y of [0.65, h - 0.92]) b.box(Twood, ebony, 0, y, 0.114, size, 0.17, 0.16)
        for (let sign of [-1, 1]) b.box(Twood, oak, sign * half * 0.65, h * 0.5, 0.079, 0.117, h, 0.11)
      }
      for (let side of [-1, 1]) {
        b.box(Twood, ebony, side * (half - 0.135), h * 0.5, 0.11, 0.23, h, 0.28)
        b.line(
          Twood,
          honey,
          [side * (half - 0.19), h - 2, 0.14],
          [side * (half - 1.52), h - 0.25, 0.14],
          0.127,
        )
      }
    } else if (t >= 3 || focus)
      for (const side of [-1, 1]) {
        const x = (half - 0.67) * side
        if (t % 2 || focus) {
          const length = H * (0.31 + t * 0.013)
          b.add(fabric, 0xffffff, plane, x, H * 0.79 - length / 2, 0.26, 1.08, length, 1)
          b.line(S, gold, [x - 0.62, H * 0.79, 0.28], [x + 0.62, H * 0.79, 0.28], 0.043)
          for (let k = -3; k <= 3; k++)
            b.ball(S, gold, x + k * 0.149, H * 0.79 - length, 0.3, 0.026, 0.091, 0.026, null, 5)
        }
        lamp(x, 2.45, 0.47, 0.81)
      }
  }
  // Each route is a contiguous sequence of spaces. A sloped bay has the
  // same rise, footprint and direction in both the renderer and collision.
  const seenCorners = new Set()
  for (const c of cells) {
    const { x, z, level, hidden } = c
    const y = Math.floor(level / 2) * L,
      h = hidden ? 4.18 : H
    b.at(x, y, z)
    if (c.up === null) {
      const rows = hidden ? 4 : timber ? 8 + (index % 5) : 4 + (index % 4)
      const cols = timber ? 2 : rows
      b.box(roofMat, 0x51413a, 0, -0.186, 0, size, 0.25, size)
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols; j++) {
          const sx = size / cols,
            sz = size / rows
          const marble = !hidden && index % 4 === 1
          const tint = timber
            ? rng() > 0.58
              ? oak
              : honey
            : marble
              ? (j + i) % 2 === 0
                ? 0xb5ad9f
                : 0x4e5362
              : rng() > 0.42
                ? stoneTint
                : 0x8b827c
          b.box(
            floorMat,
            tint,
            (j + 0.5) * sx - half,
            -0.064,
            (i + 0.5) * sz - half,
            sx - 0.015,
            0.126,
            sz - 0.014,
          )
        }
      if (!hidden && (c.level > 0 || (!timber && index % 3 !== 1 && c.u === 0 && Math.abs(c.v) === 1))) {
        const along = c.next[1] || c.next[3]
        b.add(
          rug,
          accent,
          plane,
          0,
          0.022,
          0,
          along && level ? size : size * 0.39,
          along && level ? size * 0.39 : size,
          1,
          [-pi / 2, 0, 0],
        )
      }
    } else {
      b.at(x, y, z, (-c.up * pi) / 2)
      const n = Math.ceil(L / 0.187),
        dz = size / n
      for (let i = 0; i < n; i++) {
        const rise = (L * (i + 1)) / n,
          v = half - (i + 0.5) * dz
        b.box(roofMat, stoneTint, 0, rise * 0.5 - 0.08, v, size, rise + 0.111, dz + 0.022)
        b.box(floorMat, timber ? honey : chalk, 0, rise - 0.049, v, size, 0.09, dz + 0.053)
        b.box(S, gold, 0, rise - 0.132, v + dz * 0.5, size, 0.023, 0.027)
        for (let s of [-1, 1])
          if (i % 2 === 0) b.cyl(S, bronze, s * size * 0.376, rise + 0.49, v, 0.046, 0.042, 1.01, 7)
      }
      for (let s of [-1, 1])
        b.line(Twood, honey, [s * size * 0.376, 1, half], [s * size * 0.376, L + 1, -half], 0.106)
    }
    b.at(x, y, z)
    const cap = h + (c.up === null ? 0 : L)
    if (r.ship != null) {
      for (let j = -1; j <= 1; j++) {
        const dz = (j * size) / 3
        b.box(Twood, honey, 0, cap - 0.13, dz, size, 0.27, 0.23)
        for (let q of [-1, 1])
          b.line(Twood, oak, [q * half, cap - 1.29, dz], [q * (half - 1.37), cap - 0.09, dz], 0.094)
      }
    }
    b.box(roofMat, timber ? ebony : 0x776456, 0, cap + 0.1, 0, size + 0.018, 0.21, size + 0.018)
    for (let a of [-1, 1])
      for (let d of [-1, 1]) {
        const key = [x + a * half, z + d * half, y].map((k) => k.toFixed(2)).join()
        if (seenCorners.has(key)) continue
        seenCorners.add(key)
        if (
          hidden ||
          level ||
          Math.abs(c.u + a * 0.5) > 1 ||
          Math.abs(c.v + d * 0.5) > 1 ||
          high ||
          index % 4 === 1
        )
          pillar(a * half, 0, d * half, cap, 0.14 + (timber ? 0.012 : 0.123))
        if (!hidden && !timber)
          b.tube(
            R,
            stone,
            [
              [a * half, h - 2.64, d * half],
              [a * half * 0.78, h - 1.25, d * half * 0.78],
              [0, h - 0.1, 0],
            ],
            0.098,
            9,
            6,
          )
      }
    if (hidden || timber)
      for (let k of [-1, 1]) b.box(Twood, ebony, 0, h - 0.12, k * (half - 0.18), size, 0.27, 0.29)
    const cool = (c.n + index) % 4 === 0 || blueHour
    const power = c.hidden ? 0.89 : c.level ? 1.17 : c.n < 9 ? 0.98 : 1.73
    if (c.up === null) {
      const yLamp = hidden ? 2.86 : Math.min(h - 1.05, high ? 4.24 : 3.83)
      if (hidden || c.level || c.n >= 9 || (c.n % 2 === 0 && c.n !== 4))
        pendant(0, yLamp, 0, h, hidden ? 0.56 : 0.84)
      ln(x, y + Math.min(3.04, yLamp - 0.23), z, power, cool)
    } else ln(x, y + L * 0.5 + 2.41, z, 2.09)
    for (let j = 0; j < 4; j++) {
      const side = c.next[j],
        tag = c.wall[j],
        [dx, dz] = directions[j],
        yaw = (-j * pi) / 2
      const wx = x + dx * half,
        wz = z + dz * half
      b.at(wx, y, wz, yaw)
      const stair = c.up !== null || (side && side.up !== null)
      if (side) {
        if (c.hidden !== side.hidden && c.hidden) continue
        if (c.hidden === side.hidden && c.n > side.n) continue
        const width = opening(r, c, j, true)
        if (width >= half) {
          if (!timber) vault(0, H - 2.74, 0, half, 2.49, 0.12)
          else b.box(Twood, oak, 0, H - 0.32, 0, size, 0.33, 0.4)
          continue
        }
        const rise = c.up === j ? L : 0
        const archH = hidden || tag === 'panel' ? 3.81 : timber ? 4.04 : Math.min(6.21, H - 0.36)
        b.at(wx, y + rise, wz, yaw)
        for (let s of [-1, 1]) {
          b.box(wallMat, wallTint, s * (half + width) * 0.5, h * 0.5, 0, half - width, h, 0.27)
          pillar(s * (width + 0.02), 0, 0.11, archH - 0.75, 0.164)
        }
        b.box(wallMat, wallTint, 0, (archH + h) * 0.5, 0, 2 * width, h - archH + 0.03, 0.27)
        vault(0, archH - 1.1, 0.17, width, 1.06, 0.132)
        if (stair || tag === 'panel') for (let s of [-1, 1]) lamp(s * (width + 0.112), 2.18, 0.43, 0.73)
        if (tag === 'panel') {
          b.finish(root, false)
          slab = group(root, wx, y, wz)
          slab.rotation.y = yaw
          b.at()
          b.box(wallMat, wallTint, 0, 1.95, 0, 3.08, 3.94, 0.29)
          if (index % 7 === 1 || index % 7 === 2)
            b.add(fabric, 0xffffff, plane, 0, 1.81, 0.17, 2.21, 3.54, 1)
          else if (index % 7 === 0) roseWindow(0, 2, 0.24, 1.06)
          else if (index % 7 === 5) wheel(0, 1.9, 0.28, 0.93, 24, true)
          else if (index % 7 === 4) bell(0, 1.27, 0.28, 0.74)
          else if (index % 7 === 6) shrine()
          else for (let i = -2; i <= 2; i++) b.box(R, chalk, i * 0.5, 1.91, 0.154, 0.448, 3.8, 0.17)
          b.box(S, bronze, 1.08, 1.58, 0.35, 0.32, 0.32, 0.15, [0, 0, pi / 4])
          b.ball(G, 0x77feff, 1.08, 1.58, 0.48, 0.114)
          b.finish(slab, false)
          slab.position.y = open() ? 4.25 : 0
          ln(wx - dx * 1.08, 1.49, wz - dz * 1.08, 1.17, true)
        }
        continue
      }
      // Walls shared by two non-adjoining spaces are solid on both sides.
      b.box(wallMat, wallTint, 0, cap * 0.5, -0.14, size + 0.011, cap + 0.16, 0.28)
      for (const v of [0.17, cap - 0.28])
        b.box(roofMat, timber ? honey : stone, 0, v, 0.052, size, 0.26, 0.22)
      if (stair) continue
      if (tag === 'exit' || tag === 'passage' || (tag === 'crown' && r.walk)) {
        b.at(wx - dx * 0.16, y, wz - dz * 0.16, yaw)
        portal(b, M, hidden || timber)
        ln(wx - dx * 1.21, y + 2, wz - dz * 1.21, 1.24)
      } else if (tag === 'journal') {
        b.at(wx - dx * 0.79, y, wz - dz * 0.79, yaw)
        folio()
        ln(wx - dx * 1.44, y + 1.86, wz - dz * 1.44, 1.07, true)
      } else if (tag === 'cache') {
        b.add(fabric, 0xffffff, plane, 0, 2.38, 0.065, 2.3, 4.5, 1)
        for (const a of [-1, 1])
          for (let i = 0; i < 4; i++) candle(a * (1.02 + i * 0.184), 0, 0.59, rng(0.7, 1.93))
      } else {
        const focus = (c.u === 0 && j === 0) || (c.n < 9 && c.v === -1 && j === 0 && index % 3 === 0)
        detail(c, j, focus)
        if (!hidden && !level && focus) ln(wx - dx * 2.24, 2.53, wz - dz * 2.24, 2.84, blueHour)
      }
    }
  }
  b.at()
  // A distinct inlaid seal, with a moving aureole for a sleeping guardian.
  const radius = size * 0.587,
    points = 6 + (index % 12)
  const design = index % 6
  if (design === 0 || design === 4)
    b.add(
      rug,
      accent,
      plane,
      0,
      0.021,
      0,
      size * (design ? 1.72 : 1.31),
      size * (design ? 0.72 : 1.31),
      1,
      [-pi / 2, 0, 0],
    )
  if (design === 2 || design === 5)
    for (let a of [-1, 1])
      b.add(rug, accent, plane, 0.93 * a * size, 0.021, 0, size * 0.53, size * 2.64, 1, [-pi / 2, 0, 0])
  if (design % 2 === 0) for (const f of [0.72, 0.83, 0.99, 1.09]) ring(0, 0.045, 0, radius * f, 0.031)
  else
    for (let q of [0, pi / 4]) {
      b.at(0, 0, 0, q)
      for (let d of [-1, 1])
        for (let u of [1, 1.05]) {
          const side = radius * u
          b.box(S, gold, 0, 0.032, d * side, 2 * side, 0.037, 0.044)
          b.box(S, gold, d * side, 0.031, 0, 0.044, 0.036, 2 * side)
        }
      b.at()
    }
  for (let i = 0; i < points; i++) {
    const star = (i, k) => [
      k * radius * sin((i * tau) / points),
      0.058,
      k * radius * cos((i * tau) / points),
    ]
    b.line(S, gold, star(i, 1), star(i + 0.5, 0.42), 0.026)
    b.line(S, gold, star(i + 0.5, 0.42), star(i + 1, 1), 0.026)
    b.line(S, bronze, star(i, 0.81), star(i + 1 + (index % 3), 0.81), 0.027)
    b.box(S, gold, ...star(i, 1.036), 0.21, 0.037, 0.21, [0, (i * tau) / points + 0.785, 0])
  }
  b.finish(root, false)
  const ember = group(root)
  for (let i = 0; i < points; i++) {
    const a = (i * tau) / points
    b.ball(G, fixture, 0.99 * sin(a), 0.15, 0.99 * cos(a), 0.042, 0.085, 0.042)
    b.line(
      G,
      fixture,
      [0.79 * sin(a), 0.065, 0.79 * cos(a)],
      [0.42 * sin(a + 0.21), 0.06, 0.42 * cos(a + 0.21)],
      0.016,
    )
  }
  b.finish(ember, false)
  const cy = Math.min(H * 0.71, 6.34)
  if (!timber) {
    if (r.id === 'light') {
      const lens = group(root, 0, cy, 0)
      for (let i = -7; i <= 7; i++) {
        const rad = 1.28 + 0.57 * cos(i * 0.207)
        ring(0, i * 0.163, 0, rad, 0.08, S, gold)
        b.cyl(G, 0x4bcad7, 0, i * 0.163, 0, rad - 0.083, rad - 0.083, 0.114, 32)
      }
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8,
          x = 1.89 * sin(a),
          z = 1.89 * cos(a)
        b.box(S, bronze, x, 0, z, 0.33, 2.57, 0.125, [0, a, 0])
        if (i % 2 === 0) lamp(x * 1.31, 0, z * 1.31, 1.5)
      }
      b.finish(lens, false)
      moving.push([lens, 'y', 0.47])
      for (let i = 0; i < 4; i++) {
        const x = 1.24 * sin((i * pi) / 2),
          z = 1.24 * cos((i * pi) / 2)
        b.line(S, gold, [x, cy + 1, z], [x, H, z], 0.07)
      }
      ln(0, cy - 1.43, 0, 4.72, true)
    } else if (blueHour && style !== 'vault' && style !== 'garden') {
      const sphere = group(root, 0, cy, 0)
      for (let k = 0; k < 5; k++) {
        const radius = 1.13 + 0.33 * k
        b.ring(S, k % 2 ? gold : bronze, 0, 0, 0, radius, 0.047, [k * 0.79, 0.23 * k, k], 56)
        b.ball(G, k % 2 ? 0xffba51 : fixture, radius * cos(0.23 * k), 0.11, radius * sin(-0.23 * k), 0.144)
      }
      b.ball(G, fixture, 0, 0, 0, 0.418)
      b.finish(sphere, false)
      moving.push([sphere, 'y', 0.21])
    } else if (style === 'vault') {
      // Suspended gilded reliquary.
      const jewel = group(root, 0, cy, 0)
      const sides = 4 + (index % 5)
      b.add(
        G,
        fixture,
        lathe(
          [
            [-1.29, 0.001],
            [0.36, 0.667],
            [0.73, 0.37],
            [0.84, 0.001],
          ],
          sides,
        ),
      )
      for (let i = 0; i < sides; i++) {
        const a = (i * tau) / sides
        b.tube(
          S,
          gold,
          [
            [0, -1.69, 0],
            [sin(a) * 1.46, 0.06, cos(a) * 1.46],
            [0, 1.65, 0],
          ],
          0.066,
          16,
        )
      }
      b.finish(jewel, false)
      moving.push([jewel, 'y', 0.35])
      b.line(S, gold, [0, H, 0], [0, cy + 1.66, 0], 0.064)
    } else if (chapel || r.id === 'bell') {
      for (let j = -1; j <= 1; j++) bell(j * 2.71, cy + 0.82 * Math.abs(j), 0, j ? 0.78 : 1.24)
    } else if (style === 'forge' || r.name.includes('Clock')) {
      for (let q of [-1, 1]) {
        const gear = group(root, q * 1.43, cy, 0)
        wheel(0, 0, 0, 1.28, 32, true)
        b.finish(gear, false)
        moving.push([gear, 'z', 0.31 * q])
        b.line(S, iron, [q * 1.43, H, 0], [q * 1.43, cy, 0], 0.053)
        b.finish(root, false)
      }
    } else {
      for (let tier = 0; tier < 2; tier++) {
        const rad = (tier + 1) * 0.94
        ring(0, cy + tier * 0.73, 0, rad, 0.072)
        for (let i = 0; i < 16; i++) {
          const a = (i * pi) / 8,
            x = rad * sin(a),
            z = rad * cos(a)
          candle(x, cy + tier * 0.73, z, 1.26)
          if (i % 4 === 0) b.line(S, bronze, [0, H, 0], [x, cy + tier * 0.73, z], 0.034)
        }
      }
    }
  } else if (style === 'mill') {
    const rotor = group(root, 0, cy + 0.85, 0)
    wheel(0, 0, 0, 1.82, 36, false)
    b.finish(rotor, false)
    rotor.rotation.x = pi / 2
    moving.push([rotor, 'z', 0.42])
  } else if (index % 3 === 0) {
    for (let i = -1; i <= 1; i++) pendant(i * 1.46, 3.22 + Math.abs(i) * 0.62, 0, H, i ? 0.68 : 0.97)
  } else if (index % 3 === 1) {
    for (let side of [-1, 1]) {
      b.box(Twood, ebony, 0, H - 0.37, side * half * 0.86, size, 0.3, 0.34)
      pendant(side * half * 0.67, 3.29, side * half * 0.86, H, 0.87)
    }
  } else pendant(0, 3.36, 0, H, 1.1)
  b.finish(root, false)
  ln(0, cy - 0.68, 0, 3.5, blueHour)
  // A physically hinged reward coffer on the upper landing.
  const { i } = r.chest
  const [cx, cz] = directions[i]
  const c = group(root, r.chest.x + cx * 0.99, 2 * L, r.chest.z + cz * 0.99),
    lid = group(c, 0, 0.85, 0.44)
  c.rotation.y = (-i * pi) / 2
  b.box(Twood, oak, 0, 0.47, 0, 1.52, 0.82, 0.91)
  for (let h of [0.14, 0.72, 0.85]) b.box(S, bronze, 0, h, 0, 1.57, 0.081, 0.96)
  for (let i = -1; i <= 1; i++) b.box(S, gold, i * 0.572, 0.5, 0, 0.06, 0.78, 0.95)
  b.box(G, 0xffc65c, 0, 0.85, 0, 1.34, 0.06, 0.76)
  b.finish(c, false)
  b.box(Twood, honey, 0, 0.14, -0.44, 1.54, 0.31, 0.921)
  for (let x of [-0.59, 0, 0.59]) b.box(S, gold, x, 0.17, -0.44, 0.082, 0.33, 0.946)
  b.box(S, bronze, 0, -0.02, -0.94, 0.25, 0.28, 0.051)
  b.finish(lid, false)
  lid.rotation.x = state.caches[r.id] ? 1.73 : 0
  ln(r.chest.x, 2 * L + 1.38, r.chest.z - 1, 1.69)
  // Moonlit dust, masonry chips and loose sheets.
  b.at()
  for (let i = 0; i < (timber ? 29 : 104); i++) {
    const x = rng(-1, 1) * cut * 0.89,
      z = rng(-d, d)
    if (style === 'archive' && i % 3 === 1)
      b.box(P, 0xcbae82, x, 0.026, z, 0.287, 0.009, 0.369, [0, rng(0, pi), 0])
    else b.ball(R, stoneTint, x, 0.013, z, rng(0.027, 0.093), 0.029, rng(0.045, 0.13), null, 5)
  }
  b.finish(root, false)
  const dots = new T.BufferGeometry()
  const data = Float32Array.from({ length: 1140 }, (_, i) =>
    i % 3 === 1 ? rng(0, H) : rng(-1, 1) * (i % 3 === 2 ? d : w),
  )
  dots.setAttribute('position', new T.BufferAttribute(data, 3))
  const dust = new T.Points(
    dots,
    new T.PointsMaterial({
      size: 0.026,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      color: 0xffdb95,
      blending: T.AdditiveBlending,
    }),
  )
  dust.userData.own = true
  root.add(dust)
  return (t, dt, dormant) => {
    slab.position.y = mix(slab.position.y, open() ? 4.25 : 0, 1 - Math.exp(-dt * 7))
    ember.visible = r.boss >= 5 && !state.vanquished[r.id] && dormant
    ember.rotation.y = t * 0.46
    lid.rotation.x = mix(lid.rotation.x, state.caches[r.id] ? 1.73 : 0, 1 - Math.exp(-dt * 7))
    flicker.forEach((f, i) => (f.material.uniforms.time.value = t + i * 0.813))
    dust.position.y = 0.38 * sin(t * 0.4)
    dust.position.x = 0.43 * sin(t * 0.22)
    for (const [o, axis, speed] of moving) o.rotation[axis] = speed * t
    const p = U.sight.value
    for (const a of lights) a[5] = (a[0] - p.x) ** 2 + (a[1] - p.y + BASE) ** 2 + (a[2] - p.z) ** 2
    lights.sort((a, b) => a[5] - b[5])
    for (let i = 0; i < 11; i++) {
      const [x, y, z, k, cold] = lights[i]
      U.lamps.value[i].set(x, y + BASE, z)
      const jitter = 1 + 0.062 * sin(t * 10 + x) + 0.042 * cos(t * 14 + z)
      U.tints.value[i]
        .set(...(cold ? [1.24, 4.66, 9.2] : [10.8, 4.32, 1.03]))
        .multiplyScalar(k * (cold ? 1 : jitter))
    }
    U.lamps.value[11].set(p.x, p.y + 0.85, p.z)
    U.tints.value[11]
      .set(...(blueHour ? [1.32, 2.22, 3.42] : timber ? [2.73, 1.83, 1.24] : [1.95, 1.91, 2.12]))
      .multiplyScalar(0.41)
  }
}
