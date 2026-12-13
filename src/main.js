import { axes, coarse, fullscreen, touchPad } from './mobile.js'
import { seaChart, pickPort } from './seaChart.js'
import { ships, islands, islandHeight, harbors, courses, localPoint, pierAt } from './voyage.js'
import { fits } from './architecture.js'
import { interior } from './interior.js'
import { rooms, byId, BASE, WALK, crossing, heightAt, guardians } from './rooms.js'
import { group } from './mesh.js'
import { introduction } from './intro.js'
import { flames, bounds } from './paths.js'
import { chart, mapPoint, floorPlan } from './chart.js'
import { dolly } from './tour.js'
import { outside, blocked } from './land.js'
import { storage } from './storage.js'
import { treasures, relics, highAltar } from './relics.js'
import { renderKit } from './render.js'
import { world, obs, floor } from './world.js'
import { knight } from './knight.js'
import { effects } from './fx.js'
import { sound } from './sound.js'
import { V, clamp, mix, sin, cos, pi, max, min, rnd, abs } from './mesh.js'
import { Campaign, names, brandNew, distance, angle, delta, isAttack } from './combat.js'

const $ = (id) => document.getElementById(id)
const storeKey = 'vigil-progress-1'
const detailLevels = new Map([
  [0.76, 'Balanced'],
  [1, 'High'],
  [1.23, 'Ultra'],
  [2, 'Ultra · 2×'],
])
const savedDetail = Number(storage.getItem('vigil-detail'))
const audio = sound(),
  keyset = new Set(),
  touch = { x: 0, y: 0 },
  pads = {}
let paused = '',
  time = 0,
  yaw = 0,
  pitch = 0.104,
  zoom = 5.51,
  nextDoor = 0,
  kick = 0,
  wound = 0,
  camHeight = 2.27
let last = 0,
  drag = null,
  sideView = 0,
  screenMode = detailLevels.has(savedDetail)
    ? savedDetail
    : matchMedia('(pointer:coarse)').matches
      ? 1
      : 1.23,
  queueNotice = 0,
  goalUntil = 0,
  started = false,
  showHud = true
let photo = null,
  photoHint = 0,
  armFraction = 1
let game,
  player,
  actors,
  ghost,
  checkpoint,
  altar,
  dead = false
const intro = introduction($, () => {
  paused = ''
  last = performance.now()
})
await intro.stage(0.04, 'Preparing the sky')
const app = await renderKit($('game'), intro.progress).catch((error) => {
  intro.error()
  throw error
})
const { cam, scene, M } = app
app.resize(screenMode)
app.U.night.value = storage.getItem('vigil-light') === 'dawn' ? 0 : 1
function changeLight() {
  app.U.night.value = 1 - app.U.night.value
  storage.setItem('vigil-light', app.U.night.value ? 'moon' : 'dawn')
  if (paused && paused !== 'map') {
    app.draw(time)
    panel(paused)
  }
}
await intro.stage(0.57, 'Raising the keep')
const landscape = group(scene)
const city = world({ ...app, scene: landscape })
const drawRoom = interior(app)
await intro.stage(0.72, 'Casting shadows')
app.bake()
await intro.stage(0.81, 'Kindling the flames')
const fx = effects(app, city)
const loot = treasures(app, fx)

