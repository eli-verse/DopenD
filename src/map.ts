import { areas, media, num, type Card } from './catalog'
import { Camera, disk, line, limit, mix, noise, tau, type Pen, type Point } from './projection'

export type Rect = { x: number; y: number; w: number; h: number }
export type Pick = { x: number; y: number; r: number; label: string; card?: Card; area: number }
const desktop = [
  [0.464, 0.17],
  [0.63, 0.63],
  [0.218, 0.252],
  [0.84, 0.616],
  [0.225, 0.765],
  [0.62, 0.27],
  [0.486, 0.793],
  [0.367, 0.374],
  [0.736, 0.81],
  [0.205, 0.493],
  [0.77, 0.39],
]
const mobile = [
  [0.5, 0.13],
  [0.17, 0.17],
  [0.83, 0.17],
  [0.29, 0.38],
  [0.71, 0.38],
  [0.17, 0.61],
  [0.83, 0.61],
  [0.83, 0.83],
  [0.17, 0.83],
  [0.5, 0.87],
  [0.5, 0.69],
]
// The elevated map spreads into a wide arc. Each anchor stores local u, v
// and height above the surface. Their normalized positions come from the wide reference.
const expo = [
  [0.496, -0.348, 67],
  [0.606, 0.514, 79],
  [0.133, 0.214, 61],
  [0.933, 0.484, 89],
  [0.145, 0.853, 101],
  [0.684, -0.473, 57],
  [0.52, 0.972, 107],
  [0.381, 0.135, 74],
  [0.813, 0.853, 90],
  [0.276, 0.527, 84],
  [0.736, 0.112, 77],
]
const links = [
  [0, 5],
  [0, 2],
  [0, 7],
  [7, 2],
  [2, 9],
  [9, 4],
  [9, 6],
  [9, 7],
  [10, 5],
  [10, 3],
  [3, 1],
  [3, 8],
  [6, 1],
  [6, 4],
  [6, 8],
  [1, 8],
  [10, 1],
  [7, 10],
]
const colors = [
  '#7385ff',
  '#798fff',
  '#7782ff',
  '#87a9ff',
  '#77aece',
  '#798bff',
  '#7bb2ff',
  '#72b9bd',
  '#8ca0ff',
  '#75aaff',
  '#89f7cb',
]

function caption(
  c: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  align: CanvasTextAlign = 'center',
  color = 'white',
) {
  c.textAlign = align
  c.font = '300 ' + size + 'px Mono'
  c.fillStyle = color
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}
const thumbnails = new Map<string, HTMLImageElement>()
function thumb(c: Pen, card: Card, p: Point, size: number, active: boolean) {
  if (!card.image) return
  if (!thumbnails.has(card.id)) {
    const img = new Image()
    img.src = media(card.image)
    thumbnails.set(card.id, img)
  }
  const img = thumbnails.get(card.id)!
  const w = size,
    h = size
  c.fillStyle = active ? '#92ffad' : '#c1cdf680'
  c.fillRect(p.x - w / 2 - 0.6, p.y - h / 2 - 0.6, w + 1.2, h + 1.2)
  c.fillStyle = '#0709226b'
  c.fillRect(p.x - w / 2, p.y - h / 2, w, h)
  if (img.complete && img.naturalWidth) {
    const k = (w - 1) / Math.max(img.naturalWidth, img.naturalHeight)
    c.drawImage(
      img,
      p.x - (img.naturalWidth * k) / 2,
      p.y - (img.naturalHeight * k) / 2,
      img.naturalWidth * k,
      img.naturalHeight * k,
    )
  }
}
function rays(c: Pen, a: Point, b: Point, color: string, width = 0.7) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  line(c, a.x, a.y, b.x, b.y)
  c.stroke()
}

