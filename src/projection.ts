// All dimensions are CSS pixels. The DOM and both canvas layers share the same camera.
export type Point = { x: number; y: number; s: number }
export type Pen = CanvasRenderingContext2D
export const limit = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))
export const mix = (x: number, y: number, t: number) => x + t * (y - x)
export const tau = Math.PI * 2
export const noise = (n: number) => {
  const r = Math.sin(n * 733.93 + 42) * 15372.178
  return r - Math.floor(r)
}

export class Camera {
  k: number
  angle: number
  distance: number
  cx: number
  cy: number
  cos: number
  sin: number
  constructor(
    public w: number,
    public h: number,
    public scroll: number,
    public tilt: number,
  ) {
    this.cx = w * 0.5
    this.cy = h * 0.5
    this.k = mix(1, w < 680 ? 0.77 : 0.612, tilt)
    this.angle = (tilt * 56 * Math.PI) / 180
    this.distance = h * 1.11
    this.cos = Math.cos(this.angle)
    this.sin = Math.sin(this.angle)
  }
  transform(top: number) {
    return (
      'translateY(' +
      this.cy +
      'px) perspective(' +
      this.distance +
      'px) rotateX(' +
      this.angle +
      'rad) scale3d(' +
      [this.k, this.k, this.k].join(',') +
      ') translateY(' +
      (top - this.scroll - this.cy) +
      'px)'
    )
  }
  at(x: number, y: number, z = 0): Point {
    const d = y - this.scroll - this.cy
    const s = this.k / Math.max(0.06, 1 - ((d * this.sin + z * this.cos) * this.k) / this.distance)
    return { x: this.cx + (x - this.cx) * s, y: this.cy + (d * this.cos - z * this.sin) * s, s }
  }
  // Curve the vanishing portion of the drafting surface up into the background.
  edge(y: number) {
    const p = this.at(0, y)
    const bend = limit(1 - p.y / (this.h * 0.45))
    const s = p.s + 0.169 * bend * bend * this.tilt
    return { ...p, s, x: this.cx * (1 - s) }
  }
}
export function line(ctx: Pen, x: number, y: number, x2: number, y2: number) {
  ctx.moveTo(x, y)
  ctx.lineTo(x2, y2)
}
export function disk(c: Pen, x: number, y: number, r: number) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
export function sizeCanvas(el: HTMLCanvasElement, w: number, h: number) {
  const dpi = Math.min(devicePixelRatio, 2)
  el.width = w * dpi
  el.height = h * dpi
  const ctx = el.getContext('2d')!
  ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
  return ctx
}