const compass = []
for (let i = 0; i < 72; i++) {
  const mark = document.createElement('span')
  if (i % 9 === 0) mark.textContent = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i / 9]
  if (i % 9 !== 0) mark.style.opacity = 0.67
  $('scale').append(mark)
  compass.push(mark)
}
for (let i = 0; i < 3; i++) $('scale').append(document.createElement('i'))
function progress() {
  try {
    const saved = JSON.parse(storage.getItem(storeKey))
    return Array.isArray(saved?.lit) && Array.isArray(saved?.won) ? saved : brandNew()
  } catch {
    return brandNew()
  }
}
function notice(title, subtitle = '', duration = 2.95, fallen = false) {
  const n = $('notice')
  n.classList.toggle('dead', fallen)
  n.firstElementChild.textContent = title
  n.lastElementChild.textContent = subtitle
  n.lastElementChild.hidden = !subtitle
  n.style.opacity = 1
  queueNotice = time + duration
}
function objective() {
  if (coarse() && !game.room && game.sea?.mode === 'helm')
    return 'Steer with the stick · Tap Course to auto-sail'
  return game.objective
}
function begin() {
  if (started) return
  started = true
  notice(
    game.area,
    matchMedia('(pointer:coarse)').matches
      ? 'Swipe to look · Tap the compass for the map'
      : 'The Hollow See   ·   N  World map',
  )
  goalUntil = time + 7.4
}
function onEvent(key, a, n) {
  if (key === 'reset') {
    nextDoor = 0
    yaw = a?.yaw || 0
    sideView = 0
    armFraction = 1
    pitch = 0.104
    camHeight = (a?.y || 0) + 2.46
    dead = false
    wound = 0
    return
  }
  if (key === 'threshold') {
    nextDoor = time + 0.48
    app.transition?.()
    started = true
    armFraction = 1
    yaw = a.yaw
    pitch = game.room
      ? 0.113
      : game.sea?.mode === 'island'
        ? a.z < islands[game.sea.port - 1].z - 32
          ? game.sea.port === 2
            ? 0.321
            : 0.247
          : -0.069
        : -0.18
    sideView = 0
    camHeight = a.y + 2.46
    audio.play(game.sea && !game.room ? 'moor' : 'rest')
    if (coarse() && game.sea && !game.room) {
      queueNotice = 0
      $('notice').style.opacity = 0
      goalUntil = 0
      return
    }
    notice(
      game.area,
      game.room || game.sea
        ? objective()
        : game.walking
          ? 'Tower doors line the parapet'
          : 'The Hollow See',
      1.95,
    )
    goalUntil = time + 6
    return
  }
  if (key === 'save') {
    storage.setItem(storeKey, JSON.stringify(game.s))
    return
  }
  audio.play(key, a && (a.y < 0.05 || (a.z > 27 && a.z < 48 && abs(a.x + 21) < 1.65)))
  const burst = (color, num = 20) => fx.burst(a.x, (a.y ?? floor(a.z, a.x)) + 1, a.z, color, num)
  switch (key) {
    case 'gate':
      audio.play('spawn')
      kick = 0.076
      notice('The gate rises', 'Enter the Court of the Veil', 1.9)
      break
    case 'discover':
    case 'travel':
      audio.play('rest')
      notice(a.name, key === 'discover' ? 'Flame discovered  ·  Travel unlocked' : objective(), 2.4)
      break
    case 'arrival':
      audio.play('rest')
      notice('Court of the Veil', 'Flame bound', 2.15)
      goalUntil = time + 6
      break
    case 'critical':
      burst(0xffcf7e, 51)
      audio.play('parry')
      break
    case 'hit':
      burst(0xff9229)
      kick = 0.095
      a.damage = n
      a.damageTime = time + 0.85
      break
    case 'ready':
      burst(0xfab44d, 13)
      break
    case 'wound':
      kick = 0.153
      wound = 1
      burst(0xde4133)
      break
    case 'parry':
    case 'guard':
      kick = 0.056
      burst(0xffdfa1, 34)
      break
    case 'heal':
    case 'grave':
      burst(0xffcb49, 38)
      break
    case 'wave':
      fx.ring(
        a.x,
        a.y + 0.139,
        a.z,
        n,
        guardians[a.kind - 6]?.sigil ?? (a.kind === 5 ? 0x68cdff : a.kind ? 0xff4217 : 0xffc752),
        0.44,
      )
      burst(guardians[a.kind - 6]?.sigil ?? (a.kind === 5 ? 0x98e6ff : a.kind ? 0xfa2710 : 0xffcb49), 39)
      kick = 0.15
      break
    case 'awaken':
      burst(guardians[a.kind - 6].sigil, 68)
      audio.play('spawn')
      break
    case 'secret':
      audio.play('gate')
      notice('Passage revealed', byId.get(game.room.link).name, 2.5)
      break
    case 'journal':
      audio.play('heal')
      burst(0x99dbdf, 37)
      notice('A keeper’s journal', game.room.mechanism + ' to reach ' + byId.get(game.room.link).name, 4.1)
      break
    case 'cache':
      audio.play('seal')
      burst(0xffce67, 43)
      notice('Coffer unsealed', n + ' ash  ·  Focus restored', 2.2)
      break
    case 'shrine':
      audio.play('seal')
      burst(0xffdb84, 76)
      if (game.s.notes.every(Boolean))
        notice('Dusk Ward', 'All four shrines awake  ·  15% less damage taken', 4)
      else
        notice(a.name + ' restored', '80 ash  ·  ' + game.s.notes.filter(Boolean).length + ' / 4 shrines')
      break
    case 'relic':
      audio.play('seal')
      burst(0xffd67a, 43)
      notice(a.name, a.text)
      break
    case 'seal':
      burst(0x71caff, 49)
      notice('Seal extinguished', objective(), 2)
      break
    case 'spawn':
      burst(0xffb351, 75)
      notice('The bells toll', names[3], 2.8)
      break
    case 'kill':
      burst(0xffb451, 26)
      break
    case 'victory':
      burst(0xffce57, 85)
      if (a.kind >= 6)
        notice('Guardian fallen', names[a.kind] + '  ·  ' + guardians[a.kind - 6].ash + ' ash', 3)
      else if (a.kind === 5) notice('Meridian restored', 'Soryn defeated  ·  300 ash', 4.1)
      else notice('Sovereign fallen', objective(), 4.1)
      break
    case 'rage':
      burst(guardians[a.kind - 6]?.sigil ?? (a.kind === 5 ? 0x68cdff : 0xf52610), 31)
      break
    case 'foot':
      if (game.room || game.walking) break
      if (a.z < -90) fx.footprint(a)
      if (
        (outside(a.x, a.z) && a.y < 0.05) ||
        (!outside(a.x, a.z) && a.z < -2.4 && a.z > -26 && abs(a.x) < 13.5) ||
        (a.z > 27 && a.z < 48 && abs(a.x + 21) < 1.65)
      )
        app.ripple(a.x, a.z)
      break
    case 'death':
      dead = true
      notice('FALLEN', 'Return to the flame', 3.65, true)
      break
    case 'rest':
      panel('rest')
      break
    case 'end':
      panel('end')
      break
  }
}
await intro.stage(0.88, 'Arming the watch')
game = new Campaign(progress(), onEvent)
function view(kind, reuse) {
  const model = knight(scene, M, kind),
    shadow = reuse?.shadow ?? fx.blob(),
    trail = reuse?.trail ?? fx.trail(),
    aura = reuse?.aura ?? fx.glow(0, 0, 0, 0xff5520, 1.65, 1.9, 1.34)
  let scale =
    [1, 0.997, 1.15, 1.67, 1.88, 1.62, 1.62, 1.51, 1.93, 1.67, 1.65][kind] ?? guardians[kind - 6].scale
  if (kind === 0) model.root.scale.set(0.975, 1.155, 0.994)
  else model.root.scale.setScalar(scale)
  model.root.traverse((o) => {
    if (o.isMesh) o.layers.enable(2)
  })
  shadow.scale.setScalar(scale)
  let label = reuse?.label ?? document.createElement('div')
  label.innerHTML = '<i></i><span></span>'
  $('labels').append(label)
  return { model, shadow, trail, aura, label, scale }
}
player = view(0)
actors = game.enemies.map((e) => view(e.kind))
const guardianViews = new Map()
function poseEnemies(dt) {
  const foe = game.room ? game.enemies[0] : null
  if (foe && !guardianViews.has(foe.kind)) {
    // Reuse one set of effects, labels and shadow for the summoned wardens.
    if (guardianViews.size >= 3) {
      const [kind, old] = guardianViews.entries().next().value
      old.model.root.removeFromParent()
      old.model.root.traverse((o) => o.geometry?.dispose())
      guardianViews.delete(kind)
      old.trail(old.model, false)
      guardianViews.set(foe.kind, view(foe.kind, old))
    } else guardianViews.set(foe.kind, view(foe.kind))
  }
  for (const [kind, model] of guardianViews) pose(kind === foe?.kind ? foe : { hidden: true }, model, dt)
  game.roster.forEach((a, i) =>
    pose(game.room || game.walking || game.sea ? { hidden: true } : a, actors[i], dt),
  )
}
function environment(t, dt, tour = false) {
  const inside = game.room && !tour
  landscape.visible = !inside
  if (inside) drawRoom(t, dt, game)
  else {
    if (!tour) drawRoom(t, dt, game)
    city.update(t, dt, game)
  }
}
ghost = fx.glow(0, 0, 0, 0xffc257, 0.81, 2, 4.1)
checkpoint = fx.glow(0, 3, -37.6, 0xfbc565, 1.24, 2.1, 3.4)
altar = highAltar(app, fx)
const beam = fx.glow(0, 0, 0, 0xffc45a, 1.8, 26, 3)
const beacon = fx.glow(0, 0, 0, 0xffedab, 2.6, 2.6, 4)
const screen = V()
function project(node, x, y, z) {
  screen.set(x, y, z).project(cam)
  const show = screen.z < 1 && screen.z > 0 && abs(screen.x) < 1.12 && abs(screen.y) < 1.1
  node.hidden = !show
  if (show) {
    node.style.left = (screen.x + 1) * 50 + '%'
    node.style.top = (1 - screen.y) * 50 + '%'
  }
}
function pose(actor, render, dt) {
  const { model, shadow, trail, aura, label, scale } = render,
    root = model.root
  let visible = !actor.hidden && (distance(actor, cam.position) < 60 || distance(actor, game.p) < 45)
  root.visible = shadow.visible = visible
  label.hidden = true
  aura.visible = false
  const attack = isAttack(actor.act)
  if (!visible) {
    trail(model, false)
    return
  }
  root.position.set(actor.x, actor.y, actor.z)
  root.rotation.y = actor.yaw
  model.pose(time, dt, actor)
  shadow.position.set(actor.x, heightAt(game, actor) + 0.064, actor.z)
  let fast = ['cut', 'slash'].includes(actor.act)
  if ((actor.kind || actor.charged) && attack && !actor.hit) {
    aura.visible = true
    model.tip.getWorldPosition(aura.position)
    aura.material.opacity = clamp(actor.phase * 2.6)
    aura.material.color
      .set(
        guardians[actor.kind - 6]?.sigil ??
          (actor.kind === 5 ? 0x65ddff : actor.act === 'nova' ? 0xf52647 : 0xff691a),
      )
      .multiplyScalar(3)
  }
  trail(model, attack && actor.phase > (fast ? 0.29 : 0.5) && actor.phase < (fast ? 0.57 : 0.756))
  if (
    actor.kind &&
    actor.kind < 3 &&
    actor.health > 0 &&
    (game.lock === actor || actor.health < actor.max || actor.aggro)
  ) {
    project(label, actor.x, actor.y + 2.25 * scale, actor.z)
    label.firstElementChild.style.width = (100 * actor.health) / actor.max + '%'
    label.lastElementChild.textContent = actor.damageTime > time ? actor.damage : ''
  }
}
const nearCamera = []
function setCamera(dt) {
  const { p, lock } = game
  const sea = !game.room && game.sea
  if (sea?.mode === 'helm') {
    const b = game.vessels[sea.ship]
    yaw = b.yaw - pi / 2
    const fx = cos(b.yaw),
      fz = -sin(b.yaw)
    const offset = 37 + Math.abs(b.v) * 0.26
    cam.position.set(b.x - fx * offset - fz * 18, 18.4 + Math.abs(b.v) * 0.24, b.z - fz * offset + fx * 18)
    cam.lookAt(b.x + fx * 11, 12.6, b.z + fz * 11)
    app.U.sight.value.w = 0
    cam.updateMatrixWorld()
    return
  }
  app.U.sight.value.set(p.x, p.y + 1.21, p.z, 1)
  if (!lock && sideView > 0.03 && pitch < 0) pitch = mix(pitch, -0.024, 1 - Math.exp(-dt * 3.8))
  if (lock) {
    let k = 1 - Math.exp(-dt * 9)
    yaw += delta(yaw, angle(p, lock)) * k
    pitch = mix(pitch, lock.kind > 2 ? -0.15 : -0.265, k)
  }
  const targetOffset = lock ? clamp(1.04 - distance(p, lock) * 0.143, 0.035, 0.84) : 0
  sideView = mix(sideView, targetOffset, 1 - Math.exp(-dt * 5))
  const orbit = yaw + sideView
  const h = heightAt(game, p) + (p.crouch ? 2.1 : 2.46)
  camHeight = mix(camHeight, h, 1 - Math.exp(-dt * 11))
  const focus = V(p.x, camHeight + 0.06 * (p.y - heightAt(game, p)), p.z)
  const shoulder = lock ? 0.72 : 0.55
  focus.x += cos(orbit) * shoulder
  focus.z -= sin(orbit) * shoulder
  let dir = V(sin(orbit) * cos(pitch), -sin(pitch), cos(orbit) * cos(pitch))
  const dist = sea?.mode === 'deck' ? 3.26 : game.room ? min(zoom, lock ? 4.78 : 4.26) : lock ? 5.15 : zoom
  // Orbit on a sphere around the shoulders, shortened at walls and columns.
  // Begin the sweep at the knight, letting the over-shoulder offset grow
  // with the available space so it cannot push the lens through a side wall.
  const pivot = V(p.x, camHeight - 0.75, p.z)
  let desired = focus.addScaledVector(dir, dist)
  desired.y += 0.38 - zoom * 0.069 + 0.75 * max(0, -pitch)
  // A ridge can sit above the line between the two ends of the camera boom.
  // Sample that line at waist level so both the body and the target stay visible.
  if (game.room || game.walking) {
    const r = game.room
    if (r) {
      const y = heightAt(game, p)
      const open = game.s.passages[r.id]
      // Trace the spring arm against the same door clearances as the controller.
      let end = 1
      for (let j = 1; j <= 28; j++) {
        const f = j / 28
        if (!fits(r, mix(p.x, desired.x, f), mix(p.z, desired.z, f), open, 0.11)) {
          end = (j - 1) / 28
          break
        }
      }
      desired.x = mix(p.x, desired.x, end)
      desired.z = mix(p.z, desired.z, end)
      const low = heightAt(game, desired)
      const ceiling = r.at(desired.x, desired.z)?.hidden ? 4.06 : r.ceiling
      desired.y = clamp(desired.y, low + 0.52, low + ceiling - 0.61)
      if (p.level === 1 || p.level === 3)
        desired.y = clamp(desired.y + 0.53, low + 1.4, low + ceiling - 0.56)
      if (end < 0.63) desired.y = min(desired.y, y + 1.93 + end * 1.2)
    } else {
      desired.y = max(WALK + 1.68, desired.y)
      if (p.z > -76 && abs(desired.x) < 27.5) desired.x = Math.sign(p.x) * 27.5
      if (p.z <= -76 && abs(desired.x) < 27.4) desired.z = min(desired.z, -76.63)
    }
    const dx = desired.x - p.x,
      dz = desired.z - p.z
    const flat = Math.max(0.1, dx * sin(orbit) + dz * cos(orbit))
    const off = clamp(flat / dist, 0, 1)
    const space = Math.min(1, flat / 1.73)
    cam.position.set(mix(p.x, desired.x, space), desired.y, mix(p.z, desired.z, space))
    const targetY = camHeight - (lock?.kind > 2 ? 0.61 : 0.83)
    const wanted = Math.atan2(targetY - cam.position.y, flat)
    const stair = game.room && (p.level === 1 || p.level === 3)
    cam.rotation.set(mix(wanted, pitch, clamp((off - 0.35) * 1.51) * (stair ? 0.37 : 1)), orbit, 0, 'YXZ')
    cam.updateMatrixWorld()
    return
  }
  if (sea) {
    app.U.sight.value.w = 2
    if (sea.mode === 'deck') {
      const b = game.vessels[sea.ship]
      const pos = localPoint(b, desired)
      if (pos.u < -6.1 && p.y < b.k * 5.26) desired.y = Math.max(desired.y, 6.81 * b.k)
    } else {
      const a = islands[sea.port - 1]
      for (let n = 1; n <= 30; n++) {
        const pt = pivot.clone().lerp(desired, n / 30),
          u = pt.x - a.x,
          v = pt.z - a.z
        if (
          (abs(u) < 14.89 && v > -4.21 && v < 16.9) ||
          (abs(u - 22 * a.side) < 4.6 && v > 7.1 && v < 17.7)
        ) {
          desired.lerpVectors(pivot, desired, (n - 1) / 30)
          break
        }
      }
    }
    cam.position.copy(desired)
    const lift = sea.mode === 'deck' ? 0.87 : 0.2
    const flat = Math.hypot(p.x - desired.x, p.z - desired.z)
    cam.rotation.set(Math.atan2(camHeight - lift - desired.y, Math.max(0.35, flat)), orbit, 0, 'YXZ')
    cam.updateMatrixWorld()
    return
  }
  const intendedY = desired.y
  const waist = floor(p.z, p.x) + 0.64
  if (game.outdoors) {
    for (let i = 2; i <= 18; i++) {
      const f = i / 18
      const sampleZ = mix(p.z, desired.z, f),
        sampleX = mix(p.x, desired.x, f)
      const surface = floor(sampleZ, sampleX)
      desired.y = max(desired.y, waist + (surface + 0.26 - waist) / f)
    }
  }
  desired.y = max(desired.y, floor(desired.z, desired.x) + 0.36)
  const lift = desired.y - intendedY
  let target = desired.clone().sub(pivot)
  nearCamera.length = 0
  for (const obstacle of obs) {
    const [x, z, r] = obstacle
    if ((z > -35 || outside(x, z)) && (x - p.x) ** 2 + (z - p.z) ** 2 < (dist + r + 1) ** 2)
      nearCamera.push(obstacle)
  }
  let m = 1
  for (let j = 1; j <= 36; j++) {
    let k = j / 36,
      x = pivot.x + target.x * k,
      z = pivot.z + target.z * k
    if (
      x < bounds.west - 1.73 ||
      x > bounds.east + 1.73 ||
      z < bounds.north - 1.73 ||
      z > bounds.south + 1.73 ||
      (blocked(x, z, game.gateLift > 0.39) && !(z > 26 && z < 49)) ||
      (!outside(x, z) &&
        (abs(x) > (z < -35.9 ? 11.94 : 16.97) ||
          z < -69 ||
          (z < -31.4 && z > -36.1 && abs(x) > 2.42) ||
          (z < -30 && z > -34 && abs(x) > 5.26))) ||
      (floor(z, x) > pivot.y + target.y * k - 0.11 && k > 0.64) ||
      nearCamera.some(([ox, oz, r]) => (ox - x) ** 2 + (oz - z) ** 2 < (r + 0.175) ** 2)
    ) {
      m = max(0.21, k - 0.047)
      break
    }
  }
  // Ease back out after a wall collision. Hide individual columns behind the
  // camera subject so strafing by a pillar does not swing the camera upward.
  armFraction = min(m, mix(armFraction, m, 1 - Math.exp(-dt * 7)))
  m = armFraction
  cam.position.copy(pivot).addScaledVector(target, m)
  for (let { mesh, x, z } of city.pillars) {
    const dx = cam.position.x - p.x,
      dz = cam.position.z - p.z
    const k = clamp(((x - p.x) * dx + (z - p.z) * dz) / max(0.01, dx * dx + dz * dz))
    mesh.visible = k < 0.06 || Math.hypot(p.x + k * dx - x, p.z + k * dz - z) > 1.51
  }
  cam.rotation.order = 'YXZ'
  cam.rotation.set(
    Math.atan2(dist * sin(pitch) - lift, dist * cos(pitch)) + kick * rnd(-0.14, 0.14),
    orbit + kick * rnd(-0.085, 0.085),
    0,
  )
  if (lift > 0.25) {
    const flat = Math.hypot(cam.position.x - p.x, cam.position.z - p.z)
    const angle = Math.atan2(camHeight - 0.79 - cam.position.y, flat)
    cam.rotation.x = mix(cam.rotation.x, angle, clamp((lift - 0.25) * 0.68))
  }
  if (m < 0.85) {
    let amount = (0.85 - m) / 0.65
    cam.position.y += amount * 1.14
    const flatDist = Math.hypot(cam.position.x - p.x, cam.position.z - p.z)
    const anchorY = camHeight - (lock ? 0.52 : 0.94)
    const closeAngle = Math.atan2(anchorY - cam.position.y, flatDist)
    cam.rotation.x = mix(cam.rotation.x, closeAngle, clamp(amount * 1.4))
    cam.rotation.x = max(-1.29, cam.rotation.x)
  }
  cam.updateMatrixWorld()
}
const helm = document.createElement('div')
helm.id = 'voyage'
helm.hidden = true
$('hud').append(helm)
function marineHud() {
  const sea = game.sea,
    b = game.vessels[sea?.ship]
  helm.hidden = !!game.room || !sea
  if (helm.hidden) return
  const ship = ships[b.i].name
  const touch = matchMedia('(pointer:coarse)').matches
  let title = ship,
    text = ''
  if (sea.mode === 'helm') {
    const target = harbors(b.i)[sea.auto ?? courses(game)[0]]
    const bearing = Math.round(((Math.atan2(target.x - b.x, b.z - target.z) * 180) / pi + 360) % 360)
    title = (sea.auto == null ? 'Bearing' : 'Sailing to') + ' · ' + target.name
    text =
      Math.round(distance(b, target)) +
      ' m   ·   ' +
      bearing +
      '°   ·   ' +
      Math.round(Math.abs(b.v) * 1.944) +
      ' kn'
    text += touch
      ? sea.auto == null
        ? ' · Course to sail'
        : ' · Steer to take over'
      : ' · Q course · N chart'
  } else if (sea.mode === 'deck') {
    const { u, v } = localPoint(b, game.p)
    text =
      u > 4
        ? game.s.passages[ships[b.i].cabin]
          ? 'Bow hatch · Sealed hold'
          : 'Find the cabin journal to open the hold'
        : u < -4.65 && v < 0.7
          ? 'Read the journal to find the hidden hold'
          : 'Walk aft to the wheel · Cabin behind it'
  } else {
    title = islands[sea.port - 1].name
    text = 'Castle · ' + (sea.port === 1 ? 'West' : 'East') + ' dungeon · North pier'
  }
  const content = '<strong>' + title + '</strong><br>' + text
  if (helm.innerHTML !== content) helm.innerHTML = content
}
function bars() {
  marineHud()
  const { p, boss, s, lock } = game
  const bar = (id, value) => ($(id).style.width = (clamp(value) * 100).toFixed(2) + '%')
  bar('hp', p.health / p.max)
  bar('sp', p.stamina / 110)
  bar('fp', p.focus / 80)
  if ($('ash').textContent !== s.ash.toLocaleString()) $('ash').textContent = s.ash.toLocaleString()
  if ($('flasks').textContent !== String(p.flasks)) $('flasks').textContent = p.flasks
  $('flask').style.opacity = p.flasks ? 1 : 0.47
  $('boss').hidden = !boss || !boss.health || dead
  if (boss) {
    if ($('bossName').textContent !== names[boss.kind]) $('bossName').textContent = names[boss.kind]
    bar('bhp', boss.health / boss.max)
  }
  if (lock && lock.health > 0) project($('reticle'), lock.x, lock.y + (lock.kind > 2 ? 2.14 : 1.32), lock.z)
  else $('reticle').hidden = true
  for (let [i, m] of compass.entries()) {
    const k = delta(yaw, (-i * pi) / 36)
    m.hidden = abs(k) > 1.03
    if (!m.hidden) m.style.left = 50 - k * 50 + '%'
  }
  const goals = game.targets
  goals[2] = game.room || game.walking || game.sea ? null : s.pin
  $('bearing').hidden = !goals[2]
  if (goals[2]) $('bearing').textContent = Math.ceil(distance(p, s.pin)) + ' m'
  document.querySelectorAll('#scale i').forEach((node, i) => {
    let a = goals[i]
    node.hidden = !a
    if (a) {
      let k = delta(yaw, angle(p, a))
      node.style.left = 50 - clamp(k, -0.8, 0.8) * 50 + '%'
    }
  })
  const prompt = game.prompt
  if (coarse()) padControls.sync(prompt)
  $('prompt').hidden = !prompt
  if (prompt) {
    const key = prompt[1] === 'critical' ? 'J' : 'E'
    const label = coarse() ? 'Tap' : key
    const html = (prompt[1] === 'wait' ? '' : '<kbd>' + label + '</kbd> ') + prompt[0]
    if ($('prompt').innerHTML !== html) $('prompt').innerHTML = html
  }
  if ($('crouch').getAttribute('aria-pressed') !== String(p.crouch))
    $('crouch').setAttribute('aria-pressed', String(p.crouch))
  const task = objective()
  if ($('objective').textContent !== task) $('objective').textContent = task
  $('objective').style.opacity = goalUntil > time && !prompt && !boss && time > queueNotice + 0.44 ? 1 : 0
  if (time > queueNotice) $('notice').style.opacity = 0
}
function clearKeys() {
  keyset.clear()
  drag = null
  padControls.reset()
}
const controlMap = {
  Space: 'roll',
  KeyC: 'crouch',
  KeyQ: 'lock',
  KeyR: 'heal',
  KeyE: 'use',
  KeyJ: 'attack',
  KeyK: 'heavy',
  KeyF: 'jump',
  KeyX: 'art',
  Tab: 'cycle',
}
const freeHint = $('photo').textContent
function togglePhoto(mode = 'free') {
  clearKeys()
  if (photo) {
    yaw = photo.yaw
    pitch = photo.pitch
    photo = null
    app.U.focus.value = 0
    $('photo').hidden = true
    $('hud').hidden = !showHud
    app.resize(screenMode)
  } else {
    panel('')
    for (let { mesh } of city.pillars) mesh.visible = true
    photo = { yaw, pitch, mode, elapsed: 0, radius: 0.923 }
    yaw = cam.rotation.y
    pitch = cam.rotation.x
    $('hud').hidden = true
    if (mode === 'knight') {
      yaw = game.p.yaw + pi - 0.221
      pitch = -0.118
    }
    if (mode === 'tour') {
      audio.start()
      for (const actor of actors) actor.label.hidden = true
    }
    $('photo').textContent =
      mode === 'tour'
        ? 'World tour　·　Tap or Esc to return'
        : mode === 'knight'
          ? 'Drag to orbit　·　Tap or I to return'
          : freeHint
    $('photo').hidden = false
    photoHint = performance.now() + 4900
  }
}
function fly(dt, now) {
  app.U.sight.value.w = 0
  const axis = (a, b) => Number(keyset.has(a)) - Number(keyset.has(b))
  look(axis('ArrowRight', 'ArrowLeft') * dt * 1.41, axis('ArrowDown', 'ArrowUp') * dt * 1.11)
  if (photo.mode === 'tour') {
    photo.elapsed += dt
    const fade = dolly(cam, photo.elapsed)
    if (fade < 0) {
      togglePhoto()
      return
    }
    $('photo').hidden = photo.elapsed > 3.5
    cam.updateMatrixWorld()
    const clock = time + photo.elapsed
    environment(clock, dt, true)
    fx.animate(clock, dt, game.s.lit, game.curses)
    app.draw(clock, 0, fade)
    return
  }
  if (photo.mode === 'knight') {
    const p = game.p,
      r = photo.radius
    const anchor = player.model.head.getWorldPosition(V())
    pitch = clamp(pitch, -0.94, 0.73)
    anchor.y -= 0.137 * r
    cam.position.set(
      anchor.x + sin(yaw) * r * cos(pitch),
      anchor.y - sin(pitch) * r,
      anchor.z + cos(yaw) * r * cos(pitch),
    )
    cam.lookAt(anchor)
    $('photo').hidden = now > photoHint
  } else {
    const speed = (keyset.has('ShiftLeft') ? 14 : keyset.has('AltLeft') ? 1.2 : 5.12) * dt
    cam.rotation.set(pitch, yaw, 0, 'YXZ')
    cam.translateX(axis('KeyD', 'KeyA') * speed)
    cam.translateZ(axis('KeyS', 'KeyW') * speed)
    cam.position.y += axis('KeyE', 'KeyQ') * speed
    cam.position.x = clamp(cam.position.x, -187, 187)
    cam.position.z = clamp(cam.position.z, bounds.north - 8, 473)
    if (game.room) {
      const r = game.room
      cam.position.y = clamp(
        cam.position.y,
        BASE + 0.19,
        BASE + 2 * r.lift + (r.group === 'village' ? 2.75 : 4.94),
      )
      cam.position.x = clamp(cam.position.x, -r.w + 0.24, r.w - 0.24)
      cam.position.z = clamp(cam.position.z, -r.d + 0.22, r.d - 0.22)
    } else {
      let ground = floor(cam.position.z, cam.position.x)
      for (const a of islands)
        if (distance(a, cam.position) < 42)
          ground = islandHeight(cam.position.x - a.x, cam.position.z - a.z)
      cam.position.y = clamp(cam.position.y, max(0.18, ground + 0.16), 77)
    }
    $('photo').hidden = now > photoHint
  }
  environment(time, 0)
  const close = photo.mode === 'knight'
  if (close) {
    photo.elapsed += dt
    app.U.focus.value = photo.radius
    const anchor = player.model.head.getWorldPosition(V())
    app.U.lamps.value[11].copy(anchor).add(V(sin(yaw + 0.95), 0.69, cos(yaw + 0.95)))
    app.U.tints.value[11].set(1.93, 1.16, 0.627)
    app.U.lamps.value[10].copy(anchor).add(V(sin(yaw - 1.81), 0.42, cos(yaw - 1.81)))
    app.U.tints.value[10].set(0.48, 0.99, 2.07)
  }
  const clock = time + (close ? photo.elapsed : 0)
  fx.animate(clock, 0, game.s.lit, game.curses)
  app.draw(clock)
}
function press(action) {
  if (!action || paused || dead || photo) return
  begin()
  if (action === 'lock' && !game.lock && !game.nearest(yaw)) yaw = game.p.yaw
  game.input(action, yaw)
}
let localMap = false
function openMap() {
  if (dead || photo) return
  if (coarse()) $('leaveMap').textContent = 'Return'
  if (paused === 'map') {
    panel('')
    return
  }
  panel('')
  paused = 'map'
  localMap = !!game.room
  if (document.pointerLockElement) document.exitPointerLock()
  refreshMap()
  $('map').hidden = false
}
function refreshMap() {
  if (localMap) floorPlan($('chart'), game)
  else if (game.sea) seaChart($('chart'), game)
  else chart($('chart'), game)
  $('switchMap').hidden = !game.room
  $('switchMap').textContent = localMap ? (game.sea ? 'Sea chart' : 'World map') : 'Floor plan'
  const select = $('travel')
  select.replaceChildren(new Option('Travel to a flame…', ''))
  for (const [i, f] of flames.entries()) if (game.s.visited[i]) select.add(new Option(f.name, String(i)))
  for (let j = 1; j <= 2; j++)
    if (game.s.ports[j]) select.add(new Option(islands[j - 1].name + ' · Pier', 'pier' + j))
  $('clearPin').hidden = !!game.sea || localMap || !game.s.pin
  $('mapHint').textContent = localMap
    ? objective()
    : game.sea
      ? game.sea.mode === 'helm'
        ? 'Select a harbor to sail there · Steer to take over'
        : 'Return to the helm to set a course'
      : game.s.pin?.door
        ? byId.get(game.s.pin.door)?.name
        : game.s.pin
          ? 'Waypoint  ·  ' + Math.ceil(distance(game.room || game.p, game.s.pin)) + ' m'
          : 'Select a gold flame to travel or mark a waypoint'
}
function travel(index) {
  if (!game.travel(index)) return
  started = true
  panel('')
}
$('travel').onchange = () => {
  if ($('travel').value.startsWith('pier')) {
    if (game.travelPort(Number($('travel').value.slice(4)))) panel('')
  } else if ($('travel').value !== '') travel(Number($('travel').value))
}
function mark(point) {
  game.s.pin = point
  onEvent('save')
  refreshMap()
}
$('switchMap').onclick = () => {
  localMap = !localMap
  refreshMap()
}
$('clearPin').onclick = () => mark(null)
$('chart').onclick = (e) => {
  if (localMap) return
  if (game.sea) {
    if (game.sea.mode === 'helm' && !game.room) {
      const i = pickPort($('chart'), e, game)
      if (i >= 0 && game.vessels[game.sea.ship].port !== i) {
        game.sea.auto = i
        panel('')
      }
    }
    return
  }
  const point = mapPoint($('chart'), e)
  if (!point) return
  const i = flames.findIndex((f) => distance(point, f) < 5)
  if (i >= 0 && game.s.visited[i]) return travel(i)
  if (game.s.pin && distance(point, game.s.pin) < 5) return mark(null)
  const door = rooms
    .filter((r) => distance(point, r) < 3.35)
    .sort((a, b) => distance(point, a) - distance(point, b))[0]
  if (door) return mark({ x: door.x, z: door.z, door: door.id })
  // Move the waypoint to the nearest clear ground, even if a tree or wall was tapped.
  const clear = ({ x, z }) =>
    x >= bounds.west &&
    x <= bounds.east &&
    z >= bounds.north &&
    z <= bounds.south &&
    !blocked(x, z, true) &&
    (outside(x, z) || z >= -26 || Math.abs(x) < (z < -36 ? 11.7 : z < -31.5 ? 2.48 : 6.26)) &&
    !obs.some(([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < (r + 0.4) ** 2)
  if (clear(point)) return mark(point)
  for (let radius = 0.5; radius < 12; radius += 0.5)
    for (let j = 0; j < 24; j++) {
      const candidate = {
        x: point.x + radius * sin((j * pi) / 12),
        z: point.z + radius * cos((j * pi) / 12),
      }
      if (clear(candidate)) return mark(candidate)
    }
}
$('leaveMap').onclick = openMap
$('compass').onclick = openMap
$('compass').onkeydown = (e) => {
  if (e.code === 'Enter') openMap()
}
function panel(mode) {
  $('map').hidden = true

  paused = mode
  clearKeys()
  $('panel').hidden = !mode
  if (mode && coarse()) document.querySelector('.scroll').scrollTop = 0
  if (!mode) {
    last = performance.now()
    return
  }
  if (document.pointerLockElement) document.exitPointerLock()
  const s = game.s
  $('chapter').textContent =
    mode === 'rest' ? 'Rest at the flame' : mode === 'end' ? 'The last vigil' : game.area
  const collected = relics.filter((r, i) => s.taken[i])
  const stats =
    '<dl><dt>Interiors explored</dt><dd>' +
    Object.keys(s.explored).length +
    ' / ' +
    byId.size +
    '</dd><dt>Hidden passages</dt><dd>' +
    Object.keys(s.passages).length +
    '</dd><dt>Guardians defeated</dt><dd>' +
    Object.keys(s.vanquished).length +
    ' / ' +
    guardians.length +
    '</dd><dt>Outer shrines</dt><dd>' +
    s.notes.filter(Boolean).length +
    ' / 4' +
    (s.notes.every(Boolean) ? ' · Dusk Ward' : '') +
    '</dd><dt>Ash held</dt><dd>' +
    s.ash +
    '</dd><dt>Vigor</dt><dd>' +
    s.vigor +
    ' · ' +
    game.p.max +
    ' HP</dd><dt>Might</dt><dd>' +
    s.might +
    ' · +' +
    s.might * 15 +
    '%</dd><dt>Cycle</dt><dd>' +
    s.cycle +
    '</dd><dt>Relics</dt><dd>' +
    collected.length +
    ' / ' +
    relics.length +
    '</dd></dl>' +
    collected.map((r) => '<small>' + r.name + ' · ' + r.text + '</small><br>').join('')
  const controls = coarse()
    ? [
        ['Move · sprint', 'Drag left stick · push past rim'],
        ['Look around', 'Swipe the scene'],
        ['Target · release', 'Tap Lock'],
        ['Strike · charge', 'Tap Strike · hold Heavy'],
        ['Guard · parry', 'Hold Guard · time the press'],
        ['Jump attack', 'Jump then Strike'],
        ['Dodge · backstep', 'Roll moving · still'],
        ['Sunburst · crouch', 'Art · Sneak'],
        ['Interact', 'Tap the prompt or Use'],
        ['Heal · map', 'Flask · compass'],
        ['Steer · speed', 'Stick sideways · forward'],
        ['Auto-sail', 'Course or tap chart'],
      ]
    : [
        ['Move · sprint · walk', 'WASD · Shift · Alt'],
        ['Look', 'Drag · arrows'],
        ['Lock on · switch', 'Q · Tab'],
        ['Attack · hold heavy', 'LMB / J · RMB / K'],
        ['Guard · timed parry', 'Ctrl / G'],
        ['Dodge · backstep', 'Space'],
        ['Jump · plunge', 'F · then J'],
        ['Sunburst', 'X'],
        ['Use flask', 'R'],
        ['Interact · rest', 'E'],
        ['Map · objective · HUD', 'N · T · H'],
        ['Free mouse look', 'M'],
        ['Crouch · critical', 'C · J'],
        ['Inspect · photo · tour', 'I · V · B'],
        ['Change light', 'L'],
        ['Menu', 'Esc'],
      ]
  $('content').innerHTML =
    mode === 'end'
      ? '<section><h2>The new sovereign</h2><p>The last bell is silent. Beyond the broken nave, the drowned city waits for dawn.</p><p class="em">The crown is yours.</p></section><section><h2>Legacy</h2>' +
        stats +
        '</section>'
      : mode === 'rest'
        ? '<section><h2>Kindle your strength</h2><p>Your health, focus and flasks are restored. Fallen soldiers rise again.</p><p class="em">Vigor grants 20 health. Might increases damage by 15%.</p></section><section><h2>Character</h2>' +
          stats +
          '</section>'
        : '<section><h2>The two seals</h2><p class="em">' +
          objective() +
          (coarse()
            ? '</p><p>Drag on the left to move. Push beyond the rim to sprint. Swipe the scene to look around. Tap the compass for a map.</p><p>Take the lantern bridge or the ford to the west. Break both seals and face the Warden. Check journals for secret doors.</p><p>At Salt Strand, tap Board on either pier. Walk to the wheel. Use the stick to steer or select a harbor on the chart. Tap Anchor to explore the deck.</p>'
            : '</p><p>Take the south piers to sea. At the wheel use W and S for speed, A and D to steer, Q to set a course and E to anchor or dock. Search the captain’s cabin for a journal and a hidden hold.</p><p>Walk straight through a gold diamond door or press E. Climb both flights for a coffer, or use the journal to find the hidden door. Challenge a guardian at the glowing floor seal. Cross the bridge to the great gate, or follow the shallows west. Press E at the gate. Inside, follow the compass diamonds. Defeat the Keepers by the blue flames and break both seals to summon the Warden.</p><p>Rest at a starting flame or inside the gate to spend ash. Reclaim lost ash where you fell. Seven brass reliquaries hold permanent upgrades. Awaken the four outer shrines for a protective blessing. Discover flames across the valley and select them on the map to travel.</p><p>Crouch behind a patrol to backstab. Strike during a sprint to lunge. Time a guard to parry, then strike to riposte.</p>') +
          stats +
          '</section><section><h2>Controls</h2><dl>' +
          controls.map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('') +
          '</dl></section>'
  $('choices').replaceChildren()
  function choice(label, fn, disabled = false) {
    const btn = document.createElement('button')
    btn.textContent = label
    btn.onclick = () => {
      audio.start()
      fn()
    }
    btn.disabled = disabled
    $('choices').append(btn)
  }
  choice(mode === 'end' ? 'Remain in the nave' : 'Resume', () => panel(''))
  if (mode === 'rest') {
    for (let [attr, name] of [
      ['vigor', 'Vigor'],
      ['might', 'Might'],
    ])
      choice(
        name + '  ·  ' + game.cost(attr) + ' ash',
        () => {
          if (game.upgrade(attr)) audio.play('heal')
          panel(mode)
        },
        s.ash < game.cost(attr),
      )
  } else if (mode === 'end') {
    choice('Begin cycle ' + (s.cycle + 1), () => {
      game.s = {
        ...brandNew(),
        cycle: s.cycle + 1,
        might: s.might,
        vigor: s.vigor,
        ash: s.ash,
        taken: s.taken,
      }
      game.reset()
      onEvent('save')
      panel('')
      started = false
    })
  } else {
    choice('Map', openMap)
    choice('Sound  ·  ' + (audio.enabled ? 'On' : 'Off'), () => {
      audio.toggle()
      panel(mode)
    })
    choice('Detail  ·  ' + detailLevels.get(screenMode), () => {
      const modes = [...detailLevels.keys()]
      screenMode = modes[(modes.indexOf(screenMode) + 1) % modes.length]
      app.resize(screenMode)
      storage.setItem('vigil-detail', String(screenMode))
      panel(mode)
    })
    choice('Inspect knight', () => togglePhoto('knight'))
    choice('Watch intro', () => {
      panel('')
      paused = 'intro'
      intro.replay()
    })
    choice('Travel to Salt Strand', () => {
      game.s.visited[9] = true
      travel(9)
      yaw = game.p.yaw = angle(game.p, { x: -29, z: 148 })
      pitch = 0.055
      notice('The Salt Strand', 'Board Sunward at the west pier or Pale Meridian to the east', 3.8)
    })
    choice('World tour', () => togglePhoto('tour'))
    choice(app.U.night.value ? 'Light  ·  Moon' : 'Light  ·  Dawn', changeLight)
    if (!matchMedia('(pointer:coarse)').matches) choice('Photo mode', togglePhoto)
    if (s.checkpoint !== 2 || game.area !== flames[2].name)
      choice('Travel to moor', () => {
        travel(2)
      })
    if (document.fullscreenEnabled)
      choice(document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen', async () => {
        await fullscreen()
        panel('')
      })
    choice('Return to flame', () => {
      game.reset()
      panel('')
      notice('Rekindled')
    })
  }
}
$('menu').onclick = () => {
  audio.start()
  panel('menu')
}
$('flask').onclick = () => {
  audio.start()
  press('heal')
}
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.code === 'F5') return
  if (!e.repeat && e.code === 'KeyN' && !photo) {
    openMap()
    return
  }
  if (!e.repeat && !dead && e.code === 'KeyL') {
    changeLight()
    return
  }
  if (!e.repeat && !dead && (['KeyI', 'KeyB', 'KeyV'].includes(e.code) || (photo && e.code === 'Escape'))) {
    togglePhoto(e.code === 'KeyI' ? 'knight' : e.code === 'KeyB' ? 'tour' : 'free')
    return
  }
  if (photo) {
    keyset.add(e.code)
    return
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!e.repeat && !dead) panel(paused ? '' : 'menu')
    return
  }
  if (paused) return
  if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  keyset.add(e.code)
  audio.start()
  if (e.code === 'KeyH') {
    $('hud').hidden = showHud
    showHud = !showHud
  }
  if (e.code === 'KeyT') {
    goalUntil = time + 5
    queueNotice = 0
  }
  if (e.code === 'KeyM') {
    if (document.pointerLockElement) document.exitPointerLock()
    else
      $('game')
        .requestPointerLock()
        ?.catch(() => {})
  }
  if (['KeyW', 'KeyS', 'KeyD', 'KeyA'].includes(e.code)) begin()
  press(controlMap[e.code])
})
document.addEventListener('keyup', (e) => keyset.delete(e.code))
window.addEventListener('blur', clearKeys)
document.addEventListener('visibilitychange', () => {
  clearKeys()
  if (document.hidden && started && !dead && !paused && !photo) panel('menu')
})
const canvas = $('game')
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onpointerdown = (e) => {
  audio.start()
  if (e.button === 2 && !photo) {
    keyset.add('Mouse2')
    press('heavy')
    return
  }
  if (document.pointerLockElement) {
    if (photo && photo.mode !== 'free') togglePhoto()
    else press(['attack', 'lock'][e.button])
    return
  }
  if (drag && drag.id !== e.pointerId) return
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    d: 0,
    btn: e.button,
    touch: e.pointerType === 'touch',
  }
  canvas.setPointerCapture(e.pointerId)
}
function look(dx, dy) {
  if (photo || !game.lock) {
    yaw -= dx
    pitch = clamp(pitch - dy, photo ? -1.55 : -0.948, photo ? 1.55 : 0.642)
  }
}
document.addEventListener('pointermove', (e) => {
  if (paused) return
  if (document.pointerLockElement) {
    look(e.movementX * 0.0026, e.movementY * 0.0026)
    return
  }
  if (!drag || e.pointerId !== drag.id) return
  let x = e.clientX - drag.x,
    y = e.clientY - drag.y
  drag.d += abs(x) + abs(y)
  drag.x = e.clientX
  drag.y = e.clientY
  if (drag.d > 4) {
    const [dx, dy] = axes(x, y)
    const rate = drag.touch ? clamp(5.5 / $('playfield').clientWidth, 0.005, 0.009) : 0.005
    look(dx * rate, dy * rate * (drag.touch ? 0.75 : 1))
  }
})
document.addEventListener('pointerup', (e) => {
  if (e.button === 2) keyset.delete('Mouse2')
})
canvas.onpointerup = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  if (drag.d < 6 && photo && photo.mode !== 'free') togglePhoto()
  else if (drag.d < 6 && !drag.touch) press(['attack', 'lock', 'heavy'][drag.btn])
  drag = null
}
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (drag?.id === e.pointerId) drag = null
}
canvas.onwheel = (e) => {
  if (photo?.mode === 'knight') photo.radius = clamp(photo.radius + 0.0025 * e.deltaY, 0.54, 4.21)
  else if (photo) cam.translateZ(e.deltaY * 0.005)
  else zoom = clamp(zoom + e.deltaY * 0.005, 3.25, 7.8)
}
const padControls = touchPad(
  $,
  touch,
  press,
  () => {
    audio.start()
    begin()
  },
  game,
  () => !paused && !photo && !dead,
)
$('prompt').onclick = () => {
  if (coarse() && game.prompt && game.prompt[1] !== 'wait') {
    audio.start()
    press(game.prompt[1] === 'critical' ? 'attack' : 'use')
  }
}
window.addEventListener('resize', () => {
  if (coarse()) clearKeys()
})
function inputs(dt) {
  const key = (c) => +keyset.has(c)
  let charging = padControls.held('heavy') || key('KeyK') || key('Mouse2')
  let x = key('KeyD') - key('KeyA') + touch.x,
    y = key('KeyW') - key('KeyS') + touch.y,
    guard = padControls.held('guard') || key('KeyG') || key('ControlLeft') || key('ControlRight'),
    sprint = touch.sprint || key('ShiftLeft') || key('ShiftRight')
  look((key('ArrowRight') - key('ArrowLeft')) * dt * 2.22, (key('ArrowDown') - key('ArrowUp')) * dt * 1.42)
  const pad = navigator.getGamepads?.()[0]
  if (pad) {
    const axis = (i) => (abs(pad.axes[i]) > 0.16 ? pad.axes[i] : 0),
      down = (i) => pad.buttons[i]?.pressed
    x += axis(0)
    y -= axis(1)
    look(axis(2) * dt * 2.54, axis(3) * dt * 1.78)
    charging ||= down(7)
    guard ||= down(4)
    sprint ||= down(10)
    for (let [i, k] of Object.entries({
      0: 'jump',
      1: 'roll',
      2: 'heal',
      3: 'use',
      5: 'attack',
      6: 'art',
      7: 'heavy',
      11: 'lock',
      13: 'crouch',
    })) {
      if (down(i) && !pads[i]) press(k)
      pads[i] = down(i)
    }
    if (x || y) begin()
  }
  return { x, y, yaw, guard, sprint, charging, walk: key('AltLeft') }
}
function frame(now) {
  let dt = clamp((now - last) * 0.001, 0, 0.06)
  last = now
  requestAnimationFrame(frame)
  audio.surf(
    game.room ? (game.room.ship != null ? 0.28 : 0) : game.sea ? 1 : clamp((game.p.z - 123) / 24),
    game.sea && !game.room ? game.vessels[game.sea.ship].v : 0,
  )
  audio.music(!!game.boss, paused || (photo && photo.mode !== 'tour'))
  if (photo) {
    fly(dt, now)
    return
  }
  if (paused) return
  time += dt
  game.oceanTime = time - dt
  let input = inputs(dt)
  if (time > nextDoor && crossing(game, input)) {
    game.interact()
    input.yaw = yaw
  }
  for (let n = Math.ceil(dt / 0.0167), i = 0; i < n; i++) game.update(dt / n, input)
  const { p, enemies, s } = game
  if (dead && p.t > 3.79) {
    game.reset()
    notice('Rekindled', 'Recover the ash where you fell', 2.4)
    goalUntil = time + 6
  }
  kick = max(0, kick - dt * 0.54)
  wound = max(0, wound - dt * 1.9)
  setCamera(dt)
  environment(time, dt)
  loot(time, dt, s.taken)
  city.port.position.y = mix(city.port.position.y, s.won[0] ? 7.57 : 2.4, 1 - Math.exp(-dt * 1.3))
  if (game.graveHere) ghost.position.set(s.grave.x, heightAt(game, s.grave) + 0.65, s.grave.z)
  ghost.visible = !!game.graveHere
  beam.visible = beacon.visible = !!s.pin && !game.room && !game.walking && !game.sea
  if (s.pin) {
    const { x, z } = s.pin,
      y = floor(z, x)
    beam.position.set(x, y + 6.4, z)
    beacon.position.set(x, y + 1.91 + 0.23 * sin(time * 2), z)
    beam.material.opacity = clamp((distance(p, s.pin) - 2) / 14, 0.24, 0.84)
  }
  checkpoint.visible = s.won[0]
  altar(time, s.won[1] && !game.room && !game.walking)
  pose(game.p, player, dt)
  poseEnemies(dt)
  fx.animate(time, dt, s.lit, game.curses)
  bars()
  const fade = dead ? clamp((3.75 - p.t) * 1.31) : 1
  app.draw(time, wound, fade)
  if (!window.ready) {
    paused = 'intro'
    intro.finish()
  }
}
if (import.meta.env.DEV)
  Object.assign(window, {
    app,
    rooms,
    game,
    city,
    player,
    actors,
    obs,
    aim: (y, x) => {
      yaw = y
      pitch = x
      sideView = 0
      armFraction = 1
    },
  })
await intro.stage(0.95, 'Lighting the moor')
frame(performance.now())