export function map(
  c: Pen,
  cam: Camera,
  rect: Rect,
  targets: HTMLElement[],
  time: number,
  over?: Pick,
): Pick[] {
  const { x, y, w, h } = rect,
    { tilt: t } = cam,
    phone = cam.w < 940
  const hits: Pick[] = []
  if (cam.at(x, y + h + 300).y < 0 || cam.scroll > cam.h * 2.6) {
    targets.forEach((el) => (el.hidden = true))
    return hits
  }
  c.save()
  const fade = 1 - limit((cam.scroll / cam.h - 1.21) / 0.68)
  if (t > 0.5) c.globalAlpha = 0.34 + 0.66 * fade
  if (t < 0.03) {
    c.beginPath()
    c.rect(x, y - cam.scroll, w, h)
    c.clip()
  }
  const center = cam.at(x + w * 0.5, y + h * 0.5, 122 * t)
  for (let j = 0; j < 124; j++) {
    const p = cam.at(x + w * noise(j + 30), y + h * noise(j + 300), noise(j) * 60 * t)
    c.fillStyle = '#7f9dff2e'
    disk(c, p.x, p.y, noise(j) * 1.3)
  }
  const nodes = areas.map((a, i) => {
    const u = phone ? mobile[i] : desktop[i]
    const px = x + w * mix(u[0], expo[i][0], phone ? 0 : t) + Math.sin(time * 0.21 + i) * w * 0.009
    const tall = limit((h / w - 0.74) / 0.84)
    const py =
      y +
      h *
        mix(
          u[1] + (phone ? 0 : (0.5 - u[1]) * 0.106 * tall),
          expo[i][1] + 0.197 * tall * (1 - expo[i][1]),
          phone ? 0 : t,
        ) +
      Math.cos(time * 0.24 + i) * h * 0.009
    const z = t * (phone ? 15 : expo[i][2] * Math.min(1.45, h / 650))
    return { px, py, z, p: cam.at(px, py, z), floor: cam.at(px, py) }
  })
  const active = over?.area
  for (const [a, b] of links)
    rays(c, nodes[a].p, nodes[b].p, active === a || active === b ? '#9caeffab' : '#97a4e32f')
  nodes.forEach(({ p }, i) => rays(c, center, p, active === i ? '#aaffbb' : '#b2baff36'))
  c.fillStyle = '#080f37'
  disk(c, center.x, center.y, 4)
  c.strokeStyle = '#868ffd90'
  c.stroke()
  const labels: (() => void)[] = []
  for (let i = 0; i < nodes.length; i++) {
    const { px, py, z, p, floor } = nodes[i],
      area = areas[i]
    const bright = active === i
    const color = bright ? '#99ffc1' : colors[i]
    const radius = phone ? Math.min(56, w * 0.155) : Math.min(h * 0.157, w * 0.113) * (i === 10 ? 1.16 : 1)
    const r = radius * (bright ? 1.11 : 1)
    if (t > 0) {
      c.strokeStyle = '#a9bdfa44'
      c.lineWidth = 0.6
      c.beginPath()
      c.ellipse(floor.x, floor.y, r * p.s * 0.77, r * p.s * 0.77 * cam.cos, 0, 0, tau)
      c.stroke()
      rays(c, floor, p, '#dce1ff70')
    }
    const children = area.cards.map((card, j) => {
      const seed = i * 71 + j
      const angle = j * 2.39996 + i + time * 0.026 * (i % 2 ? -1 : 1)
      const reach = r * (0.5 + 0.66 * noise(seed * 3 + 13)) * (1 - 0.14 * t)
      const dx = Math.cos(angle) * reach,
        dy = Math.sin(angle) * reach
      const q = cam.at(px + dx, py + dy, z + t * (noise(seed) * 100 - 16))
      const f = cam.at(px + dx + 60, py + dy + 22)
      return { card, q, f }
    })
    for (const { card, q, f } of children) {
      if (t > 0.1) {
        rays(c, floor, f, '#06093322')
        c.fillStyle = '#0509303d'
        if (card.image) c.fillRect(f.x - 9, f.y - 4, 18, 8)
      }
      const alpha = bright ? 'b6' : card.image ? '95' : '56'
      rays(c, p, q, color + alpha, bright ? 1 : 0.65)
      if (!card.image || phone) {
        c.fillStyle = bright ? '#caffdd' : '#839aff8a'
        disk(c, q.x, q.y, bright ? 2.8 : Math.max(1.1, p.s * 1.9))
      }
    }
    for (const { card, q } of children) {
      if (!phone && card.image) {
        const size = limit(q.s * 29, 16, 20) * (over?.card === card ? 1.7 : 1)
        thumb(c, card, q, size, bright)
      }
      if (!phone) hits.push({ x: q.x, y: q.y, r: card.image ? 12 : 5, label: card.title, card, area: i })
    }
    const size = phone ? 8 : Math.max(6, 8 * p.s)
    c.fillStyle = bright ? '#8effb4' : '#7386ff'
    c.shadowColor = color
    c.shadowBlur = bright ? 18 : 9
    c.fillRect(p.x - size / 2, p.y - size / 2, size, size)
    c.shadowBlur = 0
    const pyLabel = p.y + (phone ? 22 : mix(-14, Math.max(21, floor.y - p.y + 20), t))
    labels.push(() => {
      if (cam.scroll / cam.h > 1.35 && t > 0.5) return
      c.shadowColor = '#02041d'
      c.shadowBlur = 4
      const fs = phone ? 14 : mix(11.4, limit(p.s * 13, 8.7, 11), t)
      const label =
        t > 0.5 ? num(i + 1) + ' ' + area.title : area.title + (phone ? '' : ' ' + area.cards.length)
      caption(c, label, p.x, pyLabel, fs, 'center', bright ? '#b0ffc9' : '#f3f5ff')
      c.shadowBlur = 0
    })
    const el = targets[i]
    el.hidden = pyLabel < 40 || pyLabel > cam.h || cam.scroll / cam.h > 1.35
    el.style.transform = 'translate(' + (p.x - 48) + 'px,' + (pyLabel - 19) + 'px)'
    hits.push({ x: p.x, y: p.y, r: phone ? 25 : 13, label: area.title, area: i })
  }
  labels.forEach((f) => f())
  if (t > 0.25 && !phone && cam.scroll / cam.h < 1.7) {
    // Project the exponential plot onto the same surface as the card index.
    const baseline = cam.h * 1.237
    const plot = (x: number, base = Math.E) => cam.at((cam.w * x) / 5, baseline - cam.h * 0.00502 * base ** x)
    const start = cam.at(0, baseline),
      end = cam.at(cam.w, baseline)
    c.globalAlpha = t * fade
    c.lineWidth = 0.7
    c.strokeStyle = '#c3ccff65'
    c.beginPath()
    line(c, start.x, start.y, end.x, end.y)
    c.stroke()
    for (let j = 0; j <= 5; j++) {
      const x = (cam.w * j) / 5,
        q = cam.at(x, baseline)
      rays(c, q, cam.at(x, 50), '#c3ccff1a')
      caption(c, String(j), q.x, q.y + 15, 10, 'center', '#c3ccffaa')
    }
    for (const base of [Math.E, 2]) {
      c.strokeStyle = base === 2 ? '#c3ccff42' : '#c3ccff95'
      c.beginPath()
      for (let j = 0; j <= 100; j++) {
        const p = plot(j / 20, base)
        if (!j) c.moveTo(p.x, p.y)
        else c.lineTo(p.x, p.y)
      }
      c.stroke()
      const last = plot(5, base)
      caption(c, base === 2 ? '2ˣ' : 'eˣ', last.x - 18, last.y - 7, 12, 'right', '#d4defecc')
    }
    for (let j = 0; j < 11; j++) {
      const p = plot(2.5 + j * 0.19)
      c.lineWidth = 0.7
      c.beginPath()
      c.ellipse(p.x, p.y, 6 * p.s, 3 * p.s, 0, 0, tau)
      c.stroke()
      caption(c, num(j + 1), p.x + 10, p.y + 14, 9, 'center', '#ced8ffaa')
    }
    const value = 3.55 + 0.45 * Math.sin(time * 0.75),
      point = plot(value)
    const ordinate = cam.at(0, baseline - cam.h * 0.00502 * Math.exp(value))
    const axis = cam.at((cam.w * value) / 5, baseline)
    c.globalAlpha *= 0.5
    c.setLineDash([4, 5])
    rays(c, point, ordinate, '#eef1ff88')
    rays(c, point, axis, '#eef1ff88')
    c.fillStyle = 'white'
    disk(c, point.x, point.y, 2.4)
    caption(c, 'eˣ = ' + Math.exp(value).toFixed(1), ordinate.x + 9, ordinate.y - 7, 10, 'left')
    caption(c, 'x = ' + value.toFixed(2), axis.x, axis.y + 27, 11)
  }
  c.restore()
  return hits
}

