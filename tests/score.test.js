import { test } from 'node:test'
import assert from 'node:assert/strict'
import { conduct } from '../src/score.js'

test('the score fades into combat and resolves before the opening bell returns', () => {
  const cue = conduct()
  assert(cue(false, 3, 3).gain > 0)
  assert.equal(cue(true, 4, 4).gain, 0)
  assert.equal(cue(true, 4.3, 4.3).seek, undefined)
  assert.equal(cue(true, 4.76, 4.76).seek, 78.3)
  assert(cue(true, 79, 5).gain > 0)
  assert.equal(cue(false, 103, 29).gain, 0)
  assert.equal(cue(false, 103.8, 29.8).seek, 154.6)
  assert(cue(false, 156, 31).gain > 0)
  assert.equal(cue(false, 177.8, 53).gain, 0)
  assert.equal(cue(false, 178.7, 53.9).seek, 0)
})
test('a brief cancelled transition does not seek, sustained combat loops', () => {
  const cue = conduct()
  cue(true, 7, 7)
  assert(cue(false, 7.2, 7.2).gain > 0)
  assert.equal(cue(true, 10, 10).gain, 0)
  assert.equal(cue(true, 11, 11).seek, 78.3)
  assert.equal(cue(true, 153.4, 86).gain, 0)
  assert.equal(cue(true, 154.2, 86.8).seek, 78.3)
})
