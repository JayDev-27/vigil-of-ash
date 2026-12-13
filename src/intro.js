import { coarse, fullscreen } from './mobile.js'
// The scene can finish before the reel does. Only an explicit "Watch intro"
// keeps the player on this screen, and decoding video is always optional.
const chapters = [
  [0, 'Cinder Moor', 'Cross the lantern bridge or slip through the western shallows.'],
  [3.7, 'The Hollow See', 'Light a flame to unlock fast travel across the valley.'],
  [8.37, 'Salt Strand', 'Search the captain’s journal for a way below deck.'],
  [11.57, 'Isle of Glass', 'Follow the blue lanterns to the gates of Prism Citadel.'],
  [14.57, 'Prism Citadel', 'Time your guard against a blow, then strike to riposte.'],
]
export function introduction($, enter) {
  const cover = $('loading'),
    film = $('reel'),
    action = $('watch'),
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let ready = false,
    watching = false,
    leaving = false,
    timer,
    previous = -1,
    failed = false
  function chapter() {
    const index = chapters.findLastIndex(([start]) => film.currentTime >= start)
    if (index < 0 || index === previous) return
    previous = index
    const [, name, tip] = chapters[index]
    $('location').textContent = name
    $('tip').textContent =
      coarse() && index === 0 ? 'Drag the left stick to move. Swipe the scene to look around.' : tip
    ;[...$('shots').children].forEach((mark, i) => mark.classList.toggle('current', i === index))
    if (!reduced)
      for (const el of [$('tip'), $('location')])
        el.animate(
          [
            { opacity: 0, transform: 'translateY(5px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 530 },
        )
  }
  for (const _ of chapters) $('shots').append(document.createElement('i'))
  for (let i = 0; i < 45; i++) {
    const ember = document.createElement('i')
    ember.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;animation-duration:' +
      (6 + Math.random() * 11) +
      's;animation-delay:-' +
      Math.random() * 18 +
      's'
    $('cinders').append(ember)
  }
  const wide = $('wide')
  wide.hidden = !coarse() || !document.fullscreenEnabled
  wide.onclick = fullscreen
  document.addEventListener('fullscreenchange', () => {
    wide.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'
  })
  film.ontimeupdate = chapter
  chapter()
  function schedule() {
    clearTimeout(timer)
    if (ready && !watching) timer = setTimeout(leave, reduced ? 150 : 1700)
  }
  function leave() {
    if (!ready || leaving) return
    clearTimeout(timer)
    leaving = true
    cover.classList.add('fade')
    setTimeout(
      () => {
        cover.hidden = true
        film.pause()
        $('hud').inert = false
        enter()
        window.ready = true
      },
      reduced ? 0 : 540,
    )
  }
  function button() {
    action.textContent = watching
      ? ready
        ? 'Enter world'
        : 'Skip intro'
      : failed
        ? 'Enter world'
        : 'Watch intro'
    action.disabled = failed && !ready
  }
  function unavailable() {
    failed = true
    watching = false
    button()
    schedule()
  }
  function play() {
    film.muted = true
    film.play().catch((err) => {
      if (err.name !== 'AbortError') unavailable()
    })
  }
  // A blocked or interrupted movie must never gate access to the world.
  film.onerror = unavailable
  film.onended = () => {
    watching = false
    button()
    if (ready) leave()
    else if (!reduced) play()
  }
  $('hud').inert = true
  if (!reduced) play()
  function watch(replay = false) {
    clearTimeout(timer)
    if (replay) {
      cover.hidden = false
      cover.classList.remove('fade')
      $('hud').inert = true
      leaving = false
      failed = false
    }
    watching = true
    if (replay || film.ended) film.currentTime = 0
    play()
    button()
    action.focus({ preventScroll: true })
  }
  action.onclick = () => {
    if (watching || failed) {
      watching = false
      if (ready) leave()
      else {
        film.pause()
        button()
      }
    } else watch()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (cover.hidden || e.metaKey || e.ctrlKey) return
      e.stopPropagation()
      if (
        e.code === 'Tab' ||
        ((document.activeElement === action || document.activeElement === wide) && e.code === 'Enter')
      )
        return
      if (['Space', 'Escape', 'Enter', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault()
        if (!e.repeat) leave()
      }
    },
    true,
  )
  function progress(n, stage) {
    const percent = Math.round(100 * n)
    $('stage').textContent = stage
    $('amount').textContent = percent + '%'
    cover.style.setProperty('--progress', percent)
    $('gauge').style.setProperty('--done', percent + '%')
    $('gauge').setAttribute('aria-valuenow', percent)
  }
  return {
    progress,
    async stage(n, label) {
      progress(n, label)
      // Yield a paint before synchronous mesh generation and shader compilation.
      await new Promise((resolve) => setTimeout(resolve, 34))
    },
    finish() {
      progress(1, 'World ready')
      ready = true
      button()
      schedule()
    },
    replay() {
      watch(true)
    },
    error() {
      $('tip').textContent =
        'Could not load the world. Enable hardware acceleration in a WebGL 2 browser and reload.'
      film.ontimeupdate = null
      film.pause()
      $('stage').textContent = 'Load failed'
      action.textContent = 'Retry'
      action.disabled = false
      action.onclick = () => location.reload()
    },
  }
}
