import { coarse, fullscreen } from './mobile.js'
import { defaults, ranges } from './preferences.js'

// Each page has at most four rows so that even a short landscape screen fits.
const glyphs = {
  Settings:
    'M12 2l2 2 3-.2 1.3 2.8L21 8l-.2 3 1.2 2.5-2.2 2.4-.5 3-3 .6L14 22l-2-1-2 1-2.4-2.5-3-.6-.5-3L2 13.5 3.2 11 3 8l2.7-1.4L7 3.8l3 .2z M12 7a5 5 0 1 0 .01 0 M12 10v4m-2-2h4',
  Journey: 'M12 3a9 9 0 1 0 .01 0 M12 1v4m0 14v4M1 12h4m14 0h4 M17 7l-3 7-7 3 3-7z M10 10l4 4',
  Character: 'M4 11V9a8 8 0 1 1 16 0v2l-3 9-4 2v-8l5-4-6 1-6-1 5 4v8l-4-2z M12 2v8M7 14l1 3m9-3-1 3',
  Controls: 'M4 8Q6 4 10 7h4q4-3 6 1l2 9q0 4-4 1l-3-3H9l-3 3q-4 3-4-1z M6 11h4m-2-2v4m7-2h.5m2-2h.5',
  Gallery: 'M2 5h20v14H2z M2 17l6-6 5 5 3-3 6 5 M16 8a1.4 1.4 0 1 0 .01 0',
  Resume: 'M7 4l12 8-12 8z',
  Flame:
    'M13 2c0 6-7 6-6 12-2 0-2-2-2-3-5 13 16 16 14 1-1 2-2 2-2 2 1-6-2-10-4-12z M12 12c-1 4-5 5 0 10 5-4 1-6 0-10z',
  Crown: 'M2 5l6 6 4-8 4 8 6-6-3 12H5z M5 20h14',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  reset: 'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
  tick: 'M4 12l5 5L20 6',
}
function icon(name) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + glyphs[name] + '"/></svg>'
}
const guides = [
  [
    'Castle',
    'Cross the lantern bridge or follow the shallows west. Enter through a gold diamond door. Defeat the Keepers near the blue flames and break both seals to summon the Warden.',
  ],
  [
    'Secrets',
    'Climb both flights to the sealed coffer. Read the journal to find a hidden door. The glowing floor seal wakes the guardian.',
  ],
  [
    'Survival',
    'Spend ash at a flame and reclaim lost ash where you fell. Seek seven brass reliquaries for permanent upgrades. Awaken all four outer shrines to gain Dusk Ward.',
  ],
  [
    'Outer Sea',
    'Take either pier at Salt Strand. Board the ship and walk to the wheel. Choose a harbor on the chart or steer by hand. Anchor to search the captain’s cabin for a hidden hold.',
  ],
]
const keys = {
  Movement: [
    ['Move · sprint · walk', 'WASD · Shift · Alt', 'Left stick · push past rim'],
    ['Look around', 'Drag · arrows · M', 'Swipe the scene'],
    ['Jump · plunge', 'F · then J', 'Jump then Strike'],
    ['Crouch · backstab', 'C · then J', 'Sneak then Strike'],
  ],
  Combat: [
    ['Lock · switch', 'Q · Tab', 'Tap Lock'],
    ['Strike · heavy', 'LMB / J · RMB / K', 'Strike · hold Heavy'],
    ['Guard · parry', 'Ctrl / G', 'Hold · time Guard'],
    ['Roll · backstep', 'Space', 'Roll moving · still'],
  ],
  Actions: [
    ['Sunburst · flask', 'X · R', 'Art · flask'],
    ['Interact · rest', 'E', 'Prompt or Use'],
    ['Map · menu', 'N · Esc', 'Compass · menu'],
    ['Objective · HUD', 'T · H', 'Journey'],
  ],
  Sailing: [
    ['Speed · steer', 'W / S · A / D', 'Left stick'],
    ['Auto-sail', 'Q', 'Course'],
    ['Select harbor', 'N · click chart', 'Compass · tap chart'],
    ['Anchor · dock', 'E', 'Anchor · Dock'],
  ],
}
export function pauseMenu(api) {
  const { $, game, audio, prefs, detailLevels } = api
  const entries = $('entries'),
    pages = $('pages'),
    foot = $('foot'),
    sections = $('sections'),
    panel = $('panel')
  let section, page, mode, index
  const node = (parent, tag, text = '', cls = '') => {
    const el = document.createElement(tag)
    el.className = cls
    el.textContent = text
    parent.append(el)
    return el
  }
  function button(parent, label, action, cls = '') {
    const b = node(parent, 'button', label, cls)
    b.onclick = () => {
      audio.start()
      action()
    }
    return b
  }
  function arrow(parent, direction, label, action) {
    const b = button(parent, '', action, 'step')
    b.innerHTML = icon(direction)
    b.setAttribute('aria-label', label)
  }
  function row(label) {
    const el = node(entries, 'div', '', 'setting')
    node(el, 'span', label)
    return node(el, 'div', '', 'adjust')
  }
  function info(label, value) {
    node(row(label), 'span', value)
  }
  function action(label, fn, disabled = false) {
    const b = button(entries, label, fn, 'activity')
    b.insertAdjacentHTML('beforeend', icon('next'))
    b.disabled = disabled
  }
  function note(message) {
    node(foot, 'span', message)
  }
  function tabs(names) {
    for (const name of names) {
      const b = button(pages, name, () => {
        page = name
        index = 0
        refresh()
      })
      b.setAttribute('aria-pressed', page === name)
    }
  }
  function cycle(parent, label, value, fn) {
    arrow(parent, 'back', 'Previous ' + label, () => fn(-1))
    node(parent, 'span', value)
    arrow(parent, 'next', 'Next ' + label, () => fn(1))
  }
  function toggle(label, active, fn) {
    const b = button(row(label), active ? 'On' : 'Off', fn, 'flip')
    b.setAttribute('aria-label', label)
    b.setAttribute('aria-pressed', active)
    b.insertAdjacentHTML('beforeend', '<i></i>')
  }
  function flag(label, key) {
    toggle(label, prefs[key], () => {
      prefs[key] = !prefs[key]
      prefs.save()
      refresh()
    })
  }
  function slider(label, key) {
    const parent = row(label)
    const input = node(parent, 'input')
    const output = node(parent, 'output')
    const [min, max, step] = ranges[key]
    input.type = 'range'
    Object.assign(input, { min, max, step, value: prefs[key] })
    input.setAttribute('aria-label', label)
    function update() {
      const v = input.valueAsNumber
      output.textContent = key === 'distance' ? v.toFixed(2) + ' m' : v + '%'
      input.setAttribute('aria-valuetext', output.textContent)
      input.style.setProperty('--fill', ((v - min) / (max - min)) * 100 + '%')
    }
    input.oninput = () => {
      prefs[key] = input.valueAsNumber
      update()
      prefs.save()
    }
    update()
  }
  function settings() {
    tabs(['Display', 'Audio', 'Camera'])
    let reset
    if (page === 'Display') {
      const modes = [...detailLevels.keys()]
      cycle(row('Graphics quality'), 'quality', detailLevels.get(api.quality()), (d) => {
        api.setQuality(modes[(modes.indexOf(api.quality()) + d + modes.length) % modes.length])
        refresh()
      })
      cycle(row('Lighting'), 'lighting', api.night() ? 'Moonlight' : 'Dawn', api.changeLight)
      flag('Damage numbers', 'numbers')
      if (document.fullscreenEnabled) toggle('Fullscreen', !!document.fullscreenElement, fullscreen)
      reset = () => {
        api.setQuality(coarse() ? 1 : 1.23)
        if (!api.night()) api.changeLight()
        prefs.numbers = defaults.numbers
      }
    } else if (page === 'Audio') {
      toggle('Sound', audio.enabled, () => {
        audio.toggle()
        refresh()
      })
      slider('Master volume', 'master')
      slider('Music', 'music')
      slider('Sound effects', 'effects')
      reset = () => {
        if (!audio.enabled) audio.toggle()
        for (const k of ['master', 'music', 'effects']) prefs[k] = defaults[k]
      }
    } else {
      slider('Look sensitivity', 'speed')
      slider('Camera distance', 'distance')
      flag('Invert vertical look', 'invert')
      flag('Camera shake', 'shake')
      reset = () => {
        for (const k of ['speed', 'distance', 'invert', 'shake']) prefs[k] = defaults[k]
      }
    }
    note('Auto-save')
    foot.firstChild.insertAdjacentHTML('afterbegin', icon('tick'))
    button(foot, 'Reset ' + page.toLowerCase(), () => {
      reset()
      prefs.save()
      refresh()
    }).insertAdjacentHTML('afterbegin', icon('reset'))
  }
  function book(items) {
    const [title, desc] = items[index]
    const text = node(entries, 'div', '', 'passage')
    node(text, 'h3', title)
    node(text, 'p', desc)
    if (items.length > 1)
      cycle(foot, 'entry', index + 1 + ' / ' + items.length, (d) => {
        index = (index + d + items.length) % items.length
        refresh()
      })
  }
  function journey() {
    tabs(['Travel', 'Field guide'])
    if (page === 'Field guide') return book(guides)
    action('Map', api.openMap)
    action('Travel to Salt Strand', api.toStrand)
    action('Travel to moor', api.toMoor, api.atMoor())
    action('Return to flame', api.rekindle)
    note(api.objective())
  }
  function character() {
    const s = game.s
    tabs(['Status', 'Progress', 'Relics'])
    if (page === 'Status') {
      info('Vigor', s.vigor + '  ·  ' + game.p.max + ' HP')
      info('Might', s.might + '  ·  +' + s.might * 15 + '%')
      info('Ash held', s.ash)
      info('Cycle', s.cycle)
      note(
        s.notes.every(Boolean)
          ? 'Dusk Ward  ·  15% less damage taken'
          : 'Awaken all four shrines to earn Dusk Ward.',
      )
    } else if (page === 'Progress') {
      info('Interiors explored', Object.keys(s.explored).length + ' / ' + api.roomCount)
      info('Hidden passages', Object.keys(s.passages).length)
      info('Guardians defeated', Object.keys(s.vanquished).length + ' / ' + api.guardianCount)
      info('Outer shrines', s.notes.filter(Boolean).length + ' / 4')
      note(api.objective())
    } else {
      const items = api.relics.filter((_, i) => s.taken[i]).map((r) => [r.name, r.text])
      book(
        items.length
          ? items
          : [['No relics found', 'Seek the seven brass reliquaries throughout the valley.']],
      )
    }
  }
  function special() {
    const s = game.s
    if (section === 'Flame') {
      info('Ash held', s.ash)
      info('Maximum health', game.p.max + ' HP')
      for (const attr of ['Vigor', 'Might']) {
        const key = attr.toLowerCase()
        const cost = game.cost(key)
        action(
          attr + ' ' + s[key] + ' → ' + (s[key] + 1) + '  ·  ' + cost + ' ash',
          () => {
            if (game.upgrade(key)) audio.play('heal')
            refresh()
          },
          s.ash < cost,
        )
      }
      note('Vigor adds 20 HP. Might adds 15% damage.')
    } else {
      node(
        entries,
        'p',
        'The last bell is silent. Beyond the broken nave, the drowned city waits for dawn. The crown is yours.',
        'passage',
      )
      action('Begin cycle ' + (s.cycle + 1), api.cycle)
      note('Carry your ash, relics, Vigor and Might into the next cycle.')
    }
  }
  function refresh() {
    if (panel.hidden) return
    const area = document.activeElement?.closest('#entries, #pages, #foot')
    const focusIndex = area
      ? [...area.querySelectorAll('button,input')].indexOf(document.activeElement)
      : -1
    for (const el of [entries, pages, foot]) el.replaceChildren()
    for (const b of sections.children) b.setAttribute('aria-pressed', b.dataset.section === section)
    $('leafTitle').textContent =
      section === 'Flame' ? 'Rest at the flame' : section === 'Crown' ? 'The last vigil' : section
    if (section === 'Settings') settings()
    else if (section === 'Journey') journey()
    else if (section === 'Character') character()
    else if (section === 'Controls') {
      tabs(Object.keys(keys))
      for (const [label, keyboard, touch] of keys[page])
        info(coarse() && label === 'Objective · HUD' ? 'Objective' : label, coarse() ? touch : keyboard)
      note(
        {
          Movement: 'Strike while sprinting to lunge.',
          Combat: 'Strike after a parry to riposte.',
          Actions: coarse()
            ? 'Tap the compass to set a waypoint.'
            : 'Inspect · I     Photo · V     Tour · B     Light · L',
          Sailing: 'Drop anchor to explore the ship.',
        }[page],
      )
    } else if (section === 'Gallery') {
      action('Inspect knight', () => api.togglePhoto('knight'))
      action('Watch intro', api.replay)
      action('World tour', () => api.togglePhoto('tour'))
      if (!coarse()) action('Photo mode', () => api.togglePhoto('free'))
      note(coarse() ? 'Tap the scene to return from inspection or tour.' : 'Press Esc to return to play.')
    } else special()
    pages.hidden = !pages.childElementCount
    if (focusIndex >= 0) area.querySelectorAll('button,input')[focusIndex]?.focus({ preventScroll: true })
  }
  function select(name) {
    section = name
    page = { Settings: 'Display', Journey: 'Travel', Character: 'Status', Controls: 'Movement' }[name]
    index = 0
    refresh()
  }
  function open(which) {
    mode = which
    $('chapter').textContent = game.area
    sections.replaceChildren()
    const names =
      mode === 'menu'
        ? ['Settings', 'Journey', 'Character', 'Controls', 'Gallery']
        : [mode === 'rest' ? 'Flame' : 'Crown', 'Character', 'Controls']
    for (const name of names) {
      const b = button(sections, name, () => select(name))
      b.dataset.section = name
      b.insertAdjacentHTML('afterbegin', icon(name))
    }
    $('resume').innerHTML = icon('Resume') + (mode === 'end' ? 'Remain' : 'Resume')
    $('resume').onclick = () => {
      audio.start()
      api.resume()
    }
    select(names[0])
    panel.tabIndex = -1
    panel.focus({ preventScroll: true })
  }
  document.addEventListener('fullscreenchange', refresh)
  panel.onkeydown = (e) => {
    if (e.code !== 'Tab') return
    const items = panel.querySelectorAll('button:enabled,input')
    const first = items[0],
      last = items[items.length - 1]
    if (document.activeElement === panel || document.activeElement === (e.shiftKey ? first : last)) {
      e.preventDefault()
      ;(e.shiftKey ? last : first).focus({ preventScroll: true })
    }
  }
  return { open, refresh }
}
