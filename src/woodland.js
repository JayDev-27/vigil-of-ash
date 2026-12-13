import { Batch, canvas, grid, pi, tau, cos, sin, clamp, mix } from './mesh.js'
import { hillside } from './land.js'
import { roadDistance } from './paths.js'

// Keep the shape of the stands independent of generation order elsewhere.
function stream(seed) {
  return (lo = 0, hi = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return lo + ((hi - lo) * seed) / 4294967296
  }
}
export function firTexture(seed, frost) {
  const rand = stream(seed)
  return canvas(512, 1024, (c) => {
    c.lineCap = 'round'
    function stroke(x, y, u, v, width, color) {
      c.strokeStyle = color
      c.lineWidth = width
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.stroke()
    }
    stroke(256, 5, 256, 922, 7, '#302621')
    for (let j = 0; j < 137; j++) {
      const d = j % 2 ? 1 : -1,
        k = rand(0.017, 0.95),
        start = k * 912
      const length = rand(0.24, 1) * 211 * k ** 0.78 * (0.95 + 0.135 * sin(44 * k)) + 9
      const angle = rand(0.08, 0.47)
      const bend = rand(-1, 1)
      const end = start + length * angle
      stroke(256, start, 256 + d * length, end, k * 6 + 1.4, '#272922')
      for (let n = 0; n < 42; n++) {
        const f = rand(),
          x = 256 + length * f * d,
          y = mix(start, end, f) + 12 * bend * sin(f * pi)
        const size = (1.15 - f * 0.66) * rand(11, 48) * (0.51 + 0.7 * k)
        const u = x + d * size * rand(-0.38, 0.86),
          v = y + size * rand(-0.42, 1.38)
        let tone = rand(0.48, 0.95)
        for (let i = 0; i < 7; i++) {
          const s = i / 7,
            l = size * rand(0.23, 0.56),
            a = rand(-0.45, 2.61)
          const px = mix(x, u, s),
            py = mix(y, v, s)
          const col =
            frost && a < 0.8
              ? '#8797a2'
              : 'rgb(' + [71, 91, 63].map((a) => Math.round(a * tone)).join(',') + ')'
          stroke(px, py, px + d * l * cos(a), py + l * sin(a), rand(1.75, 4.46), col)
        }
      }
    }
  })
}
// An individual drooping bough. Paired offshoots catch snow on their upper faces.
function needles(ice) {
  const rand = stream(155)
  return canvas(384, 256, (c) => {
    c.lineCap = 'round'
    function segment(x, y, u, v, width, col) {
      c.strokeStyle = col
      c.lineWidth = width
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.stroke()
    }
    segment(191, 252, 191, 23, 4, '#432e1f')
    for (let i = 0; i < 59; i++) {
      const d = i % 2 ? 1 : -1,
        v = rand(0, 0.98),
        x = 191,
        y = 233 - v * 198
      const length = rand(51, 168) * (1 - 0.76 * v),
        dy = rand(16, 79)
      segment(x, y, x + d * length, y - dy, 2, '#32271e')
      for (let j = 0; j < 57; j++) {
        const a = rand(0.01, 1),
          u = x + d * length * a,
          w = y - dy * a
        const span = rand(0.46, 1.1) * (1 - a * 0.55)
        const light = rand(0.42, 1)
        const col =
          'rgb(' +
          (ice && j % 3 === 0 ? [183, 209, 227] : [74, 96, 65])
            .map((k) => Math.round(k * light))
            .join(',') +
          ')'
        for (let q of [-1, 1])
          segment(u, w, u + d * rand(-7, 19) * span, w + q * rand(6, 24) * span, rand(1.4, 3.6), col)
      }
    }
  })
}
function wildgrass() {
  const rand = stream(758)
  return canvas(512, 256, (c) => {
    for (let j = 0; j < 353; j++) {
      const u = rand(44, 453),
        du = rand(-39, 48),
        h = rand(52, 239) * (0.6 + 0.4 * sin((u / 512) * pi))
      const mid = u + du * 0.18
      const light = rand(0.34, 1)
      const grad = c.createLinearGradient(0, 256 - h, 0, 256)
      grad.addColorStop(0, 'rgb(' + [203, 194, 101].map((k) => Math.round(k * light)).join(',') + ')')
      grad.addColorStop(1, '#302e1a')
      c.fillStyle = grad
      c.beginPath()
      c.moveTo(u, 256)
      c.quadraticCurveTo(mid, 256 - h * 0.81, u + du, 256 - h)
      c.quadraticCurveTo(mid + rand(3, 9), 256 - h * 0.81, u + rand(3, 6), 256)
      c.fill()
      if (j % 9 === 0) {
        c.fillStyle = '#b7a678'
        c.beginPath()
        c.ellipse(u + du, 256 - h, 1.7, 11, Math.atan2(du, h * 0.29), 0, tau)
        c.fill()
      }
    }
  })
}
export function wildflowers(seed, palette) {
  const rand = stream(seed)
  return canvas(384, 256, (c) => {
    for (let i = 0; i < 140; i++) {
      const x = rand(16, 367),
        y = rand(38, 239),
        u = x + rand(-34, 34)
      c.strokeStyle = i % 2 ? '#6f7338' : '#a0a756'
      c.beginPath()
      c.lineWidth = 1.67
      c.moveTo(x, 258)
      c.quadraticCurveTo(x, 177, u, y)
      c.stroke()
      for (let j = 0; j < 6; j++) {
        const t = rand(0.17, 0.76)
        c.fillStyle = j % 2 ? '#798648' : '#525e2d'
        c.beginPath()
        c.ellipse(mix(x, u, t * t), mix(256, y, t), rand(2, 6), rand(6, 19), rand(-1.3, 1.3), 0, tau)
        c.fill()
      }
      if (i % 4 === 0) {
        c.fillStyle = palette[Math.floor(rand(0, palette.length))]
        for (let j = 0; j < 5; j++) {
          const a = (j * tau) / 5
          c.beginPath()
          c.ellipse(u + cos(a) * 4, y + sin(a) * 4, 4.5, 5.5, a, 0, tau)
          c.fill()
        }
        c.fillStyle = '#ffdf84'
        c.fillRect(u - 2, y - 2, 4, 4)
      }
    }
  })
}
export function woodland(parent, M, obs) {
  const b = new Batch(),
    rand = stream(5127)
  const painted = (tex) => {
    const m = M.paint(tex)
    m.defines.WIND = 1
    m.defines.BRUSH = 1
    m.defines.ROOTED = 1
    return m
  }
  const pine = [
    painted(firTexture(23, false)),
    painted(firTexture(37, false)),
    painted(firTexture(57, true)),
  ]
  const flower = [
    painted(wildflowers(117, ['#ffbd36', '#e87217', '#fff9d1'])),
    painted(wildflowers(81, ['#b696ff', '#906dfe', '#f2dfff'])),
    painted(wildflowers(927, ['#ff653b', '#d52023', '#facf78'])),
  ]
  const card = grid(1, 2, (u, v) => [u - 0.5, v, 0])
  const grass = painted(wildgrass())
  const bough = [painted(needles(false)), painted(needles(true))]
  grass.defines.TURF = 1
  const tuft = grid(3, 1, (u, v) => [
    u - 0.5,
    v * (1 - 0.34 * Math.abs(2 * u - 1)),
    0.28 * sin(u * 5.7 + 0.91) + 0.116 * v,
  ])
  function plant(m, x, y, z, size, a, width, tint) {
    const strip = m === grass ? tuft : card
    b.add(m, tint, strip, x, y - 0.091, z, size * width, size, size, [0, a, 0])
    const points = b.data(m).p
    for (let v = points.length - 3 * strip.attributes.position.count; v < points.length; v += 3)
      points[v + 1] += hillside(points[v], points[v + 2]) - y
  }
  function fir(x, z, h, far) {
    const y = hillside(x, z)
    const m = pine[z < -89 ? 2 : Math.floor(rand(0, 2))]
    if (!far) obs.push([x, z, 0.024 * h])
    b.cyl(M.branch, 0x544834, x, y + h * 0.34, z, 0.058, 0.024 * h, h * 0.78, 6)
    let a = rand(0, pi)
    const w = h * rand(0.33, 0.53)
    if (!far) {
      for (let j = 0; j < 21; j++) {
        const k = j / 21,
          theta = a + j * 2.399,
          alt = y + h * (0.17 + k * 0.68)
        const len = w * (0.36 - k * 0.21) * (0.88 + 0.11 * cos(x + j * 2))
        const end = [x + len * cos(theta), alt - len * 0.22, z + len * sin(theta)]
        b.line(M.branch, 0x4c412e, [x, alt, z], end, h * 0.006, 0.009, 4)
        const spray = bough[Number(z < -89)]
        const rotation = pi / 2 - theta
        b.add(spray, 0xe9edde, card, x, alt, z, len * 1.28, len * 1.47, 1, [0, rotation, 0])
        const points = b.data(spray).p
        for (let i = points.length - 3 * card.attributes.position.count; i < points.length; i += 3) {
          const v = (points[i + 1] - alt) / (len * 1.47)
          points[i] += cos(theta) * v * len * 1.38
          points[i + 1] = alt - len * (0.32 * v + 0.14 * sin(v * pi))
          points[i + 2] += sin(theta) * v * len * 1.38
        }
      }
    }
    for (let j = 0; j < (far ? 2 : 3); j++) {
      b.add(m, 0xd7d9ca, card, x, y + h * 0.077, z, w, h * 0.96, 1, [0, a + (j * pi) / (far ? 2 : 3), 0])
    }
  }
  // Feather the tree line into the ridges. Only rooted trees have collision.
  for (let j = 0; j < 1160; j++) {
    const d = j % 2 ? 1 : -1
    let x = j < 838 ? d * rand(108.6, 128) : rand(-122, 122),
      z = j < 838 ? rand(-172, 143) : -rand(161, 183)
    fir(x, z, rand(8.5, 22.5), true)
  }
  for (let i = 0; i < 265; i++) {
    const d = i % 2 ? 1 : -1
    let x = i < 167 ? d * rand(47.6, 71) : rand(-67, 67),
      z = i < 167 ? rand(-110, 110) : d * rand(89, 112)
    if (
      roadDistance(x, z) < 3.3 ||
      (Math.abs(z) > 88 && Math.abs(x) < 16) ||
      (Math.abs(x - 60) < 9 && Math.abs(z + 5) < 11) ||
      (x < -46 && Math.abs(z - 32) < 20)
    )
      continue
    if (obs.some(([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < (r + 2.1) ** 2)) continue
    fir(x, z, rand(5, 16.5), false)
  }
  for (let i = 0; i < 520; i++) {
    const x = i < 324 ? (i % 2 ? 1 : -1) * rand(73, 105) : rand(-106, 106)
    const z = i < 324 ? rand(-151, 132) : i % 2 ? rand(-157, -114) : rand(114, 132)
    if (
      roadDistance(x, z) < 3.16 ||
      hillside(x, z) < 0.94 ||
      (x < -70 && Math.abs(z + 14) < 28) ||
      (Math.abs(x - 90) < 13 && Math.abs(z - 7) < 21) ||
      (Math.abs(x) < 20 && Math.abs(z) > 119)
    )
      continue
    if (obs.some(([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < (r + 2.5) ** 2)) continue
    fir(x, z, rand(5.6, 18), false)
  }
  b.finish(parent, false, 28)
  // Meadow clumps use two intersecting, independently oriented sprays. The
  // cutout leaves retain their silhouettes when viewed at grazing angles.
  for (let i = 0; i < 8100; i++) {
    let x = rand(-72, 72),
      z = rand(-110, 114)
    const old = Math.abs(x) < 46 && z > -89 && z < 86
    if (old) {
      if (i > 2150) continue
      x = rand(-10, 10)
      z = rand(50, 75)
      if (Math.abs(x) < 1.97) continue
    }
    const y = hillside(x, z)
    if (y < 0.085 || (Math.abs(x) < 10.8 && Math.abs(z) > 90) || z < -99) continue
    const band = roadDistance(x, z)
    if (band < 1.47 || (band > 4.55 && rand() < 0.52)) continue
    const a = rand(0, pi),
      size = rand(0.27, 0.79),
      m = flower[x < -39 ? 1 : x > 38 ? 2 : 0]
    for (let j = 0; j < 2; j++) {
      plant(m, x, y, z, size, a + (j * pi) / 2, 1.56, 0xe8e4cc)
    }
  }
  b.finish(parent, false, 22)
  for (let i = 0; i < 29000; i++) {
    const d = rand() < 0.5 ? 1 : -1
    let x = i < 21800 ? d * rand(45, 73) : rand(-71, 71),
      z = i < 21800 ? rand(-93, 111) : rand(85, 113)
    if (Math.abs(x) < 10 && z > 90) continue
    const y = hillside(x, z)
    if (y < -0.03) continue
    const verge = roadDistance(x, z)
    if (verge < 1.46) continue
    const patch = clamp(
      0.61 +
        0.22 * sin(x * 1.14 + 0.42 * z) +
        0.21 * cos(z * 0.92 - x * 0.64) +
        0.19 * sin(x * 0.48 + z * 0.47),
    )
    const h = rand(0.21, 0.79) * (0.55 + patch * 0.65) * clamp((verge - 1.2) * 1.45, 0.4, 1)
    const a = rand(0, pi)
    plant(grass, x, y, z, h, a, 2.42, x > 0 ? 0xd2d299 : 0x9bdcbb)
    plant(grass, x + 0.26, y, z + 0.16, h * rand(0.6, 1.08), a + rand(0.41, 2.6), 2.24, 0xc4c592)
  }
  b.finish(parent, false, 18)
  for (let j = 0; j < 21800; j++) {
    const x = j < 16000 ? (j % 2 ? 1 : -1) * rand(70, 106) : rand(-105, 105),
      z = j < 16000 ? rand(-95, 138) : rand(108, 143)
    const h = hillside(x, z)
    if (h < 0.09 || roadDistance(x, z) < 1.39 || (Math.abs(x - 89) < 10 && Math.abs(z - 5) < 12)) continue
    const size = rand(0.26, 0.79) * (0.76 + 0.31 * sin(x * 0.47 + z * 0.25))
    const angle = rand(0, pi)
    plant(grass, x, h, z, size, angle, 2.41, x < 0 ? 0x99ddba : 0xe5be70)
    if (j % 4 === 0) plant(flower[x < 0 ? 1 : 2], x, h, z, size * 1.29, angle + pi / 2, 1.8, 0xeeb493)
  }
  b.finish(parent, false, 22)
}
