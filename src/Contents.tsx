import { Fragment, type CSSProperties } from 'react'
import { ChevronDown, ArrowUp } from 'lucide-react'
import { areas, num, type Card, type Area } from './catalog'
import { Feature } from './Feature'

export function Intro({ go }: { go: (id: string) => void }) {
  return (
    <section className="zone intro" data-zone="home">
      <div className="mast">
        <div className="vertical">
          <div className="subtitle">Everything new for non-linear growth</div>
          <h1>
            Exponential
            {Array.from({ length: 23 }, (_, i) => (
              <span
                aria-hidden="true"
                data-lettering="Exponential"
                key={i}
                style={{ transform: 'translateZ(calc(var(--lift) * ' + -0.05 * (i + 1) + '))' }}
              ></span>
            ))}
          </h1>
        </div>
        <div className="index">
          <nav aria-label="Contents">
            {areas.map((a, i) => (
              <button key={a.id} onClick={() => go(a.id)}>
                {a.title}
                <span style={{ paddingRight: Math.pow(i / 10, 4) * 50 + '%' }}>{num(i + 1)}</span>
              </button>
            ))}
          </nav>
          <button className="stat" onClick={() => go('agentic')}>
            <span>1B+ products in our catalog can get discovered across AI channels</span>
            <div className="demo camera">
              <small>Data</small>
              <img alt="Instant camera" src="/media/camera.png" />
              <small>AI Chats</small>
            </div>
          </button>
          <button className="stat" onClick={() => go('shop')}>
            <span>400M+ shoppers with Shop Pay accounts*</span>
            <div className="demo">
              <img alt="Plaza" src="/media/room.jpg" />
            </div>
          </button>
          <button className="stat" onClick={() => go('payments')}>
            <span>Shopify Payments prevents 12K+ high-risk payments each minute</span>
            <div className="demo">
              <img alt="Transaction streams" src="/media/flow.jpg" />
            </div>
          </button>
        </div>
        <div className="graph" role="group" aria-label="Platform map" />
      </div>
      <button className="scroll-cue" onClick={() => go('agentic')} aria-label="Explore sections">
        {[0, 1, 2].map((n) => (
          <ChevronDown key={n} size={48} strokeWidth={1.1} />
        ))}
      </button>
    </section>
  )
}

function groups(area: Area) {
  const result: Card[][] = []
  for (const c of area.cards) {
    const group = result.at(-1)
    if (!group || c.group || (group[0].variant === 'text') !== (c.variant === 'text')) result.push([c])
    else group.push(c)
  }
  return result
}

export function Chapters({ open, go }: { open: (card: Card) => void; go: (id: string) => void }) {
  return (
    <>
      {areas.map((a) => (
        <section
          key={a.id}
          className="zone chapter"
          aria-label={a.title}
          data-zone={a.id}
          style={{ '--color': a.color } as CSSProperties}
        >
          <div className="inside">
            <h2>{a.title}</h2>
            <div className="blocks">
              {groups(a).map((cards, i) => (
                <Fragment key={i}>
                  <div className={'batch ' + (cards[0].variant === 'text' ? 'notes' : '')}>
                    {cards[0].group && <h4>{cards[0].group}</h4>}
                    {cards.map((card) => (
                      <Feature card={card} open={open} key={card.id} />
                    ))}
                  </div>
                </Fragment>
              ))}
            </div>
          </div>
        </section>
      ))}
      <footer className="zone exit" data-zone="end">
        <div className="return-panel">
          <div>
            11 / 11<span>Developer</span>
          </div>
          <div>
            Updates<span>222</span>
          </div>
          <button onClick={() => go('home')}>
            Back to map <ArrowUp size={18} />
          </button>
          <div>
            Edition<span>Fall ’26</span>
          </div>
          <div>
            Sections<span>11</span>
          </div>
        </div>
        <div className="credits">
          *Based on the number of Shop Pay accounts as of September 30, 2026.
          <br />
          DopenD Editions · Local study of{' '}
          <a href="https://www.shopify.com/editions/fall2026?expo-mode" target="_blank" rel="noreferrer">
            Shopify Editions
          </a>
        </div>
      </footer>
    </>
  )
}
