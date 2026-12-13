import { Vector3, Matrix4, DynamicDrawUsage } from 'three'

const { sin, cos, abs, min, max, exp } = Math
const cols = 10,
  rows = 9,
  count = cols * rows
const vectors = () => Array.from({ length: count }, () => new Vector3())

// A coarse cloth lattice carries the mass. The embroidered mesh samples the
// lattice at four times the resolution, with the small pleats added afterwards.
export function mantle(root, hips, body, joints, geometry, fringe) {
  const p = vectors(),
    prev = vectors(),
    rest = vectors()
  const torso = new Matrix4(),
    leg = new Matrix4()
  const pos = geometry.attributes.position.setUsage(DynamicDrawUsage)
  const legs = joints.map(() => [new Vector3(), new Vector3(), new Vector3()])
  const links = []
  function link(i, j, stiffness) {
    links.push({ i, j, length: rest[i].distanceTo(rest[j]), stiffness })
  }
  for (let i = 0; i < count; i++) {
    const u = (i % cols) / (cols - 1) - 0.5,
      v = Math.floor(i / cols) / (rows - 1)
    rest[i].set(
      u * (0.49 + 0.57 * v),
      0.59 - v * (1.35 - 0.2 * abs(u) * v),
      0.218 + 0.14 * v - 0.065 * u * u,
    )
    if (i % cols) link(i, i - 1, 0.84)
    if (i >= cols) {
      link(i, i - cols, 1)
      if (i % cols) link(i, i - cols - 1, 0.33)
      if (i % cols < cols - 1) link(i, i - cols + 1, 0.33)
    }
    if (i >= 2 * cols) link(i, i - 2 * cols, 0.38)
    if (i % cols >= 2) link(i, i - 2, 0.23)
  }
  const diff = new Vector3(),
    anchor = new Vector3(),
    last = new Vector3(),
    delta = new Vector3()
  let lastYaw = 0,
    lastStep = 0
  function skeleton() {
    hips.updateMatrix()
    body.updateMatrix()
    torso.multiplyMatrices(hips.matrix, body.matrix)
    for (let n = 0; n < joints.length; n++) {
      const { thigh, shin, foot } = joints[n]
      thigh.updateMatrix()
      shin.updateMatrix()
      foot.updateMatrix()
      leg.multiplyMatrices(hips.matrix, thigh.matrix)
      legs[n][0].setFromMatrixPosition(leg)
      legs[n][1].setFromMatrixPosition(leg.multiply(shin.matrix))
      legs[n][2].setFromMatrixPosition(leg.multiply(foot.matrix))
    }
  }
  function collide(q) {
    // Project onto the rear surface of each moving thigh and calf.
    for (const joint of legs) {
      for (let n = 0; n < 2; n++) {
        const a = joint[n],
          b = joint[n + 1]
        const f = max(0, min(1, (q.y - a.y) / (b.y - a.y || 0.001)))
        const dx = q.x - (a.x + (b.x - a.x) * f),
          dy = q.y - (a.y + (b.y - a.y) * f)
        const d = (n ? 0.032 : 0.046) - dx * dx - dy * dy
        if (d > 0) q.z = max(q.z, a.z + (b.z - a.z) * f + Math.sqrt(d))
      }
    }
  }
  function solve(t, dt, speed, tuck) {
    const steps = Math.max(1, Math.ceil(dt * 90)),
      h = dt / steps
    const yaw = root.rotation.y,
      turn = lastYaw - yaw
    const angle = Math.atan2(sin(turn), cos(turn)) / steps
    const c = cos(angle),
      s = sin(angle)
    delta.subVectors(root.position, last).multiplyScalar(1 / steps)
    const reset = !lastStep || dt <= 0 || dt > 0.12 || last.distanceToSquared(root.position) > 2.25
    const vx = delta.x * cos(yaw) - delta.z * sin(yaw),
      vz = delta.x * sin(yaw) + delta.z * cos(yaw)
    const draft = min(1, speed / 7.2)
    for (let k = 0; k < steps; k++) {
      const damp = exp(-h * (4.6 + draft * 1.6))
      for (let i = 0; i < count; i++) {
        const v = Math.floor(i / cols) / (rows - 1),
          u = (i % cols) / (cols - 1)
        const q = p[i],
          old = prev[i],
          r = rest[i]
        anchor.copy(r).applyMatrix4(torso)
        if (i < cols || reset) {
          q.copy(anchor)
          old.copy(q)
          continue
        }
        // Inertia in the knight's rotating frame. Limit sudden lock-on snaps
        // and discard discontinuities when travelling through a doorway.
        const inertia = 0.39 * v
        const dx = (q.x - q.x * c - q.z * s + vx) * inertia
        const dz = (q.z - q.z * c + q.x * s + vz) * inertia
        diff
          .subVectors(q, old)
          .multiplyScalar((damp * h) / lastStep)
          .clampLength(0, 10 * h)
        old.copy(q)
        old.x -= dx
        old.z -= dz
        old.y -= delta.y * inertia * 1.35
        q.copy(old).add(diff)
        const wave = sin(3.4 * t - 4.1 * v + u * 2) + 0.54 * sin(6 * t + u * 6 - v * 6)
        const air = draft * draft
        const bend = 11 + 17 * (1 - v)
        q.x += h * h * ((anchor.x - q.x) * bend + v * (-1.24 + 2.2 * wave))
        q.y += h * h * (-11 + air * (1.4 + wave * 2.8) * v)
        q.z += h * h * ((anchor.z - q.z) * bend + v * (2.25 + air * 10 + wave * (1 + draft * 2.5)))
      }
      lastStep = h
      for (let iter = 0; iter < 5; iter++) {
        for (const { i, j, length, stiffness } of links) {
          const a = p[i],
            b = p[j]
          diff.subVectors(a, b)
          const pull = stiffness * (1 - length / max(0.00001, diff.length()))
          a.addScaledVector(diff, j < cols ? -pull : -pull * 0.5)
          if (j >= cols) b.addScaledVector(diff, pull * 0.5)
        }
        for (let i = cols; i < count; i++) {
          const q = p[i],
            v = Math.floor(i / cols) / (rows - 1)
          anchor.copy(rest[i]).applyMatrix4(torso)
          if (tuck > 0) {
            // Gather the lower cloth against the back for a somersault.
            anchor.copy(rest[i])
            anchor.y += max(0, v - 0.43) * 1.8
            anchor.z += v * 0.16
            anchor.x *= 1 - 0.35 * v
            anchor.applyMatrix4(torso)
            q.lerp(anchor, 0.84 * tuck)
          }
          if (tuck < 0.45) {
            q.z = max(q.z, anchor.z - 0.04 - 0.25 * v * v, 0.19 + 0.05 * v)
            if (iter === 4) collide(q)
          }
          q.y = max(0.085, q.y)
        }
      }
    }
    last.copy(root.position)
    lastYaw = yaw
  }
  const a = new Vector3(),
    b = new Vector3()
  return function animate(t, dt, state, tuck) {
    skeleton()
    solve(t, dt, state.speed || 0, tuck)
    for (let j = 0; j <= 32; j++) {
      const v = j / 32,
        row = min(rows - 2, j >> 2)
      for (let i = 0; i <= 36; i++) {
        const u = i / 36,
          col = min(cols - 2, i >> 2),
          n = row * cols + col
        a.lerpVectors(p[n], p[n + 1], i / 4 - col)
        b.lerpVectors(p[n + cols], p[n + cols + 1], i / 4 - col)
        a.lerp(b, j / 4 - row)
        const ripple = sin(2.4 * t - v * 5 + u * 4) * v
        const fold =
          (0.041 * sin(u * 28 + 1.7 * v + 0.6 * ripple) + 0.016 * sin(u * 52 + v * 2)) * (0.45 + 0.6 * v)
        const trim = fringe[i] * v ** 5
        pos.setXYZ((32 - j) * 37 + i, a.x + fold * v * 0.4, max(0.042, a.y - trim), a.z + fold)
      }
    }
    pos.needsUpdate = true
    geometry.computeVertexNormals()
  }
}
