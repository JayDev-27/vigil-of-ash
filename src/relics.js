import { Batch, group, cos, sin, pi, tau, mix } from './mesh.js'
import { floor, obs } from './world.js'
export const relics = [
  { x: -13.8, z: -5.5, angle: 1.8, name: 'Feather of the Exile', text: 'Stamina recovers 30% faster' },
  { x: 13.5, z: -23.4, angle: -1, name: 'Vial of Cinders', text: 'Carry one more Ember Flask' },
  { x: -10.2, z: -49.3, angle: 1.41, name: 'Heart of the Sun', text: 'Sunburst costs 8 less focus' },
  { x: -6, z: -82, angle: 0.81, name: 'Signet of the Watch', text: 'Dodges cost 6 less stamina' },
  { x: -54, z: 18, angle: -0.16, name: 'Pearl of Vallis', text: 'Recover 4 extra focus per strike' },
  { x: 56, z: -7, angle: 0.32, name: 'Cinder Spurs', text: 'Sprinting costs half as much stamina' },
  { x: 3.5, z: 105, angle: -2.69, name: 'Dawnbough Resin', text: 'Flasks restore 24 more health' },
]
// Brass reliquaries have a separate pivot on the back edge of each lid.
export function treasures({ scene, M }, fx) {
  const hardware = relics.map(({ x, z, angle }) => {
    const y = floor(z, x) + 0.034,
      base = group(scene, x, y, z),
      lid = group(base, 0, 0.645, -0.32)
    base.rotation.y = angle
    const b = new Batch(),
      S = M.steel,
      R = M.rock,
      G = 0xba8746,
      P = M.plain
    b.box(R, 0x8d5c33, 0, 0.39, 0, 1.15, 0.52, 0.68)
    b.box(P, 0x1f1313, 0, 0.649, 0, 1.1, 0.028, 0.612)
    for (let v of [0.19, 0.604]) b.box(S, G, 0, v, 0, 1.23, 0.061, 0.725)
    for (let side of [-1, 1]) {
      b.box(S, G, side * 0.48, 0.406, 0, 0.084, 0.462, 0.752)
      for (let j = 0; j < 4; j++) b.ball(S, 0xe5be78, side * 0.48, 0.234 + j * 0.111, 0.378, 0.017)
      for (let k of [-1, 1]) b.cyl(S, G, side * 0.468, 0.11, k * 0.25, 0.141, 0.102, 0.21, 8)
    }
    b.ring(S, G, 0, 0.444, 0.37, 0.118, 0.017)
    for (let i = 0; i < 8; i++)
      b.line(
        S,
        G,
        [0, 0.444, 0.37],
        [0.096 * cos((i * pi) / 4), 0.444 + 0.096 * sin((i * pi) / 4), 0.37],
        0.018,
        0.005,
      )
    b.finish(base)
    b.cyl(R, 0x936646, 0, 0, 0.32, 0.348, 0.348, 1.18, 16, [0, 0, pi / 2])
    for (let dx of [-0.533, -0.312, 0, 0.312, 0.533]) {
      b.cyl(S, G, dx, 0, 0.32, 0.356, 0.356, 0.056, 16, [0, 0, pi / 2])
      b.ball(S, 0xebc27d, dx, 0.357, 0.32, 0.031)
    }
    b.finish(lid)
    obs.push([x, z, 0.623])
    const lamp = fx.glow(x, y + 1.19, z, 0xffcd72, 0.73, 1.81, 3.21),
      star = fx.glow(x, y + 1.18, z, 0xffda99, 1.3, 0.17, 4)
    return { lid, lamp, star }
  })
  return (t, dt, taken) => {
    hardware.forEach(({ lid, lamp, star }, i) => {
      lamp.visible = star.visible = !taken[i]
      lamp.material.opacity = 0.77 + 0.23 * cos(t * 3.2 + i)
      star.position.y = lamp.position.y += sin(t * 2.7 + i) * dt * 0.123
      lid.rotation.x = mix(lid.rotation.x, taken[i] ? -1.61 : 0, 1 - Math.exp(-dt * 5.3))
    })
  }
}

// The crown hovers over the mosaic so the player can approach the altar
// from any side without colliding with a new prop after Maelor falls.
export function highAltar({ scene, M }, fx) {
  const y = floor(-66, 0),
    b = new Batch(),
    root = group(scene, 0, y, -66),
    rim = group(root, 0, 1.94, 0),
    stars = group(root),
    S = M.steel,
    G = M.glass,
    brass = 0xdba047,
    gold = 0xffdfa1
  for (const radius of [0.68, 0.77, 1.54, 1.65])
    b.ring(S, brass, 0, 0.024, 0, radius, 0.023, [pi / 2, 0, 0], 64)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    b.at(0, 0, 0, a)
    b.line(S, gold, [0, 0.039, 0.8], [0, 0.039, 1.51], 0.047, 0.006)
    b.box(G, 0xeaa04c, 0, 0.04, 1.27, 0.059, 0.027, 0.14)
  }
  b.at()
  b.finish(root, false)
  for (let h of [0, 0.064, 0.16]) b.ring(S, gold, 0, h, 0, 0.56, 0.033, [pi / 2, 0, 0], 48)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      h = i % 2 ? 0.47 : 0.735
    b.at(0, 0, 0, a)
    b.box(S, brass, 0, 0.086, 0.539, 0.294, 0.169, 0.045)
    b.box(G, i % 2 ? 0xff8022 : 0xffdc79, 0, 0.1, 0.568, 0.061, 0.061, 0.04, [0, 0, pi * 0.25])
    for (const side of [-1, 1]) {
      b.line(S, gold, [side * 0.142, 0.17, 0.53], [0, h - 0.08, 0.63], 0.033, 0.02)
      b.line(S, brass, [side * 0.118, 0.19, 0.533], [0, 0.255, 0.573], 0.025)
    }
    b.line(S, brass, [0, 0.198, 0.557], [0, h + 0.088, 0.683], 0.068, 0.002)
    b.ball(G, 0xffc143, 0, h - 0.096, 0.654, 0.04, 0.071, 0.04)
  }
  b.at()
  b.finish(rim, false)
  for (let i = 0; i < 60; i++) {
    let a = 2.4 * i,
      r = 0.48 + 0.97 * sin(a * 53) ** 2
    b.ball(
      G,
      0xffbd41,
      r * sin(a),
      0.1 + 2.78 * (i / 60) ** 2,
      r * cos(a),
      0.008 + (0.011 * (i % 4)) / 3,
      0.035,
      0.011,
      null,
      6,
    )
  }
  b.finish(stars, false)
  const halo = fx.glow(0, y + 1.76, -66, 0xffbe46, 1.45, 2.42, 2.67)
  root.visible = halo.visible = false
  return (t, visible) => {
    root.visible = halo.visible = visible
    rim.rotation.y = t * 0.54
    rim.position.y = 1.96 + sin(t * 1.87) * 0.094
    stars.rotation.y = t * 0.33
    stars.position.y = 0.09 * sin(t * 2.25)
  }
}
