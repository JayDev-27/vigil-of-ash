import { fire } from './fx.js'
import * as T from 'three'
import { Batch, group, grid, lathe, canvas, pi, tau, sin, cos, clamp, mix } from './mesh.js'
import { cloth, glass, rose } from './ornament.js'
import { BASE } from './rooms.js'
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
    if (r) animate(t, dt)
  }
}
function furnish(root, M, U, r, state, art) {
  const { w, d, cut, side, run, lift, seed, style, span, bay } = r
  const { rock: R, paving: F, wall: W, plain: P, steel: S, glass: G, branch: Twood } = M
  const { panes, rosePane, rug } = art
  const timber = r.group === 'village' || style === 'mill'
  const chapel = style === 'chapel'
  const fabric = art.textiles[seed % 4],
    rng = stream(seed)
  const b = new Batch(),
    lights = [],
    flicker = [],
    moving = []
  const H = 2 * lift + (timber ? 3.08 : 5.31),
    L = lift
  const stoneTint = [0xbaa992, 0xa69f9b, 0x9398a3, 0xbbb3a6][seed % 4]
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
  // Large squared flagstones and the inlaid gallery floors.
  function floorSlabs(y, z0, z1) {
    const rows = Math.ceil((z1 - z0) / (timber ? 0.46 : 1.35)),
      cols = timber ? 3 : Math.ceil(w * 1.4)
    const dw = (w * 2) / cols,
      dz = (z1 - z0) / rows
    b.box(timber ? Twood : R, timber ? ebony : 0x696360, 0, y - 0.272, (z1 + z0) / 2, w * 2, 0.38, z1 - z0)
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        b.box(
          timber ? Twood : F,
          timber ? (rng() > 0.43 ? oak : 0x8b5f40) : rng() > 0.5 ? stoneTint : 0x989389,
          -w + (j + 0.5) * dw,
          y - 0.067,
          z0 + (i + 0.5) * dz,
          dw - 0.018,
          0.134,
          dz - 0.015,
        )
      }
  }
  floorSlabs(0, -d, d)
  floorSlabs(L, -d, -run)
  floorSlabs(2 * L, run, d)
  for (let [y, z] of [
    [L, -run],
    [2 * L, run],
  ]) {
    b.box(timber ? Twood : R, stoneTint, 0, y - 0.273, z, 2 * w, 0.6, 0.32)
    b.box(S, gold, 0, y - 0.17, z, 2 * w, 0.076, 0.35)
  }
  // The aisle is an open nave between two opposing flights. The treads,
  // landings and the movement controller use the same endpoints.
  for (let index = 0; index < 2; index++) {
    const q = index ? -1 : 1,
      x = (q * side * (cut + w)) / 2,
      sw = w - cut,
      base = index * L
    const steps = Math.ceil(L / 0.183),
      dz = (2 * run) / steps
    for (let j = 0; j < steps; j++) {
      const y = base + ((j + 1) * L) / steps,
        z = q * (run - (j + 0.5) * dz)
      b.box(timber ? Twood : R, timber ? oak : stoneTint, x, y - 0.244, z, sw, 0.465, dz + 0.009)
      b.box(timber ? Twood : F, timber ? honey : chalk, x, y - 0.035, z, sw + 0.052, 0.068, dz + 0.061)
      b.box(S, bronze, x, y - 0.083, z + q * dz * 0.51, sw, 0.028, 0.029)
      if (j % 2 === 0) {
        const u = side * q * cut
        b.cyl(S, bronze, u, y + 0.45, z, 0.036, 0.049, 0.94, 7)
        b.ball(S, gold, u, y + 0.55, z, 0.073)
      }
    }
    const v = side * q * cut
    b.line(Twood, ebony, [v, base + 1, run * q], [v, base + L + 1, -run * q], 0.09)
    b.line(S, gold, [v, base + 1.08, run * q], [v, base + L + 1.08, -run * q], 0.037)
    b.line(
      timber ? Twood : R,
      timber ? ebony : stone,
      [v, base - 0.21, run * q],
      [v, base + L - 0.21, -run * q],
      0.216,
      0.216,
      8,
    )
    if (!index) {
      const a = grid(1, 1, (u, v) => [cut * side, v * u * L, run - 2 * run * u])
      b.add(timber ? Twood : W, timber ? oak : stone, a)
      for (let j = 0; j < 7; j++) {
        let u = (j + 1) / 8
        b.box(
          timber ? Twood : R,
          timber ? ebony : stoneTint,
          (cut - 0.04) * side,
          u * L * 0.48,
          run - 2 * run * u,
          0.23,
          u * L,
          0.24,
        )
      }
    }
    for (const [y, z] of [
      [base, run * q],
      [base + L, -run * q],
    ]) {
      b.cyl(S, bronze, v, y + 0.61, z, 0.097, 0.13, 1.19)
      b.ball(S, gold, v, y + 1.23, z, 0.151)
      candle(v, y + 1.35, z, 0.9)
      ln(v, y + 1.81, z, 0.41)
    }
    // Gallery rail with turned spindles.
    const gz = index ? run : -run,
      mid = index ? side : -side,
      gy = (index + 1) * L
    const length = w + cut,
      center = (mid * sw) / 2
    b.box(Twood, oak, center, gy + 1.04, gz, length, 0.127, 0.165)
    b.box(S, gold, center, gy + 1.11, gz, length, 0.026, 0.178)
    for (let i = 0, n = Math.ceil(length / 0.36); i < n; i++) {
      const u = center + (i / n - 0.5) * length
      b.cyl(S, i % 4 ? iron : bronze, u, gy + 0.51, gz, 0.034, 0.055, 1.05, 7)
      b.ball(S, gold, u, gy + 0.65, gz, 0.061, 0.092, 0.061, null, 7)
    }
  }
  for (const sign of [-1, 1]) {
    pillar(sign * cut, 0, -run, L, 0.24)
    pillar(sign * cut, 0, run, L * 2, 0.249)
  }
  // The panel in the back wall actually slides out of its opening.
  for (let sign of [-1, 1]) {
    b.box(W, stoneTint, (sign * (w + 1.65)) / 2, H * 0.5, -d - 0.36, w - 1.65, H, 0.71)
    if (sign === side) b.box(W, stoneTint, sign * (w + 0.35), H * 0.5, 0, 0.7, H, 2 * d)
    else {
      b.box(W, stoneTint, sign * (w + 0.35), (H + L) / 2, 0, 0.7, H - L, 2 * d)
      for (let e of [-1, 1]) {
        b.box(W, stoneTint, sign * (w + 0.35), L / 2, (e * (d + span)) / 2, 0.7, L, d - span)
        b.box(W, stoneTint, sign * (w + bay / 2), L / 2, e * (span + 0.21), bay, L, 0.42)
        pillar(sign * cut, 0, e * span, L, 0.19)
      }
      b.box(W, stoneTint, sign * (w + bay + 0.15), L / 2, 0, 0.4, L, 2 * span + 0.8)
      b.box(timber ? Twood : F, stone, sign * (w + bay / 2), -0.116, 0, bay, 0.231, 2 * span)
      b.box(Twood, ebony, sign * (w + bay / 2), L, 0, bay, 0.22, 2 * span)
      for (let y of [0.28, L - 0.25])
        b.box(Twood, oak, sign * (w + bay - 0.08), y, 0, 0.196, 0.21, span * 2)
      for (let a of [-1, 1]) {
        b.box(Twood, oak, sign * (w + bay / 2), L - 0.32, a * span * 0.7, bay, 0.53, 0.29)
        b.line(
          Twood,
          bronze,
          [sign * (w + bay), L * 0.5, a * span * 0.7],
          [sign * (w + bay - 1.44), L - 0.34, a * span * 0.7],
          0.111,
        )
      }
    }
  }
  b.box(W, stoneTint, 0, (H + L) / 2, -d - 0.36, 3.3, H - L, 0.71)
  b.box(W, stoneTint, 0, H * 0.5, d + 0.36, 2 * w, H, 0.71)
  b.box(timber ? Twood : W, timber ? oak : 0x594b46, 0, H + 0.18, 0, w * 2, 0.36, 2 * d)
  for (const sign of [-1, 1]) {
    b.at(sign * (w - 0.09), 0, 0, (-sign * pi) / 2)
    const n = timber ? 3 : 5
    for (let j = 0; j < n; j++) {
      const u = ((j - (n - 1) * 0.5) * 2 * (d - 1.8)) / n
      window(u, L * 1.26, 0.015, timber ? 0.67 : 1.12, L * 1.07)
      if (j % 2 === 0) ln(sign * (w - 1.1), L * 1.74, u * sign, 0.92, true)
    }
    for (let y of [0.3, L, L * 2 + 0.14, H - 1])
      b.box(timber ? Twood : R, timber ? oak : stone, -0.01, y, 0.02, 2 * d, 0.25, 0.29)
  }
  b.at()
  for (let j = -2; j <= 2; j++) {
    let z = j * d * 0.442
    for (let sign of [-1, 1]) {
      if (sign === side || Math.abs(z) > span) pillar(sign * (w - 0.28), 0, z, H - 2.71, 0.272)
      if (timber) {
        b.line(Twood, oak, [sign * w, H - 2.91, z], [0, H - 0.21, z], 0.18)
        b.line(Twood, ebony, [sign * w, H - 4.01, z], [sign * (w - 1.83), H - 2.33, z], 0.14)
      }
    }
    if (!timber) vault(0, H - 2.83, z, w - 0.28, 2.64, 0.217)
    else b.box(Twood, ebony, 0, H - 2.77, z, w * 2, 0.24, 0.27)
  }
  b.at(0, 0, d - 0.07, pi)
  portal(b, M, timber)
  if (r.walk) {
    b.at(0, 2 * L, d - 0.06, pi)
    portal(b, M)
  } else {
    window(0, 2 * L + 0.39, 0.04, timber ? 0.83 : 1.38, timber ? 1.91 : 3.88)
  }
  b.at()
  for (let sign of [-1, 1]) {
    const x = sign * (cut * 0.66)
    if (!['chapel', 'archive', 'forge', 'vault'].includes(style))
      window(x, L + 0.78, -d + 0.14, Math.min(0.98, cut * 0.19), timber ? 2.64 : 4.19)
    if (!timber) {
      b.add(fabric, 0xffffff, plane, sign * (w - 1.42), L * 1.95, -d + 0.42, 1.93, L * 1.58, 1)
      b.line(
        S,
        gold,
        [sign * (w - 1.42) - 1.2, L * 2.74, -d + 0.51],
        [sign * (w - 1.42) + 1.2, L * 2.74, -d + 0.51],
        0.061,
      )
    }
  }
  const radius = Math.min((H - L) * 0.275, cut * 0.369)
  // Different trades and orders built these galleries. Their upper windows
  // surround working instruments, organ pipes, hearth flues or the abbey dial.
  const zFace = -d + 0.69,
    midY = L + (H - L) * 0.548
  if (style === 'observatory' || style === 'mill') {
    const size = radius * 1.17
    b.ring(S, bronze, 0, midY, zFace, size, 0.174, null, 56)
    b.ring(S, gold, 0, midY, zFace, size * 1.15, 0.046, null, 56)
    if (style === 'observatory') {
      const stars = new T.CircleGeometry(size * 0.97, 56)
      b.add(P, 0x121725, stars, 0, midY, zFace - 0.18)
      for (let j = 0; j < 130; j++) {
        let a = rng(0, tau),
          v = size * rng(0.22, 0.93)
        b.ball(G, 0xa3d6ef, v * cos(a), midY + v * sin(a), zFace, 0.012 + rng() * 0.024)
      }
    }
    b.finish(root, false)
    let o = group(root, 0, midY, zFace + 0.15)
    for (let j = 0; j < 48; j++) {
      let a = (tau * j) / 48
      b.box(S, gold, size * sin(a), size * cos(a), 0, 0.103, j % 4 ? 0.253 : 0.61, 0.117, [0, 0, -a])
      if (j % 4 === 0)
        b.line(S, bronze, [0, 0, 0], [size * sin(a), size * cos(a), 0], style === 'mill' ? 0.112 : 0.018)
    }
    for (let j = 0; j < 3; j++) {
      const v = size * (0.39 + j * 0.228),
        a = j * 2.32
      b.ring(S, gold, 0, 0, 0.052, v, 0.031, null, 48)
      if (style === 'observatory')
        b.ball(G, j % 2 ? 0x9edfff : 0xffbb72, v * sin(a), v * cos(a), 0.092, 0.11 + j * 0.065)
    }
    b.ball(G, style === 'mill' ? 0xff8618 : 0xffcf72, 0, 0, 0.164, size * 0.17)
    b.finish(o, false)
    moving.push([o, 'z', style === 'mill' ? 0.23 : 0.071])
    ln(0, midY, zFace + 1, 1.3, true)
  } else if (style === 'chapel') {
    roseWindow(0, midY + 0.58, zFace, radius * 0.89)
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 13; i++) {
        const x = sign * (0.58 * cut + i * cut * 0.049)
        const h = (H - L) * (0.35 + 0.48 * (i / 12) ** 2)
        b.cyl(S, i % 3 ? gold : bronze, x, L + h * 0.5, zFace + 0.37, 0.109, 0.112, h, 12)
        b.cyl(S, bronze, x, L + h, zFace + 0.37, 0.147, 0.141, 0.16)
        b.box(P, 0x140e0d, x, L + 1.08, zFace + 0.494, 0.147, 0.25, 0.04)
      }
      for (let y of [L + 0.44, L + 1.48])
        b.box(Twood, oak, sign * cut * 0.88, y, zFace + 0.59, cut * 0.68, 0.15, 0.33)
    }
  } else if (style === 'archive' || style === 'vault') {
    for (let k = 0; k < (timber ? 1 : 2); k++) {
      const e = L + 0.09 + k * 3.08
      for (let j = -1; j <= 1; j++) shelf(j * 2.68, e, zFace)
      if (!timber) for (let sign of [-1, 1]) shelf(sign * 5.36, e, zFace)
    }
    if (!timber) {
      b.at(0, L, -d + 1.43, 0)
      for (const sign of [-1, 1]) {
        b.line(Twood, oak, [0.37 * sign, 0, 0], [0.37 * sign, 6.39, -0.23], 0.056)
        for (let j = 0; j < 17; j++)
          b.box(Twood, honey, 0, 0.28 + j * 0.351, -0.013 * j, 0.73, 0.064, 0.114)
      }
      b.at()
    }
  } else if (style === 'forge') {
    for (let j = -1; j <= 1; j++) {
      const size = radius * (j ? 0.44 : 0.71)
      const x = j * cut * 0.52
      const ht = L + (j ? 0.39 : 0.55) * (H - L)
      b.cyl(R, 0x665957, x, (H + ht + size) * 0.5, -d + 0.52, size * 0.37, size * 0.62, H - ht - size, 10)
      roseWindow(x, ht, -d + 0.89, size)
      for (let q = 0; q < 9; q++)
        b.box(S, iron, x + size * (q - 4) * 0.19, ht, -d + 1.11, 0.083, size * 1.41, 0.09)
    }
    for (const sign of [-1, 1]) {
      b.at(sign * (cut + 0.47), 0, -d + 0.17)
      for (let j = 0; j < 4; j++) barrel((j % 2) * 0.83 - 0.43, j < 2 ? 0.36 : 1.16, 0.96)
    }
    b.at()
  } else if (!timber) roseWindow(0, midY, zFace, radius)
  else {
    window(0, L + 1, -d + 0.18, 0.77, 2.64)
    b.box(Twood, ebony, 0, H - 2, -d + 0.15, 2 * w, 0.23, 0.26)
  }
  // Give the working end of each hall a recognisable silhouette. All of
  // the suspended fittings clear the floor, stairs and journal alcove.
  const seaside = r.id === 'light'
  const blueHour = seaside || r.boss === 2 || style === 'vault'
  const fixture = seaside
    ? 0x34efff
    : style === 'forge' || style === 'mill'
      ? 0xff5e1c
      : blueHour
        ? 0x8883ff
        : 0xffbe52
  if (timber && style !== 'mill') {
    // Plaster infill and dark, pegged half-timbering around the cottage hearth.
    for (const sign of [-1, 1]) {
      const left = (sign * (w + 1.75)) / 2,
        z = -d + 0.056
      b.box(P, seed % 2 ? 0xac845e : 0x887260, left, L / 2, z, w - 1.8, L, 0.132)
      for (let j of [-1, 1]) {
        const edge = left + (j * (w - 1.83)) / 2
        b.box(Twood, ebony, edge, L / 2, z + 0.083, 0.14, L, 0.17)
        b.line(Twood, oak, [left, 0.25, z + 0.11], [edge, L - 0.2, z + 0.11], 0.09)
        for (const y of [1.19, L - 0.34]) b.ball(S, bronze, edge, y, z + 0.19, 0.049)
      }
      b.box(Twood, ebony, left, L - 0.29, z + 0.083, w - 1.67, 0.2, 0.13)
      b.at(sign * (w - 0.18), 0, 0, (-sign * pi) / 2)
      for (let j = -2; j <= 2; j++)
        b.box(Twood, oak, (j * (d - 0.76)) / 2, L * 1.91, 0, 0.17, H * 0.61, 0.22)
      b.at()
    }
    for (const q of [-1, 1]) {
      b.line(Twood, oak, [q * (cut - 0.04), L - 0.46, -run], [q * (cut - 1.14), L - 0.29, -run], 0.08)
      for (let i = 0; i < 8; i++) {
        const x = q * (1.25 + 0.2 * i),
          y = L - 0.53 - (1 + cos(i * 0.81)) * 0.127
        b.line(P, honey, [x, L - 0.19, -run + 0.04], [x, y, -run + 0.04], 0.014)
        b.ball(P, i % 3 ? 0x788145 : 0xb04c28, x, y, -run + 0.04, 0.092, 0.156, 0.101, null, 7)
      }
    }
  } else {
    for (const j of [-1, 1]) {
      const color = timber ? oak : stoneTint
      const inner = 2.08,
        outer = cut - 0.07,
        span = outer - inner,
        axis = j * (outer + inner) * 0.5
      const edge = -run + 0.13
      pillar(j * inner, 0, -d + 0.55, L - 0.19, 0.199)
      vault(axis, L * 0.62, edge - 0.73, span * 0.48, L * 0.321, 0.129)
      b.box(timber ? Twood : R, color, axis, L - 0.45, edge - 0.16, span, 0.32, 0.35)
      b.box(S, bronze, axis, L - 0.29, edge + 0.025, span, 0.062, 0.07)
      for (let k = 0; k < 11; k++) {
        const x = axis + ((k - 5) * span) / 11
        b.box(timber ? Twood : R, color, x, L - 0.66, edge - 0.15, 0.16, 0.24, 0.22)
      }
      if (chapel || style === 'forge' || style === 'banquet') {
        const x = j * (cut - 0.92)
        b.add(fabric, 0xffffff, plane, x, L - 1.83, edge + 0.063, 1.24, 2.83, 1)
        b.line(S, gold, [x - 0.72, L - 0.39, edge + 0.086], [x + 0.72, L - 0.39, edge + 0.086], 0.048)
        for (let k = -3; k <= 3; k++)
          b.ball(S, gold, x + k * 0.177, L - 3.28, edge + 0.089, 0.04, 0.105, 0.04, null, 6)
      }
      if (chapel || r.id === 'bell') {
        const size = Math.min(0.83, span * 0.201),
          h = L * 0.66
        b.line(S, bronze, [axis, L - 0.21, edge - 0.35], [axis, h, edge - 0.35], 0.067)
        b.add(
          S,
          0xb08b59,
          lathe(
            [
              [0, 1],
              [0.12, 1],
              [0.2, 0.89],
              [0.37, 0.77],
              [0.75, 0.67],
              [1.04, 0.57],
              [1.21, 0.38],
              [1.23, 0.06],
            ],
            32,
          ),
          axis,
          h - size,
          edge - 0.35,
          size,
          size,
          size,
        )
        for (const [dy, dr] of [
          [0, 1],
          [0.2, 0.9],
          [0.8, 0.67],
        ])
          ring(axis, h + size * (dy - 1), edge - 0.35, size * dr, 0.035)
        b.ball(S, bronze, axis, h - 1.1 * size, edge - 0.35, 0.16)
      } else if (style === 'observatory') {
        const h = L * 0.63
        for (let k = -2; k <= 2; k++) {
          const x = axis + span * 0.124 * k,
            y = h + Math.abs(k) * 0.32
          b.line(S, bronze, [x, L - 0.23, edge - 0.72], [x, y, edge - 0.72], 0.018)
          b.ball(G, fixture, x, y, edge - 0.72, 0.119)
          b.ring(S, gold, x, y, edge - 0.72, 0.253, 0.021, null, 24)
        }
      } else if (style === 'mill') {
        b.line(Twood, oak, [axis, L - 0.38, edge - 0.59], [axis, 2.28, edge - 0.59], 0.064)
        const q = group(root, axis, 3.06, edge - 0.45)
        b.finish(root, false)
        const radius = 0.92
        b.ring(S, bronze, 0, 0, 0, radius, 0.124, null, 32)
        for (let k = 0; k < 24; k++) {
          const a = (k * tau) / 24
          b.box(S, bronze, (radius + 0.14) * sin(a), (radius + 0.14) * cos(a), 0, 0.13, 0.22, 0.29, [
            0,
            0,
            -a,
          ])
          if (k % 4 === 0) b.line(Twood, honey, [0, 0, 0], [radius * sin(a), radius * cos(a), 0], 0.089)
        }
        b.cyl(S, iron, 0, 0, 0, 0.179, 0.205, 0.52, 12, [pi / 2, 0, 0])
        b.finish(q, false)
        moving.push([q, 'z', j * 0.68])
      }
      ln(axis, L * 0.51, edge + 1.32, blueHour ? 1.02 : 1.75, blueHour)
      // Lamps, with individual suspension chains, over the fighting floor.
      for (let k = 0; k < 3; k++) {
        const x = j * (cut - 0.76),
          z = (k - 1) * run * 0.55
        const h = 2 * L + 0.32 + (k === 1 ? -0.47 : 0.19)
        b.line(S, iron, [x, H, z], [x, h, z], 0.028)
        b.cyl(S, bronze, x, h + 0.34, z, 0.036, 0.314, 0.33, 8)
        b.cyl(G, fixture, x, h, z, 0.217, 0.158, 0.45, 8)
        b.cyl(S, bronze, x, h - 0.29, z, 0.261, 0.043, 0.21, 8)
        for (let v = 0; v < 6; v++)
          b.line(
            S,
            bronze,
            [x + 0.229 * sin((v * pi) / 3), h + 0.21, z + 0.229 * cos((v * pi) / 3)],
            [x + 0.175 * sin((v * pi) / 3), h - 0.23, z + 0.175 * cos((v * pi) / 3)],
            0.024,
          )
      }
    }
  }
  // Trim and passage through the wall, with barrel vaults and torch niches.
  for (let side of [-1, 1]) {
    b.box(W, 0x958477, side * 1.91, L * 0.5, -d - 5.51, 0.61, L + 0.24, 11.08)
    b.box(R, stone, side * 1.49, L / 2, -d + 0.04, 0.19, L, 0.31)
  }
  b.box(F, stoneTint, 0, -0.153, -d - 5.5, 3.33, 0.31, 11)
  b.box(W, 0x797265, 0, L + 0.09, -d - 5.5, 3.33, 0.36, 11)
  b.box(W, stone, 0, L / 2, -d - 11, 3.33, L, 0.28)
  for (let i = 0; i < 6; i++) {
    let z = -d - 2.02 * i
    vault(0, 2.24, z, 1.55, 1.1, 0.136)
    for (let s of [-1, 1]) pillar(s * 1.48, 0, z, 2.28, 0.13)
    if (i % 2) {
      candle(1.22, 1.21, z, 1.19)
      b.box(R, stone, 1.4, 1.19, z, 0.57, 0.16, 0.33)
      ln(1.14, 1.87, z, 0.77)
    }
  }
  b.at(0, 0, -d - 10.74)
  portal(b, M, true)
  b.at()
  b.finish(root, false)
  const slab = group(root, 0, 0, -d + 0.22)
  b.box(W, stoneTint, 0, L * 0.5, 0, 3.29, L, 0.32)
  b.add(fabric, 0xffffff, plane, 0, L * 0.49, 0.17, 1.99, L * 0.94, 1)
  b.line(S, gold, [-1.32, L - 0.102, 0.23], [1.32, L - 0.102, 0.23], 0.044)
  b.box(S, gold, 1.29, 1.66, 0.24, 0.34, 0.34, 0.1, [0, 0, pi / 4])
  b.ball(G, 0x77feff, 1.29, 1.66, 0.34, 0.098)
  b.finish(slab, false)
  const open = () => !!state.passages[r.id]
  slab.position.x = open() ? -3.44 : 0
  // Inlaid floor, brass tracks and cut stone bosses.
  const accent = palette[seed % palette.length]
  b.add(rug, accent, plane, 0, 0.02, 0, Math.min(3.48, cut * 0.59), d * 1.98, 1, [-pi / 2, 0, 0])
  for (let j = 0; j < 3; j++) ring(0, 0.039, 0, cut * (0.57 + 0.047 * j), 0.019)
  for (let j = 0; j < 28; j++) {
    let a = (j * tau) / 28
    b.box(S, gold, cut * 0.612 * sin(a), 0.04, cut * 0.612 * cos(a), 0.086, 0.026, 0.181, [0, a + 0.71, 0])
  }
  // Chandelier and short chains, suspended over the open atrium.
  const cy = L * 1.68,
    cr = timber ? 1.25 : Math.min(2.42, cut * 0.408)
  b.line(S, iron, [0, H, 0], [0, cy + 1.52, 0], 0.064)
  for (let j = 0; j < 12; j++) {
    const a = (j * pi) / 6,
      x = cr * sin(a),
      z = cr * cos(a)
    candle(x, cy, z, 1.3)
    if (j % 3 === 0) {
      b.line(S, bronze, [x, cy, z], [0, cy + 2.19, 0], 0.029)
      b.line(S, gold, [x, cy, z], [0, cy - 0.43, 0], 0.036)
    }
    b.ball(S, bronze, x, cy - 0.3, z, 0.054, 0.194, 0.054)
  }
  ring(0, cy, 0, cr, 0.092)
  ring(0, cy - 0.26, 0, cr, 0.063)
  b.ball(G, 0xffc578, 0, cy - 0.31, 0, 0.193, 0.421, 0.193)
  ln(0, cy - 0.7, 0, 2.74, blueHour)
  // Furnish the recess under the high flight and both ends of the hall.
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
  const niche = -side * (w + bay - 0.26)
  for (const j of [-1, 0, 1]) {
    const z = run * j * 0.681
    b.at(niche, 0, z, (side * pi) / 2, timber ? 0.708 : 1)
    if (!j) {
      if (style === 'forge' || style === 'banquet') hearth()
      else if (style === 'chapel' || style === 'vault') shrine()
      else if (style === 'lodging') bed()
      else if (style === 'garden') greenery()
      else if (style === 'archive') table(0, 0.57, true)
      else if (style === 'cellar') table(0, 0.62)
      else b.box(R, stone, 0, 0.67, 0.41, 2.74, 1.33, 0.81)
    } else if (style === 'archive' || style === 'observatory' || (j < 0 && style === 'lodging'))
      shelf(0, 0, 0)
    else if (style === 'banquet') table(0, 0.6)
    else if (style === 'chapel') shrine()
    else if (style === 'garden') greenery()
    else for (let k = -1; k <= 1; k++) barrel(k * 0.87, 0.41, rng(0.65, 1.09))
  }
  ln(
    niche + side * 1.49,
    1.6,
    0,
    style === 'forge' || style === 'banquet' ? 2.02 : 0.83,
    style === 'observatory',
  )
  for (let sign of [-1, 1]) {
    b.at(sign * (w - 0.46), 0, 0, (-sign * pi) / 2)
    const z = sign * (run + 1.48)
    if (!timber) {
      if (style === 'archive' || style === 'chapel') shelf(-z, 0, 0)
      else for (let i = -1; i <= 1; i++) barrel(i * 0.95 - z, 0.39, rng(0.82, 1.21))
    }
    b.at(sign * (cut - 0.68), 0, -d + 0.14)
    if (!timber && style === 'archive') shelf(0, 0, 0)
    else if (style === 'banquet' || style === 'mill') table(0, 0.44)
    else if (style === 'chapel' || style === 'vault') shrine()
    else if (style === 'garden') greenery()
    else if (style === 'forge' || style === 'lodging') hearth()
    else if (style === 'observatory' && sign === 1) shrine()
    else if (!timber) shelf(0, 0, 0)
    else barrel(0, 0.49, 1)
    ln(sign * (cut - 0.68), 1.81, -d + 1.72, 1.22)
    b.at(sign * (w - 1.68), L, -d + 0.17, 0, timber ? 0.73 : 1)
    if (style === 'archive' || seed % 3 === 0) shelf(0, 0, 0)
    else if (style === 'lodging' || style === 'cellar') bed()
    else table(0, 0.53, style !== 'banquet')
    ln(sign * (w - 1.68), L + 1.72, -d + 1.66, 0.72)
    b.at()
    for (let j = 0; j < 7; j++)
      candle(sign * (1.82 + rng(0, 0.713)), 0, -d + rng(0.58, 1.3), rng(0.66, 1.49))
  }
  b.finish(root, false)
  // A working transmission in each mill. Celestial rooms have a brass
  // armillary, with stars mounted on independently turning hoops.
  if (style === 'mill' || style === 'observatory') {
    for (let j = 0; j < 3; j++) {
      const o = group(root, niche + side * 0.91, 2.52, 0)
      o.rotation.y = (side * pi) / 2
      if (style === 'mill') {
        o.position.z = j === 0 ? 0 : j === 1 ? 1.72 : -1.715
        const radius = j === 0 ? 1.013 : 0.584
        b.ring(S, bronze, 0, 0, 0, radius, 0.138, null, 32)
        b.cyl(S, iron, 0, 0, 0, 0.24, 0.24, 0.89, 10, [pi / 2, 0, 0])
        for (let k = 0; k < (j ? 14 : 24); k++) {
          const a = (k * tau) / (j ? 14 : 24)
          b.box(S, gold, (radius + 0.14) * sin(a), (radius + 0.14) * cos(a), 0, 0.126, 0.23, 0.28, [
            0,
            0,
            -a,
          ])
          if (k % 3 === 0) b.line(S, bronze, [0, 0, 0], [radius * sin(a), radius * cos(a), 0], 0.062)
        }
      } else {
        o.rotation.x = j * 0.72
        b.ring(S, gold, 0, 0, 0, 1.21 - j * 0.18, 0.046, null, 44)
        b.ball(G, 0x79ffff, 0, 1.21 - j * 0.18, 0, 0.113)
        if (j === 0) b.ball(G, 0xffc170, 0, 0, 0, 0.327)
      }
      b.finish(o, false)
      moving.push([o, style === 'mill' ? 'z' : 'y', j ? 0.73 : -0.423])
    }
  }
  // The keeper's open folio and a brass reading stand.
  b.at(niche + side * 1.52, 0, 0, (side * pi) / 2)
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
  b.at()
  b.finish(root, false)
  // A physically hinged reward coffer on the upper landing.
  const c = group(root, r.chest.x, 2 * L, r.chest.z),
    lid = group(c, 0, 0.85, 0.44)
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
  // Paired reading lamps at the long walls. The cone is attenuated at
  // its foot and sides, leaving a soft, visible shaft through the dust.
  for (let sign of [-1, 1]) {
    const y = L * 1.85
    const x = sign * (w - 0.74),
      z = sign * 0.71
    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.53, timber ? 1.73 : 2.52, 1, 24, 1, true),
      new T.ShaderMaterial({
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader:
          'varying vec2 v; varying float strength; void main(){v=uv;vec4 wp=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*normal); strength=abs(dot(n,normalize(cameraPosition-wp.xyz)));gl_Position=projectionMatrix*viewMatrix*wp;}',
        fragmentShader:
          'varying vec2 v; varying float strength; void main(){gl_FragColor=vec4(.86,.78,.55,.063*strength*v.y*smoothstep(0.,.42,v.y));}',
      }),
    )
    const a = new T.Vector3(x, y, z),
      q = new T.Vector3(sign * 0.44, 0, z + 3.36)
    shaft.position.copy(a).lerp(q, 0.5)
    shaft.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.clone().sub(q).normalize())
    shaft.scale.y = a.distanceTo(q)
    shaft.userData.own = true
    root.add(shaft)
    const venue = style === 'chapel' || style === 'archive' || style === 'observatory'
    if (!timber)
      for (let j of [-1, 1]) {
        const x = sign * (cut - 0.31),
          z = j * run
        b.cyl(S, bronze, x, 0.24, z, 0.13, 0.39, 0.45)
        b.cyl(S, gold, x, 1.13, z, 0.082, 0.133, 1.52)
        for (let m = -2; m <= 2; m++) {
          b.line(S, gold, [x, 1.48, z], [x + m * 0.21, 1.86 - Math.abs(m) * 0.127, z], 0.035)
          candle(x + m * 0.21, 1.85 - Math.abs(m) * 0.127, z, 1.13)
        }
        ln(x, 2.31, z, 0.79, venue && j < 0)
      }
  }
  if (r.boss >= 0) {
    // A different heraldic seal is laid into each guardian's arena.
    const count = [7, 11, 16, 6, 9][r.boss],
      a = 4.67
    for (let i = 0; i < count; i++) {
      const point = (v, q) => [q * sin((v * tau) / count), 0.054, q * cos((v * tau) / count)]
      b.line(S, gold, point(i, a), point(i + 0.5, a * 0.58), 0.029)
      b.line(S, gold, point(i + 0.5, a * 0.58), point(i + 1, a), 0.029)
      b.line(S, bronze, point(i, a * 0.46), point(i + 1, a * 0.46), 0.032)
      for (const q of [0.86, 1.08]) {
        const [x, y, z] = point(i, a * q)
        b.box(S, gold, x, y, z, 0.269, 0.018, 0.26, [0, (tau * i) / count + 0.785, 0])
      }
    }
  }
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
  return (t, dt) => {
    slab.position.x = mix(slab.position.x, open() ? -3.44 : 0, 1 - Math.exp(-dt * 5))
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
    U.tints.value[11].set(
      ...(blueHour ? [1.32, 2.22, 3.42] : timber ? [2.73, 1.83, 1.24] : [1.95, 1.91, 2.12]),
    )
  }
}
