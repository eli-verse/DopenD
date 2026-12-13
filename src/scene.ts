import { areas, catalogue, reduced, small, type Card } from './catalog'
import { Camera, limit, mix, sizeCanvas, type Pen, disk, line } from './projection'
import { ground, type Segment } from './space'
import { map, cluster, type Pick, type Rect } from './map'

interface Zone extends Segment {
  el: HTMLElement
  id: string
  title: number
}
interface Layout extends Rect {
  card: Card
  index: number
  el: HTMLElement
}
export type Scene = { go: (id: string) => void; toggle: () => void; dispose: () => void }

function annotate(c: Pen, cam: Camera, items: Layout[], index: number, lift: number, hover?: Pick) {
  const { w, h, tilt: t } = cam
  c.save()
  if (t > 0.05 && w > 680) {
    const ox = 124,
      oy = h / 2 + 17 + (index - 5) * 24
    c.globalAlpha = t
    const shown = items.filter((a) => a.y > cam.scroll - 2 * h && a.y < cam.scroll + 1.6 * h)
    let links = 0
    for (const a of shown) {
      const point = cam.at(a.x + 12, a.y + (a.card.image ? 29 : 5), a.card.image ? lift : 0)
      if (a.index === index && point.y > 0 && point.y < h && links < 9 && a.x < w * 0.42) {
        const dx = (point.x - ox) * 0.35
        c.beginPath()
        c.moveTo(ox, oy)
        c.bezierCurveTo(ox + dx, oy, point.x - dx, point.y, point.x, point.y)
        c.strokeStyle = '#ffffff94'
        c.lineWidth = 0.8
        c.stroke()
        links++
      }
      if (!a.card.image) continue
      const left = a.x + a.w < w * 0.57
      const dir = left ? -1 : 1
      const v = cam.at(left ? a.x : a.x + a.w, a.y, lift)
      const bottom = cam.at(a.x + a.w, a.y + a.h, 0)
      if (
        bottom.y > 0 &&
        bottom.y < h &&
        !shown.some((v) => v !== a && v.y > a.y && v.y - (a.y + a.h) < 43)
      ) {
        const base = cam.at(a.x, a.y + a.h, 0)
        const y = bottom.y + 12
        c.strokeStyle = '#ffffff80'
        c.lineWidth = 0.65
        c.beginPath()
        line(c, base.x, y, bottom.x, y)
        line(c, base.x - 2, y - 4, base.x + 2, y + 4)
        line(c, bottom.x + 2, y - 4, bottom.x - 2, y + 4)
        c.stroke()
        c.fillStyle = '#ffffffcc'
        c.font = '9px Mono'
        c.textAlign = 'center'
        c.fillText('Δx', (base.x + bottom.x) * 0.5, y + 11)
        if (!left) {
          c.beginPath()
          line(c, bottom.x + 9, y, bottom.x + 40, y)
          line(c, bottom.x + 9, y, bottom.x + 9, y - 28)
          c.stroke()
          c.fillText('z(t)', bottom.x + 9, y - 33)
          c.fillText('x(t)', bottom.x + 53, y + 3)
        }
      }
      if (v.y < 70 || v.y > h + 55) continue
      const x = v.x + dir * limit(v.s * 45, 14, 42),
        y = v.y - limit(v.s * 31, 16, 36)
      const maxWidth = Math.min(248 * v.s + 35, Math.max(232, (left ? x : w - x) - 12))
      if (maxWidth < 72) continue
      const font = limit(v.s * 23.7, 10.5, 22)
      c.font = '640 ' + font + 'px Inter'
      c.textAlign = left ? 'right' : 'left'
      c.textBaseline = 'bottom'
      const rows = ['']
      for (const word of a.card.title.split(' ')) {
        const n = rows.length - 1,
          label = rows[n] ? rows[n] + ' ' + word : word
        if (rows[n] && c.measureText(label).width > maxWidth) rows.push(word)
        else rows[n] = label
      }
      if (rows.length > 3) continue
      c.globalAlpha = t * limit((v.y - 60) / 50) * limit((h + 9 - v.y) / 72)
      const labelWidth = Math.max(...rows.map((r) => c.measureText(r).width))
      const edge = left ? Math.max(x, labelWidth + 7) : Math.min(x, w - 7 - labelWidth)
      c.fillStyle = 'white'
      c.shadowColor = '#000'
      c.shadowBlur = 6
      rows.forEach((label, i) => c.fillText(label, edge, y - 4 - (rows.length - i - 1) * font * 1.12))
      c.shadowBlur = 0
      c.strokeStyle = '#ffffffaa'
      c.lineWidth = 0.75
      c.beginPath()
      c.moveTo(v.x, v.y)
      c.lineTo(edge, y)
      c.lineTo(edge + dir * labelWidth, y)
      c.stroke()
      c.beginPath()
      c.ellipse(v.x, v.y, 4, 2, 0, 0, Math.PI * 2)
      c.stroke()
      disk(c, v.x, v.y, 1)
      c.globalAlpha = t
    }
  }
  if (hover?.card) {
    c.globalAlpha = 1
    c.font = '500 14px Montreal'
    const width = Math.min(w - 18, c.measureText(hover.label).width + 20)
    const x = limit(hover.x - width * 0.5, 9, w - width - 9),
      y = limit(hover.y - 49, 54, h - 40)
    c.fillStyle = '#f8f8fb'
    c.fillRect(x, y, width, 26)
    c.fillStyle = '#080808'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(hover.label, x + width / 2, y + 13, width - 16)
  }
  c.restore()
}

