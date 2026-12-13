// Store only known values, independently of campaign saves.
export const defaults = {
  master: 100,
  music: 100,
  effects: 100,
  speed: 100,
  distance: 5.51,
  invert: false,
  shake: true,
  numbers: true,
}
export const ranges = {
  master: [0, 100, 5],
  music: [0, 100, 5],
  effects: [0, 100, 5],
  speed: [25, 200, 5],
  distance: [3.25, 7.8, 0.01],
}
export function preferences(storage) {
  const prefs = { ...defaults }
  const key = 'vigil-settings'
  try {
    const saved = JSON.parse(storage.getItem(key) ?? '{}')
    for (const k of Object.keys(defaults)) {
      const value = saved?.[k]
      if (typeof value !== typeof defaults[k]) continue
      if (ranges[k] && !(value >= ranges[k][0] && value <= ranges[k][1])) continue
      prefs[k] = value
    }
  } catch {
    /* Leave invalid preferences at their defaults. */
  }
  return Object.assign(prefs, {
    save() {
      storage.setItem(key, JSON.stringify(prefs))
    },
  })
}
