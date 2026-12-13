import { test } from 'node:test'
import assert from 'node:assert/strict'
import { waveHeight, moorings } from '../src/tide.js'
import { hillside } from '../src/land.js'

test('the swell fades at the beach and never exposes the offshore floor', () => {
  for (let x = -106; x <= 106; x += 4) {
    assert.equal(Math.abs(waveHeight(x, 144, 3)), 0)
    for (let z = 153; z <= 168; z++)
      for (let t = 0; t < 14; t += 0.49) {
        assert(waveHeight(x, z, t) > hillside(x, z), JSON.stringify({ x, z, t }))
      }
  }
})
test('each ship rides a changing sea at its mooring', () => {
  for (const [x, z, yaw, k] of moorings) {
    assert(Number.isFinite(yaw) && k > 0)
    const h = Array.from({ length: 240 }, (_, i) => waveHeight(x, z, i / 12))
    assert(Math.min(...h) < -0.35 && Math.max(...h) > 0.35)
    assert(h.every((y) => Math.abs(y) < 0.82))
  }
})
