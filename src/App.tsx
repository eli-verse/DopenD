import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowUpRight,
  Box,
  ChevronDown,
  Search,
  X,
  SquareChartGantt,
  Equal,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { areas, catalogue, brand, media, type Card } from './catalog'
import { Intro, Chapters } from './Contents'
import { Feature } from './Feature'
import { mountScene, type Scene } from './scene'

const editions = [
  ['Fall ’26', 'Exponential', 'fall2026'],
  ['Spring ’26', 'Everywhere', 'spring2026'],
  ['Winter ’26', 'Renaissance', 'winter2026'],
  ['Summer ’25', 'Horizons', 'summer2025'],
]
type Go = (id: string) => void
function Header({ go, toggle }: { go: Go; toggle: () => void }) {
  const [mode, set] = useState('')
  const [query, search] = useState('')
  const [index, select] = useState(0)
  const field = useRef<HTMLInputElement>(null)
  const close = () => {
    set('')
    search('')
    select(0)
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (
        ((e.key === '/' && mode !== 'search') || ((e.metaKey || e.ctrlKey) && e.key === 'k')) &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        set('search')
      }
      if (e.key === '~' && mode !== 'search') {
        close()
        toggle()
      }
    }
    addEventListener('keydown', handle)
    return () => removeEventListener('keydown', handle)
  })
  useEffect(() => {
    if (mode === 'search') field.current?.focus()
  }, [mode])
  const q = query.trim().toLowerCase()
  const matched = catalogue
    .filter(({ area, card }) =>
      [area.title, card.title, card.body, ...card.tags].join(' ').toLowerCase().includes(q),
    )
    .sort(
      (a, b) =>
        Number(b.card.title.toLowerCase().includes(q)) - Number(a.card.title.toLowerCase().includes(q)),
    )
    .slice(0, 40)
  const visit = (id: string) => {
    close()
    go(id)
  }
  return (
    <>
      {mode && <div className="dismiss" onClick={close} />}
      <header>
        <button className="brand" onClick={() => visit('home')}>
          <Box size={19} strokeWidth={1.7} />
          <span>
            {brand} Editions <em>Fall ’26</em>
          </span>
        </button>
        <div className="menu-wrap">
          <button
            className="menu-trigger"
            aria-expanded={mode === 'editions'}
            onClick={() => set(mode === 'editions' ? '' : 'editions')}
          >
            Editions <ChevronDown size={15} />
          </button>
          {mode === 'editions' && (
            <div className="dropdown">
              {editions.map(([label, name, slug], i) => {
                const content = (
                  <>
                    <img
                      src={media('edition' + i + (i === 3 ? '.svg' : '.png'))}
                      width="24"
                      height="24"
                      alt=""
                    />
                    <span>
                      {label}
                      <small>{name}</small>
                    </span>
                  </>
                )
                return i === 0 ? (
                  <button onClick={() => visit('home')} key={slug}>
                    {content}
                  </button>
                ) : (
                  <a
                    href={'https://www.shopify.com/editions/' + slug}
                    target="_blank"
                    rel="noreferrer"
                    key={slug}
                  >
                    {content}
                  </a>
                )
              })}
              <a href="https://www.shopify.com/editions" target="_blank" rel="noreferrer">
                View all Editions <ArrowUpRight size={15} />
              </a>
            </div>
          )}
        </div>
        <div className="search-wrap">
          <button className="search-trigger" onClick={() => set('search')}>
            Search <Search size={14} />
          </button>
          {mode === 'search' && (
            <div className="search-box">
              <div className="query">
                <input
                  ref={field}
                  value={query}
                  aria-label="Search updates"
                  onChange={(e) => {
                    search(e.target.value)
                    select(0)
                  }}
                  onKeyDown={(e) => {
                    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
                      e.preventDefault()
                      const next = Math.max(
                        0,
                        Math.min(matched.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)),
                      )
                      select(next)
                      document.querySelectorAll('.results button')[next]?.scrollIntoView({ block: 'nearest' })
                    }
                    if (e.key === 'Enter' && matched[index]) visit(matched[index].card.id)
                  }}
                />
                {query && (
                  <button
                    onClick={() => {
                      search('')
                      select(0)
                      field.current?.focus()
                    }}
                  >
                    Clear
                  </button>
                )}
                <button
                  className="submit"
                  aria-label="Jump to match"
                  onClick={() => matched[index] && visit(matched[index].card.id)}
                >
                  <Search size={16} />
                </button>
                <button className="mobile-only" aria-label="Dismiss" onClick={close}>
                  <X />
                </button>
              </div>
              {q && (
                <div className="results">
                  {matched.map(({ card, area }, i) => (
                    <button
                      key={card.id}
                      className={i === index ? 'current' : ''}
                      onMouseMove={() => select(i)}
                      onClick={() => visit(card.id)}
                    >
                      <i style={{ background: area.color }} />
                      {card.title}
                      <small>{area.title}</small>
                    </button>
                  ))}
                  {!matched.length && <p>No matching updates</p>}
                </div>
              )}
            </div>
          )}
        </div>
        <span className="spacer" />
        <a className="source" href="https://www.shopify.com/" target="_blank" rel="noreferrer">
          Shopify.com
        </a>
        <a className="start" href="https://www.shopify.com/free-trial" target="_blank" rel="noreferrer">
          Start for free
        </a>
        <button className="mobile-only" aria-label="Menu" onClick={() => (mode ? close() : set('menu'))}>
          {mode ? <X /> : <Equal size={30} />}
        </button>
        {mode === 'menu' && (
          <div className="mobile-menu">
            <button onClick={() => set('search')}>
              Search <Search size={18} />
            </button>
            {areas.map((a, i) => (
              <button key={a.id} onClick={() => visit(a.id)}>
                {a.title}
                <small>{String(i + 1).padStart(2, '0')}</small>
              </button>
            ))}
            <button
              onClick={() => {
                close()
                toggle()
              }}
            >
              Expo Mode <Box size={19} />
            </button>
            <a href="https://www.shopify.com/editions" target="_blank" rel="noreferrer">
              All editions <ArrowUpRight size={18} />
            </a>
          </div>
        )}
      </header>
    </>
  )
}

