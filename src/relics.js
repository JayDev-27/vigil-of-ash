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
