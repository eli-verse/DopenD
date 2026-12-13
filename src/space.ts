import { Camera, line, noise, tau, limit, type Pen } from './projection'
export type Segment = { top: number; height: number; color: string; name: string }
type Vertex = [number, number, number]
type Mesh = Vertex[][]
function box(x: number, y: number, z: number, w: number, h: number, d: number): Mesh {
  const row = (v: number): Vertex[] => [
    [x, y, v],
    [x + w, y, v],
    [x + w, y + h, v],
    [x, y + h, v],
    [x, y, v],
  ]
  const a = row(z),
    b = row(z + d)
  return [a, b, ...a.slice(0, -1).map((p, i) => [p, b[i]])]
}
function parametric(u: number, v: number, xyz: (a: number, b: number) => Vertex) {
  const paths: Mesh = []
  for (let i = 0; i < u; i++)
    paths.push(Array.from({ length: v + 1 }, (_, j) => xyz((i * tau) / u, (j * tau) / v)))
  for (let j = 0; j < v; j++)
    paths.push(Array.from({ length: u + 1 }, (_, i) => xyz((i * tau) / u, (j * tau) / v)))
  return paths
}
const meshes: Mesh[] = [
  box(-0.58, -0.58, -0.58, 1.16, 1.16, 1.16),
  parametric(22, 12, (a, b) => [
    Math.cos(a) * (0.78 + 0.29 * Math.cos(b)),
    Math.sin(a) * (0.78 + 0.29 * Math.cos(b)),
    0.29 * Math.sin(b),
  ]),
  parametric(24, 10, (a, b) => [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)]),
  parametric(28, 7, (a, b) => [
    Math.cos(a) * (0.7 + 0.3 * Math.cos(b)),
    Math.sin(a) * (0.7 + 0.3 * Math.cos(b)),
    Math.sin(a * 3) * 0.46 + 0.2 * Math.sin(b),
  ]),
  box(-0.6, -0.6, -0.6, 1.2, 1.2, 1.2).concat(box(-0.32, -0.32, -0.32, 0.64, 0.64, 0.64)),
]
const rack: Mesh = [
  ...box(-1, -0.32, 0, 2, 0.64, 0.14),
  ...box(-0.95, 0, 0.14, 0.06, 0.06, 1.7),
  ...box(0.9, 0, 0.14, 0.06, 0.06, 1.7),
  ...box(-0.95, 0, 1.8, 1.91, 0.06, 0.08),
]
for (let i = 0; i < 6; i++) {
  const a = -0.75 + i * 0.3
  rack.push(...box(a, -0.32, 0.56, 0.022, 0.64, 0.94), ...box(a, -0.16, 1.5, 0.022, 0.32, 0.15), [
    [a, 0, 1.65],
    [a, 0, 1.83],
  ])
}
const display: Mesh = [...box(-0.78, -0.31, 0, 1.56, 0.62, 2.05), ...box(-0.65, -0.33, 0.55, 1.3, 0.04, 1.31)]
for (let i = 0; i < 3; i++)
  for (let j = 0; j < 4; j++)
    display.push(...box(-0.54 + i * 0.375, -0.38, 0.64 + 0.29 * j, 0.29, 0.06, 0.21))
const chair: Mesh = [...box(-0.6, -0.55, 0.9, 1.2, 1.1, 0.1), ...box(-0.6, -0.55, 1, 1.2, 0.12, 1.05)]
for (const i of [-0.55, 0.45]) for (const j of [-0.46, 0.36]) chair.push(...box(i, j, 0, 0.09, 0.1, 0.91))
const shop = [rack, display, chair]
function object(
  c: Pen,
  cam: Camera,
  mesh: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  a: number,
  b: number,
) {
  const ca = Math.cos(a),
    sa = Math.sin(a),
    cb = Math.cos(b),
    sb = Math.sin(b)
  c.beginPath()
  for (const path of mesh) {
    for (let i = 0; i < path.length; i++) {
      const [u, v, t] = path[i]
      const m = u * ca - v * sa,
        n = u * sa + v * ca
      const p = cam.at(x + r * m, y + r * (n * cb - t * sb), z + r * (n * sb + t * cb))
      if (i) c.lineTo(p.x, p.y)
      else c.moveTo(p.x, p.y)
    }
  }
  c.stroke()
}

function grid(c: Pen, cam: Camera) {
  const { w, h, scroll, tilt } = cam
  c.save()
  c.globalAlpha = tilt
  const back = scroll - 3.6 * h,
    front = scroll + 1.8 * h
  c.lineWidth = 0.55
  for (let major = 0; major < 2; major++) {
    c.strokeStyle = major ? '#ffffff33' : '#ffffff13'
    c.beginPath()
    const step = major ? 240 : 22
    for (let y = Math.floor(back / step) * step; y < front; y += step) {
      const p = cam.edge(y)
      if (p.y < 0 || p.y > h) continue
      line(c, 0, p.y, w, p.y)
    }
    for (let x = 0; x <= w * 2; x += step) {
      for (const dir of [-1, 1]) {
        for (let j = 0; j <= 42; j++) {
          const p = cam.edge(back + ((front - back) * j) / 42)
          const sx = w * 0.5 + x * dir * p.s
          if (j === 0) c.moveTo(sx, p.y)
          else c.lineTo(sx, p.y)
        }
      }
    }
    c.stroke()
  }
  c.restore()
}