function Inspect({ card, close, open }: { card: Card; close: () => void; open: (c: Card) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const index = catalogue.findIndex((x) => x.card === card)
  const { area } = catalogue[index]
  const step = (dir: number) => open(catalogue[(index + dir + catalogue.length) % catalogue.length].card)
  useLayoutEffect(() => {
    ref.current?.showModal()
    document.documentElement.classList.add('modal')
    return () => document.documentElement.classList.remove('modal')
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={card.title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
    >
      <div className="detail" style={{ '--color': area.color } as CSSProperties} data-area={area.id}>
        <div className="detail-nav">
          <span>
            {area.title} &nbsp; {area.cards.indexOf(card) + 1} / {area.cards.length}
          </span>
          <button aria-label="Previous" onClick={() => step(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next" onClick={() => step(1)}>
            <ChevronRight />
          </button>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="detail-body" key={card.id}>
          <Feature card={card} />
        </div>
      </div>
    </dialog>
  )
}

export function App() {
  const root = useRef<HTMLDivElement>(null)
  const controller = useRef<Scene | null>(null)
  const [detail, open] = useState<Card | null>(null)
  const [expo, setExpo] = useState(false)
  const go = (id: string) => controller.current?.go(id)
  const toggle = () => controller.current?.toggle()
  useLayoutEffect(() => {
    const scene = mountScene(root.current!, setExpo, open)
    controller.current = scene
    return () => scene.dispose()
  }, [])
  return (
    <div className="app" ref={root}>
      <div className="scroll-track" aria-hidden="true" />
      <div className="stage">
        <canvas className="space" aria-hidden="true" />
        <main>
          <Intro go={go} />
          <Chapters open={open} go={go} />
        </main>
        <canvas className="labels" aria-hidden="true" />
        <div className="map-targets" aria-label="Map sections">
          {areas.map((a) => (
            <button key={a.id} onClick={() => go(a.id)} aria-label={'Explore ' + a.title} />
          ))}
        </div>
        <nav className="rail" aria-label="Sections">
          {areas.map((a) => (
            <button key={a.id} onClick={() => go(a.id)}>
              {a.title}
              <i />
            </button>
          ))}
        </nav>
        <button
          className="switch"
          onClick={toggle}
          aria-label={expo ? 'Back' : 'Expo Mode'}
          title={expo ? 'Return to reading view' : 'Enter Expo Mode'}
        >
          {expo ? <Box size={22} strokeWidth={1.15} /> : <SquareChartGantt size={22} strokeWidth={1.3} />}
          <span>{expo ? 'Back' : 'Expo Mode'}</span>
        </button>
        <Header go={go} toggle={toggle} />
      </div>
      {detail && <Inspect card={detail} open={open} close={() => open(null)} />}
    </div>
  )
}
