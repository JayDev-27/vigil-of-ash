// A clockwise landscape viewport for phones whose browser cannot lock orientation.
// Keep all pointer math in the same coordinate system as the renderer.
const touchQuery = globalThis.matchMedia?.('(pointer: coarse)')
export const coarse = () => !!touchQuery?.matches
export const sideways = () => coarse() && innerHeight > innerWidth
export function axes(x, y, rotated = sideways()) {
  return rotated ? [y, -x] : [x, y]
}
export function localPoint(rect, event, rotated = sideways()) {
  const u = (event.clientX - rect.left) / rect.width
  const v = (event.clientY - rect.top) / rect.height
  return rotated ? [v, 1 - u] : [u, v]
}
export function movement(dx, dy, radius, running = false) {
  const distance = Math.hypot(dx, dy)
  const amount = Math.min(1, Math.max(0, (distance / radius - 0.12) / 0.88))
  const scale = amount / (distance || 1)
  return { x: dx * scale, y: -dy * scale, sprint: distance > radius * (running ? 1.09 : 1.32) }
}
export async function fullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }
    await document.documentElement.requestFullscreen?.()
    if (coarse()) await screen.orientation?.lock?.('landscape')
  } catch {
    // Safari and embedded browsers may only support the CSS landscape view.
  }
}
export function touchPad($, touch, press, start, game, canPlay) {
  const pad = $('stick'),
    nub = pad.firstElementChild,
    field = $('playfield')
  const keys = new Map(),
    buttons = new Map()
  let pointer = null,
    ox,
    oy,
    radius,
    guardTap = false
  function zero() {
    pointer = null
    Object.assign(touch, { x: 0, y: 0, sprint: false })
    nub.style.transform = ''
    pad.style.transform = ''
    pad.classList.remove('moving', 'running')
  }
  function release(e) {
    if (pointer === e.pointerId) zero()
    const btn = keys.get(e.pointerId)
    if (!btn) return
    keys.delete(e.pointerId)
    if (![...keys.values()].includes(btn)) btn.classList.remove('held')
  }
  function reset() {
    zero()
    for (const btn of keys.values()) btn.classList.remove('held')
    keys.clear()
    guardTap = false
  }
  for (const btn of document.querySelectorAll('[data-key]')) {
    const k = btn.dataset.key
    buttons.set(k, btn)
    btn.onpointerdown = (e) => {
      if (!canPlay() || e.button !== 0) return
      e.preventDefault()
      btn.setPointerCapture(e.pointerId)
      keys.set(e.pointerId, btn)
      btn.classList.add('held')
      start()
      if (k === 'guard') guardTap = true
      else press(k)
    }
    btn.onclick = (e) => {
      if (e.detail === 0 && canPlay()) press(k)
    }
    btn.onlostpointercapture = release
  }
  const zone = $('moveZone')
  function update(e) {
    if (pointer !== e.pointerId) return
    const [x, y] = axes(e.clientX - ox, e.clientY - oy)
    Object.assign(touch, movement(x, y, radius, touch.sprint))
    if (game.p.crouch) touch.sprint = false
    pad.classList.toggle('running', touch.sprint)
    nub.style.transform = 'translate(' + touch.x * radius + 'px,' + -touch.y * radius + 'px)'
  }
  zone.onpointerdown = (e) => {
    if (!canPlay() || pointer !== null || e.button !== 0) return
    e.preventDefault()
    pointer = e.pointerId
    zone.setPointerCapture(pointer)
    start()
    const bounds = pad.getBoundingClientRect()
    ox = bounds.left + bounds.width / 2
    oy = bounds.top + bounds.height / 2
    radius = bounds.width * 0.34
    const [dx, dy] = axes(e.clientX - ox, e.clientY - oy)
    if (Math.hypot(dx, dy) > bounds.width * 0.56) {
      const [u, v] = localPoint(field.getBoundingClientRect(), e)
      const clamp = (n, len) => Math.min(len - radius, Math.max(radius, n))
      const x = clamp(u * field.clientWidth, field.clientWidth) - u * field.clientWidth
      const y = clamp(v * field.clientHeight, field.clientHeight) - v * field.clientHeight
      pad.style.transform = 'translate(' + (dx + x) + 'px,' + (dy + y) + 'px)'
      ox = e.clientX + (sideways() ? -y : x)
      oy = e.clientY + (sideways() ? x : y)
    }
    pad.classList.add('moving')
    update(e)
  }
  zone.onpointermove = update
  zone.onlostpointercapture = release
  window.addEventListener('pointercancel', (e) => {
    release(e)
    guardTap = false
  })
  window.addEventListener('pointerup', release)
  function held(k) {
    // A quick parry tap may begin and end between two animation frames.
    if (k === 'guard' && guardTap) {
      guardTap = false
      return true
    }
    return buttons.get(k).classList.contains('held')
  }
  function sync(prompt) {
    const helm = game.sea?.mode === 'helm' && !game.room
    const deck = game.sea?.mode === 'deck' && !game.room
    const mode = helm ? 'helm' : deck ? 'deck' : 'walk'
    if ($('hud').dataset.mode !== mode) {
      $('hud').dataset.mode = mode
      reset()
      buttons.get('lock').querySelector('span').textContent = helm ? 'Course' : 'Lock'
    }
    const locked = helm ? game.sea.auto != null : !!game.lock
    const lock = buttons.get('lock')
    if (lock.getAttribute('aria-pressed') !== String(locked)) lock.setAttribute('aria-pressed', locked)
    const use = buttons.get('use')
    const label = helm ? (prompt?.[1] === 'moor' ? 'Dock' : 'Anchor') : 'Use'
    if (use.querySelector('span').textContent !== label) use.querySelector('span').textContent = label
    const active = !!prompt && !['critical', 'wait'].includes(prompt[1])
    use.toggleAttribute('hidden', !active)
  }
  return { held, reset, sync }
}