export function mountScene(
  root: HTMLElement,
  onMode: (on: boolean) => void,
  inspect: (card: Card) => void,
): Scene {
  const select = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!
  const many = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s))
  const track = select('.scroll-track'),
    rail = select('.rail'),
    buttons = many('.rail button')
  const targets = many('.map-targets button')
  const header = select('header'),
    graphEl = select('.graph'),
    heading = select('h1')
  const viewport = select('.stage')
  const back = select<HTMLCanvasElement>('.space'),
    front = select<HTMLCanvasElement>('.labels')
  const lookup = new Map(catalogue.map(({ card }) => [card.id, card]))
  const events = new AbortController()
  const opts = { signal: events.signal }
  let w = 0,
    h = 0,
    ctx: Pen,
    fg: Pen,
    zones: Zone[] = [],
    items: Layout[] = [],
    graph: Rect
  let y = 0,
    t = 0,
    goal = 0,
    previous = -1,
    max = 0,
    request = 0,
    manual = false,
    dirty = true
  let picks: Pick[] = [],
    over: Pick | undefined,
    pointer = [-1000, -1000]
  let last = 0,
    frameTime = 0
  let motion: { from: number; to: number; start: number; duration: number } | undefined
  let scrolling: { from: number; to: number; start: number; duration: number } | undefined
  let startTour = 0
  let movieStart = 0
  let target = 'home'
  const measure = () => {
    w = viewport.clientWidth
    h = viewport.clientHeight
    ctx = sizeCanvas(back, w, h)
    fg = sizeCanvas(front, w, h)
    const mobile = small.matches
    heading.style.setProperty(
      '--title-scale',
      String((mobile ? w - 32 : heading.parentElement!.clientHeight) / Math.max(1, heading.offsetWidth)),
    )
    const offset = (e: HTMLElement, parent: HTMLElement) => {
      let x = 0,
        y = 0
      for (let a: HTMLElement | null = e; a && a !== parent; a = a.offsetParent as HTMLElement | null) {
        x += a.offsetLeft
        y += a.offsetTop
      }
      return { x, y, w: e.offsetWidth, h: e.offsetHeight }
    }
    graph = offset(graphEl, select('.intro'))
    let top = 0
    items = []
    zones = many('.zone').map((el, i) => {
      const area = areas[i - 1]
      const node = el.querySelector('h2')!
      const title = node ? offset(node, el).y : 0
      const zone = {
        el,
        id: el.dataset.zone!,
        name: area?.title || '',
        color: area?.color || (i ? '#0f0f0f' : areas[0].color),
        top,
        height: el.offsetHeight,
        title: top + title,
      }
      for (const article of el.querySelectorAll<HTMLElement>('[data-card]')) {
        const r = offset(article, el)
        items.push({
          ...r,
          y: top + r.y,
          el: article,
          index: i - 1,
          card: lookup.get(article.dataset.card!)!,
        })
      }
      if (i === 0 && !mobile && goal) zone.height += Math.round(h * 0.76)
      top += zone.height
      return zone
    })
    max = Math.max(0, top - h)
    track.style.height = top + 'px'
    previous = -1
    dirty = true
  }
  const applyTilt = (tilt: number) => {
    t = tilt
    root.style.setProperty('--e', String(t))
    root.style.setProperty('--tilt', t * 56 + 'deg')
    root.style.setProperty('--lift', t * 30 + 'px')
    const shadows = []
    if (t > 0) {
      for (let j = 1; j <= Math.ceil(22 * t); j++) shadows.push('0 ' + -j * 0.65 + 'px #989898')
      shadows.push(65 * t + 'px ' + 18 * t + 'px ' + 10 * t + 'px #0004')
    }
    root.style.setProperty('--depth', shadows.join(',') || 'none')
  }
  function mode(on: boolean, instant = false) {
    const prev = zones[0]?.height
    goal = +on
    root.dataset.expo = String(on)
    onMode(on)
    if (prev) {
      // In reading mode the next heading follows the map without the 3D runway.
      measure()
      const delta = zones[0].height - prev
      if (delta && y > 0) {
        y = limit(y + delta * limit(y / prev), 0, max)
        window.scrollTo(0, y)
        if (scrolling) scrolling = undefined
      }
    }
    motion = {
      from: t,
      to: goal,
      start: performance.now(),
      duration: instant || reduced.matches ? 0 : on ? 1030 : 720,
    }
    dirty = true
  }
  function toggle() {
    manual = true
    startTour = 0
    movieStart = 0
    mode(!goal)
  }
  function destination(id: string) {
    const z = zones.find((z) => z.id === id),
      item = items.find((a) => a.card.id === id)
    if (!z && !item) return
    const dest = z
      ? id === 'home'
        ? 0
        : id === 'end'
          ? max
          : z.title - (goal ? 0.31 : small.matches ? 0.19 : 0.32) * h
      : item!.y - h * (goal ? 0.28 : 0.18)
    return limit(dest, 0, max)
  }
  function to(id: string, instant = false, record = true) {
    if (!instant) {
      movieStart = 0
      if (startTour) {
        startTour = 0
        mode(true)
      }
    }
    const next = destination(id)
    if (next === undefined) return
    target = id
    if (record && location.hash.slice(1) !== id)
      history.pushState({}, '', id === 'home' ? location.pathname + location.search : '#' + id)
    over = undefined
    if (instant || reduced.matches) {
      scrolling = undefined
      y = next
      window.scrollTo(0, y)
    } else
      scrolling = {
        from: y,
        to: next,
        start: performance.now(),
        duration: limit(490 + Math.sqrt(Math.abs(next - y)) * 6, 560, 1740),
      }
    dirty = true
  }
  function readLocation(instant: boolean) {
    to(location.hash.slice(1) || 'home', instant, false)
  }
  function resize() {
    if (w === viewport.clientWidth && h === viewport.clientHeight) return
    const old = zones.find((z) => y < z.top + z.height)
    const percent = old ? (y - old.top) / old.height : 0
    measure()
    if (!manual || small.matches)
      mode(!small.matches && !reduced.matches && !new URLSearchParams(location.search).has('flat'), true)
    if (target && !movieStart) to(target, true, false)
    else if (old) {
      const z = zones.find((z) => z.id === old.id)!
      y = limit(z.top + z.height * percent, 0, max)
      window.scrollTo(0, y)
    }
    scrolling = undefined
  }
  const cancel = () => {
    movieStart = 0
    scrolling = undefined
    target = ''
    over = undefined
    dirty = true
  }
  addEventListener(
    'pointerdown',
    () => {
      if (movieStart) target = ''
      movieStart = 0
    },
    opts,
  )
  addEventListener('wheel', cancel, { ...opts, passive: true })
  addEventListener('touchstart', cancel, { ...opts, passive: true })
  addEventListener('popstate', () => readLocation(false), opts)
  addEventListener('resize', resize, opts)
  addEventListener(
    'keydown',
    (e) => {
      if ((e.target as HTMLElement).closest('input,dialog')) return
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) cancel()
      if (e.key === 'Escape' && !root.querySelector('.dismiss,dialog') && goal) toggle()
    },
    opts,
  )
  root.addEventListener(
    'focusin',
    (e) => {
      const a = (e.target as Element).closest<HTMLElement>('[data-card]')
      if (a && a.matches(':focus-within') && (e.target as Element).matches(':focus-visible')) {
        const b = a.getBoundingClientRect()
        if (b.top < 55 || b.top > h * 0.82) to(a.dataset.card!, false, false)
      }
    },
    opts,
  )
  const near = (x: number, y: number) => picks.find((p) => Math.hypot(p.x - x, p.y - y) < p.r)
  viewport.addEventListener(
    'pointermove',
    (e) => {
      pointer = [e.clientX, e.clientY]
      over = (e.target as Element).closest('header,button,.rail,.dismiss')
        ? undefined
        : near(...(pointer as [number, number]))
      viewport.style.cursor = over ? 'pointer' : ''
      dirty = true
    },
    opts,
  )
  viewport.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element).closest('button,a,input,header,.dismiss,article,.mobile-menu')) return
      const p = near(e.clientX, e.clientY)
      if (p?.card) inspect(p.card)
      else if (p) to(areas[p.area].id)
    },
    opts,
  )
  const ro = new ResizeObserver(() => {
    measure()
    // Keep a selected heading anchored as fonts and portrait images finish loading.
    // Wheel, touch and keyboard input release the target immediately.
    if (!target || movieStart) return
    const updated = destination(target)
    if (updated === undefined) return
    if (scrolling) scrolling.to = updated
    else if (Math.abs(y - updated) > 1) to(target, true, false)
  })
  many('.zone').forEach((el) => ro.observe(el))
  history.scrollRestoration = 'manual'
  measure()
  const wantsFlat = new URLSearchParams(location.search).has('flat') || reduced.matches || small.matches
  if (!wantsFlat && location.hash) {
    mode(true, true)
    applyTilt(1)
  } else if (!wantsFlat) startTour = performance.now() + 630
  readLocation(true)
  if (new URLSearchParams(location.search).has('tour') && !location.hash && !reduced.matches) {
    movieStart = performance.now()
    if (!wantsFlat) startTour = movieStart + 380
  }
  document.fonts.ready.then(() => {
    if (!events.signal.aborted) {
      measure()
      if (target) to(target, true, false)
    }
  })
  const animate = (time: number) => {
    request = requestAnimationFrame(animate)
    if (document.hidden) return
    const dt = limit(time - last, 1, 64)
    last = time
    if (startTour && time > startTour) {
      startTour = 0
      if (!manual && !small.matches) mode(true)
    }
    if (motion) {
      const p = motion.duration ? limit((time - motion.start) / motion.duration) : 1
      applyTilt(mix(motion.from, motion.to, p * p * (3 - 2 * p)))
      if (p === 1) motion = undefined
      dirty = true
    }
    if (movieStart) {
      root.classList.add('tour')
      // Key moments in the 27 s reference, applied to measured document positions.
      const sec = (time - movieStart) / 1000
      const stops = [1.08, 2.1, 3.5, 4.25, 5.18, 6.22, 7.32, 9.03, 10.22, 11.32, 12.51, 15.22, 24.55]
      const offsets = [0, ...zones.slice(1, -1).map((b) => b.title - h * 0.31), max]
      const i = stops.findIndex((value) => value >= sec)
      if (i !== 0) {
        if (i === -1) {
          movieStart = 0
          y = max
          target = 'end'
        } else {
          const p = (sec - stops[i - 1]) / (stops[i] - stops[i - 1])
          const eased = i === 1 || i === stops.length - 1 ? p * p * (3 - 2 * p) : p
          y = mix(offsets[i - 1], offsets[i], eased)
        }
        window.scrollTo(0, y)
        dirty = true
      }
    }
    if (!movieStart && root.classList.contains('tour')) root.classList.remove('tour')
    if (scrolling) {
      const p = limit((time - scrolling.start) / scrolling.duration)
      y = mix(scrolling.from, scrolling.to, p * p * (3 - 2 * p))
      window.scrollTo(0, y)
      if (p === 1) scrolling = undefined
      dirty = true
    } else if (!movieStart && Math.abs(window.scrollY - y) > 0.1) {
      y = reduced.matches ? window.scrollY : mix(y, window.scrollY, 1 - Math.exp(-dt / 69))
      if (Math.abs(window.scrollY - y) < 0.2) y = window.scrollY
      dirty = true
    }
    if (!dirty && time - frameTime < (reduced.matches ? 400 : 32)) return
    const cam = new Camera(w, h, y, t)
    const clock = reduced.matches ? 0 : time * 0.001
    const bands = zones.slice(0, -1)
    const current = Math.max(0, bands.findLastIndex((z) => z.top <= y + h * 0.38) - 1)
    const visible = zones.filter((z) => z.top + z.height > y - h * 3.7 && z.top < y + h * 1.8)
    if (dirty) {
      for (const z of zones) {
        const show = visible.includes(z)
        z.el.style.visibility = show ? 'visible' : 'hidden'
        z.el.style.transform = show ? cam.transform(z.top) : 'translateY(-100000px)'
      }
      const inHero = y < h * (goal ? 0.72 : 0.99)
      rail.style.visibility = inHero ? 'hidden' : 'visible'
      rail.style.opacity = inHero ? '0' : '1'
      header.style.setProperty(
        '--header-bg',
        t < 0.05 ? bands.findLast((z) => z.top <= y + 24)?.color || areas[0].color : 'transparent',
      )
      if (previous !== current) {
        buttons.forEach((btn, i) => {
          if (i === current) btn.setAttribute('aria-current', 'true')
          else btn.removeAttribute('aria-current')
        })
        previous = current
      }
    }
    const area = Math.max(0, current)
    const timeToDraw = dirty || time - frameTime > 25
    if (timeToDraw) ground(ctx, cam, bands, clock)
    fg.clearRect(0, 0, w, h)
    picks = map(fg, cam, graph, targets, clock, over)
    if (!picks.length) over = undefined
    for (let i = 1; i < bands.length; i++) {
      const z = bands[i]
      if (!visible.includes(z) || y === 0) continue
      const sy = z.title - (small.matches ? 70 : 200)
      const pos = cam.at(w / 2, sy, t * 155)
      if (pos.y > h + 220 || pos.y < -220) continue
      // Keep the secondary map behind text in reading mode.
      fg.globalAlpha = 0.18 + 0.82 * t
      cluster(fg, cam, i - 1, sy, clock)
      fg.globalAlpha = 1
    }
    annotate(fg, cam, items, area, t * 30, over)
    dirty = false
    frameTime = time
  }
  request = requestAnimationFrame(animate)
  return {
    go: to,
    toggle,
    dispose() {
      ro.disconnect()
      events.abort()
      cancelAnimationFrame(request)
    },
  }
}
