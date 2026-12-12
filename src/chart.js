import { bounds, flames, wildRoads, shrines } from './paths.js'
import { pi, tau, sin, cos, abs, clamp } from './mesh.js'
import { hillside, trail } from './land.js'
import { seals } from './world.js'

let terrain
// Relief and contour lines are sampled from the playable height field.
function relief() {
  const sheet = document.createElement('canvas')
  sheet.width = 920
  sheet.height = 1360
  const ctx = sheet.getContext('2d')
  const image = ctx.createImageData(920, 1360)
  let state = 482
  for (let i = 0; i < 1251200; i++) {
    const x = ((i % 920) - 460) / 4,
      z = (Math.floor(i / 920) - 680) / 4
    const h = hillside(x, z)
    const slope = h - hillside(x - 0.31, z - 0.24)
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    const grain = state / 4294967296
    const edge = clamp(Math.min((114 - abs(x)) / 9, (167 - abs(z)) / 8))
    const contour = abs(sin(6 * h)) < 0.12 ? -12 : 0
    const v = (17 + h * 4.1 + clamp(slope, -0.44, 0.51) * 62 + grain * 13 + contour) * edge
    const lake = h < -0.025,
      snow = clamp((-z - 86) / 12)
    image.data.set(
      [
        12 + v * (lake ? 0.15 : 0.97),
        20 + v + lake * 18,
        24 + v * (lake ? 0.89 : 0.62 + snow * 0.63) + lake * 26,
        255,
      ],
      4 * i,
    )
  }
  ctx.putImageData(image, 0, 0)
  return sheet
}
export function mapPoint(canvas, event) {
  const { left, top, width, height } = canvas.getBoundingClientRect()
  const x = ((event.clientX - left) / width - 0.5) * 420,
    z = ((event.clientY - top) / height - 0.5) * 350
  if (x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south) return null
  return { x, z }
}
export function chart(canvas, game) {
  const c = canvas.getContext('2d')
  const ink = '#111a20',
    gold = '#f7da98',
    pale = '#b39c74',
    blue = '#8ee6ff'
  c.setTransform(1440 / 420, 0, 0, 1200 / 350, 720, 600)
  c.fillStyle = '#0c1418'
  c.fillRect(-210, -175, 420, 350)
  terrain ??= relief()
  c.drawImage(terrain, -115, -170, 230, 340)
  function line(points, color = gold, width = 0.32, fill) {
    c.beginPath()
    for (let [x, z] of points) c.lineTo(x, z)
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function dot(x, z, r, color = pale, fill = ink) {
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.fillStyle = fill
    c.fill()
    c.strokeStyle = color
    c.lineWidth = 0.32
    c.stroke()
  }
  function box(x, z, w, h, fill = ink, stroke = pale) {
    c.fillStyle = fill
    c.fillRect(x - w / 2, z - h / 2, w, h)
    c.lineWidth = 0.31
    c.strokeStyle = stroke
    c.strokeRect(x - w / 2, z - h / 2, w, h)
  }
  function type(name, x, z, size = 5.45, color = gold, align = 'center') {
    c.textAlign = align
    c.fillStyle = color
    c.font = size + 'px Georgia'
    c.fillText(name, x, z)
  }
  function leader(title, x, z, end, labelZ) {
    const d = end > 0 ? 1 : -1
    line(
      [
        [x, z],
        [end - d * 5, labelZ],
        [end, labelZ],
      ],
      pale,
      0.18,
    )
    dot(x, z, 0.47, pale, gold)
    type(title, end + d * 1.8, labelZ + 1.83, 6.61, '#e4cfac', d > 0 ? 'left' : 'right')
  }
  for (let i = 0; i < 2; i++) box(0, 0, 419 - i * 2, 349 - i * 2, 'transparent', i ? '#806f55' : pale)
  for (let d of [-1, 1]) {
    for (let k = -170; k <= 170; k += 5) {
      line(
        [
          [d * 208, k],
          [d * (k % 15 ? 207 : 205.8), k],
        ],
        pale,
        0.17,
      )
    }
    const route = [
      [0, 67],
      [d * 10, 56],
      [d * 31, 50],
      [d * 32, 29],
      [d * 32, 10],
    ]
    for (let z = 6; z > -75; z--) route.push([d * (32 + 1.6 * sin(z * 0.172)), z])
    route.push([29 * d, -81], [16 * d, -82], [0, -82])
    line(route, '#ba9e714a', 2.2)
    line(route, '#d6bc8a9d', 0.19)
    for (let z of d < 0 ? [-76, -57, -46, -34, 4, 13] : [-74, -64, -43, -32, -23, 12, 21, 52]) {
      box(42 * d, z, 5.3, 6.2, '#332f27')
      line(
        [
          [42 * d, z - 3],
          [42 * d, z + 3],
        ],
        pale,
      )
    }
    for (let j = 0; j < 4; j++) box(d * (13 + j * 9.31), 82, 6.2, 5.3, '#332f27')
    for (let z = -30; z <= 0; z += 7.5) dot(d * 15, z, 1.7)
  }
  for (const road of wildRoads) {
    line(road, '#eed08a59', 1.65)
    line(road, '#ebd29da8', 0.39)
  }
  for (let i = 0; i < 290; i++) {
    const x = (i % 2 ? 1 : -1) * (49 + 22 * (0.5 + 0.5 * cos(i * 82.73))),
      z = 108 * sin(i * 7.7538)
    if (hillside(x, z) < 0 || (abs(x - 61) < 6 && abs(z + 5) < 7)) continue
    line(
      [
        [x - 1.2, z + 0.8],
        [x, z - 2.1],
        [x + 1.2, z + 0.8],
      ],
      '#aeaa8652',
      0.23,
      '#15201e77',
    )
  }
  dot(0, -102, 10, pale, '#16222e')
  dot(0, -102, 6, pale, '#2a353a')
  for (let i = 0; i < 20; i++)
    if (i % 5) dot(10 * sin((tau * i) / 20), -102 + 10 * cos((tau * i) / 20), 0.87)
  for (let x of [-7, 7]) for (let j = 0; j < 4; j++) box(x, 94 + 5 * j, 1.81, 1.81)
  dot(0, 106, 4.5, gold, '#645122')
  for (let [x, z] of [
    [63, -5],
    [64, 61],
  ]) {
    dot(x, z, 3.22)
    for (let d of [1, -1])
      line(
        [
          [x - 3.8, z - d * 3.8],
          [x + 3.8, z + d * 3.8],
        ],
        gold,
        0.86,
      )
  }
  box(-57, 30, 36, 1.68)
  for (let i = -3; i <= 3; i++) dot(-57 + i * 6, 30, 1.4)
  box(0, -30, 48, 88, '#333539')
  box(0, -12, 33, 45, '#1c3742')
  box(0, -30, 11, 8)
  box(0, -52.8, 24, 34.7, '#24242a')
  for (let d of [-1, 1]) {
    for (let z of [11, -6, -29, -51, -71]) {
      dot(d * 22, z, 4.06)
      dot(d * 22, z, 3, pale, '#5c5141')
    }
    dot(d * 8.36, 12.59, 3.8)
    for (let j = 0; j < 5; j++) dot(9 * d, -41 - 6 * j, 1.28)
    for (let j = 0; j < 4; j++) dot(d * 4.06, 29.19 + j * 5.25, 1.05)
  }
  dot(0, -56, 7.5, pale, '#192127')
  dot(0, -56, 6.68, pale, '#292826')
  box(0, 37.5, 7.6, 21, '#584b3a')
  for (let i = 0; i < 14; i++)
    line(
      [
        [-3.8, 27 + i * 1.5],
        [3.8, 27 + i * 1.5],
      ],
      pale,
      0.19,
    )
  const road = [[0, 75]]
  for (let z = 68; z > 0; z--) road.push([trail(z), z])
  const path = [...wildRoads.at(-1), [-14, 8], [-7, 3], [0, 0], [0, -37]]
  for (let r of [road, path]) {
    line(r, '#ceae6c66', 1.88)
    c.setLineDash([1.16, 0.83])
    line(r, gold, 0.33)
    c.setLineDash([])
  }
  for (let [i, [x, z]] of seals.entries()) dot(x, z, 1.11, blue, game.s.lit[i] ? ink : blue)
  for (const [i, { x, z }] of flames.entries()) {
    const lit = game.s.visited[i]
    c.shadowColor = lit ? '#ffaa42' : 'transparent'
    c.shadowBlur = lit ? 15 : 0
    dot(x, z, 2.93, lit ? gold : '#a4a194')
    dot(x, z, 1.7, lit ? gold : '#b4afa0', lit ? '#ed9414' : ink)
    c.shadowBlur = 0
  }
  for (const [i, r] of shrines.entries()) {
    dot(r.x, r.z, 4.3, game.s.notes[i] ? gold : blue)
    type('✦', r.x, r.z + 2.63, 7.15, game.s.notes[i] ? gold : blue)
  }
  leader('Starfall Pass', 0, -149, -119, -147)
  leader('Glasswater', -89, -12, -119, -8)
  leader('Redspire', 89, 6, 119, -8)
  leader('The Salt Strand', 12, 142, 119, 145)
  leader('Frostwake', 0, -102, -119, -106)
  leader('Memorial garden', -6, -84, -119, -81)
  leader('High altar', 0, -66, 119, -69)
  leader('Sanctum of Ash', 0, -56, -119, -51)
  leader('East windmill', 63, -5, 119, -22)
  leader('Court of the Veil', -5, -9, -119, -21)
  leader('West passage', -14, 12, -119, 5)
  leader('Great gate', 0, 14, 119, 4)
  leader('Vallis Mere', -54, 30, -119, 31)
  leader('Ember Rise', 55, 32, 119, 33)
  leader('Causeway', 1, 37, 119, 52)
  leader('Cinder Moor', -5, 61, -119, 64)
  leader('South watch', -23, 82, -119, 84)
  leader('Dawnbough Abbey', -6, 99, -119, 104)
  type('THE HOLLOW SEE', 158, 98, 7.36)
  type('V I G I L    O F    A S H', 158, 108, 4.77, pale)
  c.save()
  c.translate(158, -96)
  c.scale(1.98, 1.98)
  dot(0, 0, 7.3)
  for (let j = 0; j < 8; j++) {
    c.rotate(pi / 4)
    line(
      [
        [0, 0],
        [1, 1],
        [0, j % 2 ? 10.7 : 6.1],
        [-1, 1],
      ],
      pale,
      0.24,
      j % 2 ? gold : ink,
    )
  }
  type('N', 0, -11.8, 3.1)
  c.restore()
  for (let t of game.targets) {
    c.save()
    c.translate(t.x, t.z)
    c.rotate(pi / 4)
    box(0, 0, 3.4, 3.4, ink, blue)
    box(0, 0, 1.74, 1.74, blue, blue)
    c.restore()
  }
  if (game.s.grave) {
    const { x, z } = game.s.grave
    dot(x, z, 2.1, '#ff9d78', '#4f1e13')
    type('✦', x, z + 1.21, 3.7)
  }
  if (game.s.pin) {
    const { x, z } = game.s.pin
    dot(x, z, 3.83, gold, '#42301a')
    type('✦', x, z + 2.04, 5.54)
    line(
      [
        [x, z - 4.1],
        [x, z - 8.5],
      ],
      gold,
      0.7,
    )
  }
  c.translate(game.p.x, game.p.z)
  c.scale(1.28, 1.28)
  c.rotate(-game.p.yaw)
  c.shadowBlur = 14
  c.shadowColor = '#ffd782'
  line(
    [
      [0, -4.11],
      [2.58, 2.94],
      [0, 1.51],
      [-2.58, 2.94],
    ],
    '#2f2014',
    0.51,
    '#fff4cb',
  )
  c.shadowBlur = 0
}