export function ground(c: Pen, cam: Camera, bands: Segment[], time: number) {
  const { w, h, scroll, tilt } = cam
  c.fillStyle = '#0b0b0b'
  c.fillRect(0, 0, w, h)
  if (tilt) {
    grid(c, cam)
    c.save()
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = w * 0.5 + sign * (w * 0.84 + j * 202)
        c.beginPath()
        for (let k = 0; k <= 64; k++) {
          const p = cam.edge(scroll + h * (-3.7 + k * 0.073))
          const sx = w * 0.5 + (x - w * 0.5) * p.s
          if (k) c.lineTo(sx, p.y)
          else c.moveTo(sx, p.y)
        }
        c.lineWidth = 1.4
        const beam = c.createLinearGradient(0, 0, 0, h * 0.8)
        const a = 0.16 + 0.12 * Math.sin(time + j * 3 + sign * 5)
        beam.addColorStop(0, '#ffffff00')
        beam.addColorStop(a, '#ffffff8e')
        beam.addColorStop(a + 0.44, '#ffffff00')
        c.globalAlpha = tilt
        c.strokeStyle = beam
        c.stroke()
      }
    }
    c.restore()
  }
  const base = bands[0],
    top = scroll - h * 4,
    bottom = scroll + 1.9 * h
  for (const b of bands) {
    const start = Math.max(top, b === base ? top : b.top)
    const finish = Math.min(bottom, b.top + b.height)
    if (finish < start || cam.at(0, start).y > h + 2 || cam.at(0, finish).y < 0) continue
    const edge = []
    for (let j = 0; j <= 36; j++) edge.push(cam.edge(start + ((finish - start) * j) / 36))
    c.fillStyle = b.color
    c.beginPath()
    edge.forEach((p) => c.lineTo(p.x, p.y - 0.45))
    const last = edge.at(-1)!
    c.lineTo(last.x, last.y + 0.65)
    c.lineTo(w - last.x, last.y + 0.65)
    edge.reverse().forEach((p) => c.lineTo(w - p.x, p.y - 0.45))
    c.closePath()
    c.fill()
  }
  if (!tilt) return
  c.save()
  c.globalAlpha = tilt
  c.strokeStyle = '#ffffff55'
  c.lineWidth = 0.7
  c.beginPath()
  const end = bands.at(-1)!.height + bands.at(-1)!.top
  for (let i = 0; i < 2; i++) {
    const finish = Math.min(bottom, end)
    for (let n = 0; n <= 90; n++) {
      const p = cam.edge(top + ((finish - top) * n) / 90),
        x = i ? w - p.x : p.x
      if (n) c.lineTo(x, p.y)
      else c.moveTo(x, p.y)
    }
  }
  c.stroke()
  c.font = '300 11px Mono'
  c.textBaseline = 'middle'
  c.fillStyle = '#ffffff66'
  const mark = (y: number, value: string, alpha: number) => {
    const p = cam.edge(y)
    if (p.y < 12 || p.y > h) return
    c.globalAlpha = alpha * tilt
    c.beginPath()
    for (const sign of [-1, 1]) {
      const x = sign > 0 ? w - p.x : p.x
      c.textAlign = sign > 0 ? 'left' : 'right'
      c.fillText(value, x + 12 * sign, p.y)
      line(c, x, p.y, x + sign * 7, p.y)
    }
    c.stroke()
  }
  for (let y = Math.max(0, Math.floor(top / 500) * 500); y < Math.min(bottom, end); y += 500)
    mark(y, String(y), 0.84)
  bands.slice(1).forEach((b) => mark(b.top + 170, b.name, 1))
  c.lineWidth = 0.55
  if (w >= 680) {
    for (let i = Math.max(0, Math.floor(top / 1140)); i < bottom / 1140; i++) {
      const y = i * 1140 + (i ? 28 : -60),
        side = i % 2 ? 1 : -1,
        x = side === 1 ? w + 219 : -219
      const loc = cam.at(x, y, 185)
      if (loc.y < -130 || loc.y > h + 100) continue
      c.strokeStyle = '#ffffff8c'
      c.globalAlpha = 0.74 * tilt
      object(
        c,
        cam,
        meshes[i % meshes.length],
        x,
        y,
        170,
        129 + noise(i) * 40,
        time * 0.24 + i,
        0.5 + time * 0.16,
      )
      if (i > 0) {
        c.globalAlpha = 0.52 * tilt
        c.textAlign = 'center'
        c.fillStyle = 'white'
        c.font = 'italic 11px Mono'
        c.fillText(
          ['y = eᵏˣ cos φ', 'y = sin(2x + φ)', 'x(t) = ae⁻ᵏᵗ', 'r = a + bθ'][i % 4],
          loc.x,
          loc.y + 112,
        )
      }
    }
    for (let i = Math.max(3, Math.floor(top / 490)); i < bottom / 490; i++) {
      const y = i * 490
      for (const sign of [-1, 1]) {
        const x = (sign > 0 ? w : 0) + sign * (280 + 220 * noise(i + sign))
        const p = cam.at(x, y)
        if (p.y < 0 || p.y > h + 240 || p.x < -130 || p.x > w + 130) continue
        c.globalAlpha = 0.42 * tilt
        c.strokeStyle = '#ffffff9a'
        object(c, cam, shop[(i + sign) % 3], x, y, 0, 92, 0.52 * sign, 0)
        c.font = '11px Montreal'
        c.fillStyle = '#fff'
        c.fillText((noise(i) * 2 + 0.3).toFixed(1) + ' m', p.x + 33, p.y + 15)
      }
    }
  }
  c.globalAlpha = tilt
  const mist = c.createLinearGradient(0, 0, 0, h * 0.31)
  mist.addColorStop(0, 'rgba(7,7,9,.28)')
  mist.addColorStop(1, 'rgba(7,7,9,0)')
  c.fillStyle = mist
  c.fillRect(0, 0, w, h * 0.31)
  c.restore()
}
