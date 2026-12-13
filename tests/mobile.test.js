import { test } from 'node:test'
import assert from 'node:assert/strict'
import { axes, movement, localPoint } from '../src/mobile.js'

test('rotated touch drags preserve landscape look and joystick directions', () => {
  assert.deepEqual(axes(10, 20, true), [20, -10])
  assert.deepEqual(axes(10, 20, false), [10, 20])
  assert.equal(movement(...axes(50, 0, true), 36).y, 1)
  assert.equal(movement(...axes(0, 50, true), 36).x, 1)
})
test('world and sea chart coordinates survive rotation and inset margins', () => {
  const normal = { left: 50, top: 8, width: 360, height: 300 }
  const portrait = { left: 12, top: 50, width: 300, height: 360 }
  for (const [x, y] of [
    [0, 0],
    [0.5, 0.5],
    [0.25, 0.75],
    [1, 1],
  ]) {
    const from = localPoint(normal, { clientX: 50 + x * 360, clientY: 8 + y * 300 }, false)
    const to = localPoint(portrait, { clientX: 12 + 300 * (1 - y), clientY: 50 + x * 360 }, true)
    assert.deepEqual(from, to)
  }
})
test('joystick ignores drift and caps diagonal motion', () => {
  const center = movement(2, 2, 35)
  assert.equal(Math.hypot(center.x, center.y), 0)
  const partial = movement(14, 0, 35)
  assert(partial.x > 0 && partial.x < 1)
  const full = movement(60, 60, 35)
  assert(Math.abs(Math.hypot(full.x, full.y) - 1) < 1e-6)
})
test('sprinting has a release threshold to avoid flicker at the rim', () => {
  assert(!movement(0, 42, 35).sprint)
  assert(movement(0, 48, 35).sprint)
  assert(movement(0, 42, 35, true).sprint)
  assert(!movement(0, 35, 35, true).sprint)
})
