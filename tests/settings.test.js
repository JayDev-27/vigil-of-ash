import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, preferences } from '../src/preferences.js'

test('audio and camera preferences survive a reload separately from game progress', () => {
  const data = new Map([['vigil-progress-1', 'save']])
  const store = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) }
  const prefs = preferences(store)
  Object.assign(prefs, { master: 0, music: 35, effects: 85, invert: true, distance: 6.01, shake: false })
  prefs.save()
  assert.equal(data.get('vigil-progress-1'), 'save')
  assert.deepEqual(JSON.parse(JSON.stringify(preferences(store))), {
    ...defaults,
    master: 0,
    music: 35,
    effects: 85,
    invert: true,
    distance: 6.01,
    shake: false,
  })
})
test('invalid preferences cannot silence the game or break the camera', () => {
  for (const val of [
    'not json',
    'null',
    '{"speed":-1,"master":"off","music":125,"invert":1,"distance":0,"save":"no"}',
  ]) {
    const prefs = preferences({ getItem: () => val })
    assert.deepEqual(JSON.parse(JSON.stringify(prefs)), defaults)
  }
})