export function cluster(c: Pen, cam: Camera, index: number, y: number, time: number) {
  const area = areas[index],
    t = cam.tilt
  const x = cam.w * (0.57 + 0.11 * Math.sin(index * 2.7)),
    z = t * (index === 3 ? 187 : 155)
  const p = cam.at(x, y, z)
  if (p.y < -240 || p.y > cam.h + 270) return
  const r = Math.min(cam.w * 0.175, 260)
  c.save()
  const shadow = cam.at(x + z, y)
  const kids = area.cards.map((card, j) => {
    const a = j * 2.4 + time * 0.15
    const dist = r * (noise(index * 83 + j) * 0.56 + 0.5)
    const dx = Math.cos(a) * dist,
      dy = Math.sin(a) * dist
    const height = Math.sin(a * 3 + time * 0.3) * r * 0.46
    const q = cam.at(x + dx, y + dy, z + height * t)
    return { card, q, f: cam.at(x + dx + z + height * t, y + dy) }
  })
  for (const { q, f, card } of kids) {
    if (t > 0.2) {
      rays(c, shadow, f, '#00000029', 1.1)
      c.fillStyle = '#00000024'
      if (card.image) c.fillRect(f.x - 14, f.y - 7, 29, 15)
    }
    rays(c, p, q, card.image ? '#ffffff6f' : '#ffffff38')
    c.fillStyle = '#ffffff77'
    disk(c, q.x, q.y, 2.4)
  }
  for (const { card, q } of kids) {
    if (!card.image || cam.w < 670) continue
    thumb(c, card, q, limit(42 * q.s, 15, 40), false)
  }
  c.fillStyle = '#fffffff0'
  c.fillRect(p.x - 6, p.y - 6, 12, 12)
  if (t > 0.1) {
    const left = x < cam.w * 0.6,
      dir = left ? -1 : 1
    const len = area.title.length * 7.3 + 12
    c.fillStyle = '#0b199aeb'
    c.fillRect(p.x + dir * 13 - (left ? len : 0), p.y - 10, len, 20)
    caption(c, area.title, p.x + dir * (13 + len * 0.5), p.y, 12)
  }
  c.restore()
}
