import { score } from './score.js'
import { storage } from './storage.js'
// Resonant bells, distant strings and filtered noise, synthesized on the first gesture.
export function sound(prefs) {
  let ctx,
    bus,
    mix,
    songs,
    noise,
    ambience,
    breakers,
    current,
    soundtrack,
    next = 0,
    step = 0
  let enabled = storage.getItem('vigil-sound') !== 'off'
  function start() {
    if (!enabled) return
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume()
      soundtrack?.resume()
      return
    }
    ctx = new AudioContext()
    bus = ctx.createGain()
    mix = ctx.createGain()
    songs = ctx.createGain()
    mix.gain.value = (0.34 * prefs.master) / 100
    bus.gain.value = prefs.effects / 100
    songs.gain.value = prefs.music / 100
    bus.connect(mix)
    songs.connect(mix)
    let limiter = ctx.createDynamicsCompressor()
    mix.connect(limiter).connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const wind = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    wind.buffer = noise
    wind.loop = true
    filter.frequency.value = 310
    ambience = ctx.createGain()
    ambience.gain.value = 0.35
    wind.connect(filter).connect(ambience).connect(bus)
    wind.start()
    current = ctx.createBiquadFilter()
    current.type = 'bandpass'
    current.Q.value = 0.45
    breakers = ctx.createGain()
    breakers.gain.value = 0
    wind.connect(current).connect(breakers).connect(bus)
    try {
      soundtrack = score(ctx, songs)
    } catch {
      /* Keep the synth available in restricted browsers. */
    }
  }
  let fallbackScore = false
  function tone(f, d, v, type = 'sine', end = f, delay = 0, attack = 0.009) {
    const now = ctx.currentTime + delay,
      g = ctx.createGain(),
      s = ctx.createOscillator()
    s.type = type
    s.frequency.setValueAtTime(f, now)
    s.frequency.exponentialRampToValueAtTime(end, now + d)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(v, now + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, now + d)
    s.connect(g).connect(fallbackScore ? songs : bus)
    s.start(now)
    s.stop(now + d + 0.02)
  }
  function hiss(f, d, v, q = 0.8) {
    let t = ctx.currentTime,
      g = ctx.createGain(),
      s = ctx.createBufferSource(),
      b = ctx.createBiquadFilter()
    s.buffer = noise
    b.type = 'bandpass'
    b.frequency.setValueAtTime(f, t)
    b.frequency.exponentialRampToValueAtTime(f * 0.26, t + d)
    b.Q.value = q
    g.gain.setValueAtTime(0.001, t)
    g.gain.linearRampToValueAtTime(v, t + d * 0.16)
    g.gain.exponentialRampToValueAtTime(0.001, t + d)
    s.connect(b).connect(g).connect(bus)
    s.start(t, Math.random())
    s.stop(t + d)
  }
  function bell(f) {
    for (let [i, k] of [1, 2.01, 2.49, 3.02, 4.12, 5.42, 6.73].entries())
      tone(f * k, 4.7 / (1 + i * 0.27), 0.24 / (1 + i), 'sine', f * k * 0.998)
  }
  function play(key, wet) {
    if (!enabled || !ctx) return
    switch (key) {
      case 'moor':
        tone(198, 0.87, 0.089, 'triangle', 124)
        tone(246, 0.54, 0.06, 'triangle', 118, 0.18)
        hiss(692, 1.28, 0.18)
        break
      case 'gate':
        hiss(370, 1.7, 0.87)
        tone(78, 1.28, 0.31, 'triangle', 37)
        for (let i = 0; i < 6; i++) tone(180 + i * 7, 0.29, 0.126, 'triangle', 64, i * 0.177)
        break
      case 'foot':
        hiss(wet ? 2800 : 911, 0.19, 0.24)
        tone(114, 0.104, 0.136, 'sine', 48)
        break
      case 'dodge':
      case 'swing':
      case 'wind':
        hiss(2190, 0.42, 0.41)
        tone(161, 0.34, 0.08, 'triangle', 47)
        break
      case 'wound':
      case 'wave':
      case 'hit':
      case 'guard':
      case 'parry':
        hiss(4290, 0.38, 0.64)
        tone(173, 0.37, 0.47, 'triangle', 33)
        if (key !== 'wound') for (let f of [818, 1341, 2329]) tone(f, key === 'parry' ? 1.4 : 0.52, 0.083)
        break
      case 'seal':
      case 'victory':
      case 'rest':
      case 'grave':
      case 'heal':
      case 'charge':
      case 'end':
        bell(key === 'victory' ? 195.998 : 329.63)
        tone(440, 2, 0.12, 'sine', 440, 0.21)
        break
      case 'death':
      case 'spawn':
      case 'rage':
        bell(73.41)
        hiss(360, 1.55, 0.66)
    }
  }
  function music(battle, paused) {
    if (!ctx || !enabled) return
    mix.gain.setTargetAtTime(((paused ? 0.09 : 0.34) * prefs.master) / 100, ctx.currentTime, 0.12)
    songs.gain.setTargetAtTime(prefs.music / 100, ctx.currentTime, 0.04)
    bus.gain.setTargetAtTime(prefs.effects / 100, ctx.currentTime, 0.04)
    if (soundtrack?.update(battle)) return
    if (ctx.currentTime < next || paused) return
    fallbackScore = true
    let i = step++ % 16,
      r = [73.42, 58.27, 65.41, 55][Math.floor(i / 4)]
    if (i % 4 === 0) {
      for (let k of [1, 1.006, 1.5, 2, 3.012])
        tone(r * k, battle ? 5 : 11, 0.127 / k, 'triangle', r * k * 0.997, 0, battle ? 0.28 : 1.36)
      if (!battle && i === 0) bell(r * 2)
    }
    if (battle) {
      tone(139, 0.61, 0.55, 'sine', 29)
      hiss(195, 0.67, 0.65)
    }
    let f = r * [4, 4.5, 6, 5.333][i % 4]
    if (i % 2 || battle) tone(f, battle ? 1.3 : 4.5, 0.085, 'sine', f * 0.996, 0, 0.37)
    fallbackScore = false
    next = ctx.currentTime + (battle ? 0.553 : 1.61)
  }
  return {
    surf(amount, speed) {
      if (!ctx || !enabled) return
      const t = ctx.currentTime
      const wash = 0.55 + 0.24 * Math.sin(t * 1.76) + 0.21 * Math.sin(t * 1.27)
      breakers.gain.setTargetAtTime(amount * (0.071 + 0.26 * wash ** 2 + 0.012 * Math.abs(speed)), t, 0.16)
      current.frequency.setTargetAtTime(290 + 446 * wash + 27 * Math.abs(speed), t, 0.19)
    },
    play,
    start,
    music,
    get enabled() {
      return enabled
    },
    toggle() {
      enabled = !enabled
      storage.setItem('vigil-sound', enabled ? 'on' : 'off')
      if (enabled) start()
      else {
        soundtrack?.stop()
        ctx?.suspend()
      }
    },
  }
}
