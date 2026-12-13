import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, PlaneGeometry, Vector3 } from 'three'
import { mantle } from '../src/cape.js'

function fixture() {
  const root = new Group(),
    hips = new Group(),
    body = new Group()
  hips.position.y = 0.973
  const geometry = new PlaneGeometry(1, 1, 36, 32)
  const animate = mantle(root, hips, body, [], geometry, new Float32Array(37))
  const particles = geometry.attributes.position
  let t = 0
  function step(speed = 0, dt = 1 / 60, tuck = 0) {
    root.position.z -= dt * speed
    animate((t += dt), dt, { speed }, tuck)
    return new Vector3().fromBufferAttribute(particles, 18)
  }
  step(0, 0)
  return { step, root, hips, body, particles }
}
test('a sprint lifts the hem, which keeps moving after stopping and settles under gravity', () => {
  const { step, particles } = fixture()
  for (let i = 0; i < 90; i++) step()
  const idle = step()
  for (let i = 0; i < 45; i++) step(7)
  const run = step(7)
  assert(run.y > idle.y + 0.24 && run.z > idle.z + 0.45)
  assert(step().z > idle.z + 0.38)
  for (let i = 0; i < 110; i++) step()
  assert(step().y < idle.y + 0.12)
  assert(Math.abs(particles.getY(32 * 37 + 18) - 1.563) < 0.001)
})
test('turns carry momentum and fast travel clears it immediately', () => {
  const { step, root } = fixture()
  for (let i = 0; i < 40; i++) step(5)
  const before = step(5)
  root.rotation.y = 0.85
  assert(step().x < before.x - 0.11)
  root.position.x = 90
  const reset = step()
  assert(Math.abs(reset.x) < 0.05 && reset.z < 0.5)
})
test('cloth stays finite and above the floor through a low frame rate roll and recovery', () => {
  const { step, hips, particles } = fixture()
  for (let i = 0; i <= 60; i++) {
    const phase = Math.min(1, i / 15)
    hips.rotation.x = -2 * Math.PI * phase
    const roll = Math.sin(Math.PI * phase)
    hips.position.y = 0.973 - 0.37 * roll
    step(roll * 9, i % 2 ? 0.06 : 0.015, Math.min(1, roll * 1.8))
    for (let j = 0; j < particles.count; j++) {
      assert(particles.getY(j) > 0.04 && particles.getY(j) < 2.5)
      assert(Math.abs(particles.getX(j)) < 2 && Math.abs(particles.getZ(j)) < 2)
    }
  }
  assert(step().y < 0.4)
})
