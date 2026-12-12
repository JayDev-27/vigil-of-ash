import * as T from 'three'
export const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, sqrt, abs, pow, max, min } = Math
export const V = (...a) => new T.Vector3(...a),
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  mix = (a, b, t) => a + (b - a) * t
let seed = 789
export function rnd(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return mix(a, b, seed / 4294967296)
}
export const pick = (a) => a[Math.floor(rnd(0, a.length))]
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
const cache = new Map(),
  reusable = (id, fn) => {
    if (!cache.has(id)) cache.set(id, fn())
    return cache.get(id)
  }
const boxGeo = new T.BoxGeometry(),
  up = V(0, 1, 0),
  mat = new T.Matrix4(),
  rot = new T.Quaternion(),
  nor = new T.Matrix3(),
  temp = V(),
  tempN = V(),
  col = new T.Color()
function buffers() {
  return { p: [], n: [], uv: [], c: [], i: [] }
}
function geom({ p, n, uv, c, i }) {
  const g = new T.BufferGeometry()
  for (const [a, v, k] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['color', c, 3],
    ['uv', uv, 2],
  ])
    if (v?.length) g.setAttribute(a, new T.Float32BufferAttribute(v, k))
  g.setIndex(i)
  if (!n?.length) g.computeVertexNormals()
  return g
}
export function grid(w, h, fn, reverse = false) {
  let b = buffers()
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      b.p.push(...fn(i / w, j / h, i, j))
      b.uv.push(i / w, j / h)
      let a = j * (w + 1) + i,
        c = a + w + 1
      if (i < w && j < h)
        reverse ? b.i.push(a, c, a + 1, c, c + 1, a + 1) : b.i.push(a, a + 1, c, c, a + 1, c + 1)
    }
  return geom(b)
}
// A profile line revolved around Y. Additional channels control depth and off-axis centres.
export function lathe(profile, n = 18, warp) {
  return grid(n, profile.length - 1, (u, v, i, j) => {
    const [y, r, d = r, x = 0, z = 0] = profile[j],
      a = u * tau
    const pt = [x + sin(a) * r, y, z + cos(a) * d]
    return warp ? warp(pt, a, v, j) : pt
  })
}
export class Batch {
  constructor() {
    this.parts = new Map()
    this.base = new T.Matrix4()
  }
  at(x = 0, y = 0, z = 0, yaw = 0, k = 1) {
    this.base
      .makeRotationY(yaw)
      .scale(V(k, k, k))
      .setPosition(x, y, z)
    return this
  }
  data(m) {
    if (!this.parts.has(m)) this.parts.set(m, buffers())
    return this.parts.get(m)
  }
  add(m, c, g, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, r = null) {
    const b = this.data(m),
      start = b.p.length / 3
    if (!r) rot.identity()
    else if (Array.isArray(r)) rot.setFromEuler(new T.Euler(...r))
    else rot.copy(r)
    mat.compose(temp.set(x, y, z), rot, tempN.set(w, h, d)).premultiply(this.base)
    nor.getNormalMatrix(mat)
    const { position: p, normal: nn, uv } = g.attributes,
      idx = g.index?.array
    col.set(c)
    const tile = m.tile
    for (let i = 0; i < p.count; i++) {
      temp.fromBufferAttribute(p, i).applyMatrix4(mat)
      tempN.fromBufferAttribute(nn, i).applyNormalMatrix(nor)
      b.p.push(temp.x, temp.y, temp.z)
      b.n.push(tempN.x, tempN.y, tempN.z)
      b.c.push(col.r, col.g, col.b)
      if (tile) {
        const ax = abs(tempN.x),
          ay = abs(tempN.y),
          az = abs(tempN.z)
        if (ay > max(ax, az)) b.uv.push(temp.x / tile, -temp.z / tile)
        else b.uv.push((ax > az ? temp.z : temp.x) / tile, temp.y / tile)
      } else b.uv.push(uv?.getX(i) || 0, uv?.getY(i) || 0)
    }
    if (idx) for (let i = 0; i < idx.length; i++) b.i.push(idx[i] + start)
    else for (let i = 0; i < p.count; i++) b.i.push(i + start)
  }
  box(m, c, x, y, z, w, h, d, r) {
    this.add(m, c, boxGeo, x, y, z, w, h, d, r)
  }
  ball(m, c, x, y, z, w, h = w, d = w, r, n = 10) {
    this.add(
      m,
      c,
      reusable('s' + n, () => new T.SphereGeometry(1, n, Math.max(4, n >> 1))),
      x,
      y,
      z,
      w,
      h,
      d,
      r,
    )
  }
  cyl(m, c, x, y, z, a, b, h, n = 10, r) {
    const k = Math.max(a, b)
    if (!k) return
    const ratio = Math.round((100 * a) / k) + ',' + Math.round((100 * b) / k)
    this.add(
      m,
      c,
      reusable('c' + n + '-' + ratio, () => new T.CylinderGeometry(a / k, b / k, 1, n)),
      x,
      y,
      z,
      k,
      h,
      k,
      r,
    )
  }
  line(m, c, a, b, w, v = w, n = 6) {
    const dir = V(...b).sub(V(...a)),
      l = dir.length()
    if (l < 0.00001) return
    this.cyl(
      m,
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      v,
      w,
      l,
      n,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    )
  }
  tube(m, c, points, r = 0.04, n = 16, sides = 6, closed = false) {
    this.add(
      m,
      c,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          points.map((p) => V(...p)),
          closed,
        ),
        n,
        r,
        sides,
        closed,
      ),
    )
  }
  ring(m, c, x, y, z, r, t, turn, n = 32, h = 1) {
    this.add(
      m,
      c,
      reusable('t' + n + ',' + (t / r).toFixed(3), () => new T.TorusGeometry(1, t / r, 6, n)),
      x,
      y,
      z,
      r,
      r * h,
      r,
      turn,
    )
  }
  finish(parent, shadow = true, cell = 0) {
    for (const [m, data] of this.parts) {
      const draw = (geometry) => {
        const mesh = new T.Mesh(geometry, m)
        mesh.castShadow = shadow && !m.unlit
        mesh.receiveShadow = true
        parent.add(mesh)
      }
      if (!cell || data.i.length < 15000) {
        draw(geom(data))
        continue
      }
      // Share the vertex buffers across spatial cells. Each cell keeps a
      // tightly bounded index buffer and Three can cull it independently.
      const { p, i } = data
      const cells = new Map()
      for (let j = 0; j < i.length; j += 3) {
        const t = i[j] * 3
        const key = Math.floor(p[t] / cell) * 512 + Math.floor(p[t + 2] / cell)
        let part = cells.get(key)
        if (!part) {
          part = []
          cells.set(key, part)
        }
        part.push(i[j], i[j + 1], i[j + 2])
      }
      const attributes = geom({ ...data, i: [] }).attributes
      for (const indices of cells.values()) {
        const g = new T.BufferGeometry()
        for (const name in attributes) g.setAttribute(name, attributes[name])
        g.setIndex(indices)
        const bounds = new T.Box3()
        for (let j of indices) bounds.expandByPoint(temp.fromArray(p, j * 3))
        g.boundingBox = bounds.expandByScalar(0.17)
        g.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
        g.userData.cell = true
        draw(g)
      }
    }
    this.parts.clear()
  }
}
export function canvas(w, h, fn) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const ctx = el.getContext('2d')
  fn(ctx, w, h)
  const t = new T.CanvasTexture(el)
  t.anisotropy = 4
  t.colorSpace = T.SRGBColorSpace
  return t
}
