// Cue points in Bells of the High Walk. Stream a single compressed master, even
// on mobile. Fade before seeking so a change of room never cuts a loud chord.
const cues = {
  moor: [0, 74.5, 1.32],
  duel: [78.3, 153.2, 1.08],
  release: [154.6, 177.7, 1.28],
}

export function conduct() {
  let phase = 'moor',
    changeAt = null
  return (battle, position, now) => {
    let target = phase
    if (battle) target = 'duel'
    else if (phase === 'duel') target = 'release'
    else if (position >= cues.release[1]) target = 'moor'
    if (target !== phase || position >= cues[phase][1]) {
      changeAt ??= now + 0.72
      if (now < changeAt) return { gain: 0 }
      phase = target
      changeAt = null
      return { seek: cues[phase][0], gain: 0 }
    }
    changeAt = null
    return { gain: cues[phase][2] }
  }
}

export function score(ctx, bus) {
  const path = './music/high-walk.mp3'
  const media = new Audio(window.vigilAssets?.[path] ?? path)
  const volume = ctx.createGain()
  volume.gain.value = 0
  ctx.createMediaElementSource(media).connect(volume).connect(bus)
  const cue = conduct()
  let failed = false,
    prior = -1,
    running = false
  media.loop = true
  media.addEventListener('error', () => {
    failed = true
  })
  function resume() {
    if (failed || running) return
    running = true
    media.play().catch((error) => {
      if (error.name !== 'AbortError') failed = true
      running = false
    })
  }
  resume()
  return {
    resume,
    stop() {
      running = false
      media.pause()
    },
    update(battle) {
      if (failed) return false
      if (media.readyState < 2 || media.seeking) return true
      const time = ctx.currentTime
      const { seek, gain } = cue(battle, media.currentTime, time)
      if (seek !== undefined) media.currentTime = seek
      if (prior !== gain) {
        volume.gain.setTargetAtTime(gain, time, gain === 0 ? 0.135 : 0.48)
        prior = gain
      }
      return true
    },
  }
}
