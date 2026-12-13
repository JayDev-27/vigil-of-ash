import * as T from 'three'
import { V, canvas, rnd, pi, cos, sin, clamp, pick } from './mesh.js'
import { u } from './render.js'
import { seals, floor } from './world.js'
const noise = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float fbm(vec2 p){return .53*noise(p)+.264*noise(p*2.14)+.136*noise(p*4.62)+.07*noise(p*9.51);}
`
export const fire =
  `
varying vec2 v;
uniform float time,blue;
` +
  noise +
  `
void main(){
 vec2 p=v;p.x-=.5;
 float t=time*1.78;
 float n=fbm(vec2(8.*p.x,3.*p.y-t));
 float h=abs(p.x+(n-.5)*(.32+p.y*.4));
 float f=1.-smoothstep(.02,.76,1.53*h+abs(p.y-.23)*1.12);
 float a=f+.93*(fbm(vec2(p.x*17.+n*2.,p.y*5.-t*2.))-.5);
 a*=smoothstep(.014,.19,p.y);
 float alpha=smoothstep(.21,.42,a)*min(1.,f*2.);
 vec3 col=vec3(9.,.49,.022)*a+vec3(12.,7.5,.62)*pow(max(a,0.),3.)+vec3(6.)*smoothstep(.73,1.,a);
 gl_FragColor=vec4(mix(col,col.bgr*vec3(1.,2.5,1.),blue),alpha);
}`
function radial(hot = false) {
  return canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let [stop, v] of hot
      ? [
          [0, 1],
          [0.14, 0.52],
          [0.4, 0.15],
          [0.73, 0.043],
          [1, 0],
        ]
      : [
          [0, 0.86],
          [0.56, 0.4],
          [1, 0],
        ])
      g.addColorStop(stop, 'rgba(255,255,255,' + v + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export function effects(app, city) {
  const { scene, cam, U } = app,
    soft = radial(),
    halo = radial(true)
  function glow(x, y, z, col, w, h = w, intensity = 1) {
    let g = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: col,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    g.material.color.multiplyScalar(intensity)
    g.scale.set(w, h, 1)
    g.position.set(x, y, z)
    scene.add(g)
    return g
  }
  function blob() {
    let mesh = new T.Mesh(
      new T.PlaneGeometry(1.48, 1.08),
      new T.MeshBasicMaterial({
        map: soft,
        color: 0x03060b,
        depthWrite: false,
        transparent: true,
        opacity: 0.99,
      }),
    )
    mesh.rotation.x = -pi / 2
    scene.add(mesh)
    return mesh
  }
  const lightSources = [
    ...city.lights,
    ...seals.map(([x, z]) => [x, 1.57, z]),
    [0, 2.74, -66],
    ...city.torches,
  ]
  const flames = lightSources.map(([x, y, z], i) => {
    const blue = i >= 12 && i <= 14
    const f = new T.Mesh(
      new T.PlaneGeometry(1.3, 1.56),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time: u(0), blue: u(+blue) },
        blending: T.AdditiveBlending,
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: fire,
      }),
    )
    f.position.set(x, y + 0.49, z)
    scene.add(f)
    let g = glow(x, y + 0.19, z, blue ? 0x48acff : 0xff5b14, 4.1, 4.4, 1.93)
    // A soft corona in front of the bowl
    let rim = glow(x, y + 0.26, z, blue ? 0x66cfff : 0xff992a, 2.23, 1.84, 3)
    return { f, g, rim }
  })
  const dust = [],
    size = 2190,
    colors = new Float32Array(size * 3),
    coords = new Float32Array(size * 3),
    radii = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    let k = i < 1010 ? i % lightSources.length : -1
    if (i >= 1600) dust.push([-1, rnd(-27, 27), rnd(0.6, 9.2), rnd(16, 76), rnd(), rnd(0.43, 1.4)])
    else dust.push([k, rnd(-17, 17), rnd(0, 11), rnd(-68, 9), rnd(), rnd(0.5, 1.26)])
    radii[i] = k < 0 ? rnd(6, 27) : rnd(7, 21)
    const color = new T.Color(
      k >= 12 && k < 14 ? 0x63ceff : pick([0xff9f27, 0xf9cb72, 0xff6c18]),
    ).multiplyScalar(rnd(1.2, 4))
    color.toArray(colors, i * 3)
  }
  const geo = new T.BufferGeometry(),
    pos = new T.BufferAttribute(coords, 3)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  geo.setAttribute('radius', new T.BufferAttribute(radii, 1))
  const motes = new T.Points(
    geo,
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      vertexShader: `attribute float radius;varying vec3 v;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*2.2/-p.z,1.7,16.);v=color*smoothstep(0.,1.4,-p.z);}`,
      fragmentShader: `varying vec3 v;void main(){float k=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(v,k*k);}`,
    }),
  )
  motes.frustumCulled = false
  scene.add(motes)
  // World-space snowfall and slow drifting pollen, with stable positions when
  // the camera moves. Edge fades prevent popping at the border of each region.
  const drifts = new T.BufferGeometry()
  const seeds = new Float32Array(15200 * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()
  drifts.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const weather = new T.Points(
    drifts,
    new T.ShaderMaterial({
      uniforms: { time: U.time },
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `
    uniform float time;
    varying vec4 tint;
    void main(){
      bool ice=position.x<.91;
      vec3 loc;
      float speed=(.7+position.x*.56)*(ice?1.26:.52);
      float v=fract(position.y-time*speed/24.);
      if(ice)loc=vec3(position.x*220.-110.,v*24.,position.z*82.-167.);
      else loc=vec3((position.x-.955)*411.,v*24.+6.,position.z*28.+87.);
      loc.x+=sin(time*.69+loc.z)*.64+3.8*(1.-v);
      loc.z+=sin(time*.36+position.x*393.)*.87;
      float d=distance(loc,cameraPosition);
      vec4 view=modelViewMatrix*vec4(loc,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp((ice?25.:39.)/max(1.,-view.z),1.2,9.);
      float alpha=smoothstep(.5,2.8,d)*(1.-smoothstep(14.,38.,d))*sin(v*3.14159);
      tint=vec4(ice?vec3(.49,.64,.91):vec3(2.4,1.3,.19),alpha*(.55+.43*cos(position.x*2234.+time)));
    }`,
      fragmentShader: `varying vec4 tint;void main(){
      float a=length(gl_PointCoord-.5);
      gl_FragColor=vec4(tint.rgb,(1.-smoothstep(.02,.5,a))*tint.a);
    }`,
    }),
  )
  weather.frustumCulled = false
  scene.add(weather)
  // Thin bands of fog drifting across the lower arcades
  let vapour = []
  for (let i = 0; i < 146; i++) {
    let z = rnd(-30, -6),
      x = rnd(-18, 18)
    if (i >= 42) {
      x = rnd(-29, 29)
      z = i < 86 ? rnd(27, 48) : rnd(15, 69)
    }
    if (i >= 112) {
      x = i < 133 ? rnd(-67, -47) : rnd(-25, 25)
      z = i < 133 ? rnd(19, 43) : rnd(-115, -88)
    }
    let m = new T.Mesh(
      new T.PlaneGeometry(rnd(6, 16), rnd(0.81, 2.54)),
      new T.ShaderMaterial({
        depthWrite: false,
        transparent: true,
        uniforms: { time: U.time, seed: u(i * 7.04) },
        vertexShader:
          'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          noise +
          `
    uniform float time,seed;varying vec2 v;
    void main(){
      float a=fbm(vec2(v.x*6.+seed-time*.21,v.y*2.+time*.064));
      float k=max(0.,1.-length(v*2.-1.));
      gl_FragColor=vec4(.25,.369,.468,k*.295*max(.0,a-.18));
    }`,
      }),
    )
    m.position.set(x, rnd(0.18, 0.91) + Math.max(0.07, floor(z, x)), z)
    scene.add(m)
    vapour.push(m)
  }
  // A fixed-size pool avoids allocation during long runs in the snow. Match
  // the surface slope independently at each corner of the print.
  const sole = canvas(96, 160, (c) => {
    c.fillStyle = '#233248'
    c.beginPath()
    c.moveTo(25, 98)
    c.bezierCurveTo(5, 12, 28, 9, 48, 9)
    c.bezierCurveTo(79, 9, 88, 47, 68, 98)
    c.closePath()
    c.fill()
    c.fillRect(23, 106, 46, 42)
    c.lineWidth = 3.8
    c.strokeStyle = '#c1dbef'
    c.beginPath()
    c.moveTo(76, 48)
    c.lineTo(69, 97)
    c.lineTo(24, 97)
    c.stroke()
    c.fillStyle = '#3f5970'
    for (let i = 0; i < 6; i++) c.fillRect(24, 23 + i * 12, 44, 4)
    c.fillRect(25, 139, 44, 6)
  })
  let nextPrint = 0
  const imprints = Array.from({ length: 28 }, () => {
    const mark = new T.Mesh(
      new T.PlaneGeometry(0.247, 0.46, 2, 3),
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map: sole,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    )
    mark.visible = false
    scene.add(mark)
    return mark
  })
  function footprint(a) {
    if (a.act === 'roll' || a.y > floor(a.z, a.x) + 0.15) return
    const m = imprints[nextPrint++ % imprints.length]
    const s = sin(a.yaw),
      c = cos(a.yaw),
      k = a.kind === 5 ? 1.63 : 1
    a.footSide = -(a.footSide || 1)
    const x = a.x + a.footSide * 0.141 * c * k,
      z = a.z - a.footSide * 0.141 * s * k
    m.position.set(x, floor(z, x), z)
    const { position, uv } = m.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const dx = (uv.getX(i) - 0.5) * k * 0.247,
        dz = (0.5 - uv.getY(i)) * k * 0.46
      const u = dx * c + dz * s,
        v = dz * c - dx * s
      position.setXYZ(i, u, floor(z + v, x + u) - m.position.y + 0.029, v)
    }
    position.needsUpdate = true
    m.visible = true
    m.userData.life = 15
    m.material.opacity = 0.57
  }
  let sparks = [],
    rings = []
  function burst(x, y, z, color = 0xff8720, n = 17) {
    for (let i = 0; i < n; i++) {
      const g = glow(x, y, z, color, 0.25, 0.25, 4.5)
      sparks.push({ g, v: V(rnd(-3, 3), rnd(0.5, 4.5), rnd(-3, 3)), life: rnd(0.14, 0.66) })
    }
  }
  function ring(x, y, z, r, color, seconds) {
    const g = new T.Mesh(
      new T.RingGeometry(0.947, 1, 80),
      new T.MeshBasicMaterial({
        color,
        side: T.DoubleSide,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    g.rotation.x = -pi / 2
    g.position.set(x, y, z)
    scene.add(g)
    g.material.color.multiplyScalar(3.5)
    rings.push({ g, r, seconds, life: seconds })
  }
  function trail() {
    let g = new T.BufferGeometry(),
      p = new T.Float32BufferAttribute(new Float32Array(60), 3),
      idx = []
    for (let i = 0; i < 18; i += 2) idx.push(i, i + 1, i + 2, i + 1, i + 2, i + 3)
    g.setIndex(idx)
    g.setAttribute('position', p)
    let fade = []
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 2; j++) fade.push(1, 0.93, 0.89, Math.pow(1 - i / 9, 1.35) * (j ? 0.91 : 0.06))
    g.setAttribute('color', new T.Float32BufferAttribute(fade, 4))
    let m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        vertexColors: true,
        color: 0xffda92,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 0.57,
        depthWrite: false,
      }),
    )
    m.frustumCulled = false
    scene.add(m)
    let active = false
    return (knight, show) => {
      m.visible = show
      if (show) {
        let a = knight.blade.getWorldPosition(V()),
          b = knight.tip.getWorldPosition(V())
        a.lerp(b, 0.49)
        p.array.copyWithin(6, 0)
        for (let i = 0; i < (active ? 2 : 20); i += 2) {
          p.setXYZ(i, a.x, a.y, a.z)
          p.setXYZ(i + 1, b.x, b.y, b.z)
        }
        p.needsUpdate = true
      }
      active = show
    }
  }
  const brands = Array.from({ length: 6 }, () => {
    const mark = new T.Mesh(
      new T.PlaneGeometry(3.52, 3.52),
      new T.ShaderMaterial({
        uniforms: { life: u(1) },
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
        vertexShader:
          'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v; uniform float life;
    void main(){
     vec2 p=v-.5;float r=length(p)*2.,a=atan(p.y,p.x);
     float edge=step(.949,r)*step(r,.977);
     float f=step(abs(r-.78),.012)+step(abs(r-.72),.008);
     f+=step(abs(r-abs(cos(a*3.))),.022)*step(r,.76);
     float k=step(.71,r)*step(r,.974)*step(.44,sin(26.*a+life*2.));
     gl_FragColor=vec4(1.,.047,.009,(edge+f*.5+k*.42+.24*max(0.,1.-r))*(.27+1.8*max(0.,1.-life)));
    }`,
      }),
    )
    mark.rotation.x = -pi / 2
    scene.add(mark)
    return mark
  })
  function animate(t, dt, lit = [false, false], curses = []) {
    for (const mark of imprints) {
      if (!mark.visible) continue
      mark.userData.life -= dt
      mark.material.opacity = 0.57 * clamp(mark.userData.life * 0.17)
      mark.visible = mark.userData.life > 0
    }
    weather.visible = Math.abs(cam.position.z) > 48
    brands.forEach((mark, i) => {
      const c = curses[i]
      mark.visible = !!c
      if (c) {
        mark.position.set(c.x, c.y + 0.062, c.z)
        mark.material.uniforms.life.value = c.ttl
      }
    })
    flames.forEach(({ f, g, rim }, i) => {
      const [x, y, z] = lightSources[i]
      let show = i < 12 || i >= 14 || !lit[i - 12]
      f.visible = g.visible = rim.visible = show
      if (!show) return
      f.material.uniforms.time.value = t + 12.86 * i
      f.quaternion.copy(cam.quaternion)
      let k = 1 + 0.12 * cos(15 * t + i) + 0.08 * sin(9 * t - i)
      f.scale.y = k
      g.material.opacity = 0.82 * k
      const dir = cam.position.clone().sub(g.position).normalize()
      rim.position.copy(g.position).addScaledVector(dir, 0.32)
    })
    dust.forEach(([k, x, y, z, a, s], i) => {
      if (k < 0)
        pos.setXYZ(
          i,
          x + sin(t * s * 0.7 + z) * 1.2,
          y + sin(t * 0.42 + x) * 0.99,
          z + cos(t * 0.27 + x) * 1.39,
        )
      else {
        let [xx, yy, zz] = lightSources[k],
          v = (a + t * 0.52 * s) % 1
        pos.setXYZ(
          i,
          xx + 0.33 * sin(x + v * 3) + v * v * 0.58,
          flames[k].f.visible ? yy + v * 1.96 : -30,
          zz + 0.35 * cos(z - v * 3),
        )
      }
    })
    pos.needsUpdate = true
    for (let m of vapour) {
      m.quaternion.copy(cam.quaternion)
      m.visible = cam.position.distanceTo(m.position) > 2.5 && cam.position.distanceTo(m.position) < 69
    }
    const remove = (g) => {
      scene.remove(g)
      g.material.dispose()
      if (g.isMesh) g.geometry.dispose()
    }
    sparks = sparks.filter((s) => {
      s.life -= dt
      if (s.life < 0) {
        remove(s.g)
        return false
      }
      s.v.y -= 8.1 * dt
      s.g.position.addScaledVector(s.v, dt)
      s.g.material.opacity = clamp(s.life * 3)
      return true
    })
    rings = rings.filter((s) => {
      s.life -= dt
      if (s.life < 0) {
        remove(s.g)
        return false
      }
      s.g.scale.setScalar(s.r * (1 - s.life / s.seconds))
      s.g.material.opacity = s.life / s.seconds
      return true
    })
  }
  return { animate, burst, ring, blob, trail, glow, footprint }
}
