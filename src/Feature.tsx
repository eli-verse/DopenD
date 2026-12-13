import { useState, useEffect, useRef, type ReactNode, type CSSProperties } from 'react'
import { media, reduced, small, type Card } from './catalog'
import type { Rive, FontAsset, ImageAsset } from '@rive-app/canvas'
import wasm from '@rive-app/canvas/rive.wasm?url'

function Artwork({ card: c }: { card: Card }) {
  const wrapper = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [mobile, setMobile] = useState(small.matches)
  const [loaded, setLoaded] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!c.motion && !c.clip && !c.portrait) return
    const target = wrapper.current!
    const observer = new IntersectionObserver(
      (entries) => setPlaying(entries[0].isIntersecting && !reduced.matches),
      { rootMargin: '150px' },
    )
    observer.observe(target)
    const resize = () => setMobile(small.matches)
    small.addEventListener('change', resize)
    return () => {
      observer.disconnect()
      small.removeEventListener('change', resize)
    }
  }, [c])

  useEffect(() => {
    setLoaded(false)
    if (!playing || !c.motion || mobile) return
    let instance: Rive | undefined,
      disposed = false
    const target = canvas.current!
    const pending: Promise<void>[] = []
    const resize = () => {
      // Layout dimensions are unprojected. Using the projected bounding box
      // would squash the animation twice while the camera is tilted.
      target.width = target.clientWidth * 1.5
      target.height = target.clientHeight * 1.5
      instance?.resizeToCanvas()
    }
    const sizes = new ResizeObserver(resize)
    import('@rive-app/canvas')
      .then(({ RuntimeLoader, Rive, Layout, Fit, decodeImage, decodeFont }) => {
        if (disposed) return
        RuntimeLoader.setWasmUrl(wasm)
        RuntimeLoader.setWasmFallbackUrl(null)
        resize()
        instance = new Rive({
          src: media(c.motion!),
          canvas: target,
          artboard: c.artboard,
          stateMachine: c.machine,
          autoplay: false,
          autoBind: false,
          layout: new Layout({ fit: Fit.Contain }),
          assetLoader(asset) {
            const key = asset.name
              .toLowerCase()
              .replace(/\s+/g, '-')
              .replace(/\.\w+$/, '')
            const file = c.bindings?.[key]
            if (!file) return false
            const font = asset.isFont
            pending.push(
              fetch(media(file))
                .then((r) => r.arrayBuffer())
                .then(async (bytes) => {
                  if (disposed) return
                  if (font) {
                    const result = await decodeFont(new Uint8Array(bytes))
                    try {
                      if (!disposed) (asset as FontAsset).setFont(result)
                    } finally {
                      result.unref()
                    }
                  } else {
                    const result = await decodeImage(new Uint8Array(bytes))
                    try {
                      if (!disposed) (asset as ImageAsset).setRenderImage(result)
                    } finally {
                      result.unref()
                    }
                  }
                })
                .catch(() => {
                  if (!disposed) setLoaded(false)
                }),
            )
            return true
          },
          onLoad: async () => {
            await Promise.all(pending)
            if (disposed || !instance) return
            const model = instance.viewModelByName('ViewModel1')?.defaultInstance()
            if (model) instance.bindViewModelInstance(model)
            for (const [key, val] of Object.entries(c.strings || {})) {
              const attr = model?.string(key)
              if (attr) attr.value = val
            }
            sizes.observe(target)
            resize()
            instance.play()
            requestAnimationFrame(() => {
              if (!disposed) setLoaded(true)
            })
          },
        })
      })
      .catch(() => setLoaded(false))
    return () => {
      disposed = true
      sizes.disconnect()
      instance?.cleanup()
    }
  }, [c, playing, mobile])
  const film = mobile ? c.portrait : c.clip
  return (
    <div
      className="artwork"
      ref={wrapper}
      style={
        {
          '--art-ratio': c.imageSize![0] / c.imageSize![1],
          '--mobile-ratio': c.mobileSize && c.mobileSize[0] / c.mobileSize[1],
        } as CSSProperties
      }
    >
      <picture style={{ opacity: playing && loaded ? 0 : 1 }}>
        {c.mobile && (
          <source
            media="(max-width:939px)"
            width={c.mobileSize![0]}
            height={c.mobileSize![1]}
            srcSet={media(c.mobile)}
          />
        )}
        <img
          loading="lazy"
          decoding="async"
          width={c.imageSize![0]}
          height={c.imageSize![1]}
          src={media(c.image!)}
          alt={c.title}
        />
      </picture>
      {playing && film && (
        <video
          src={media(film)}
          autoPlay
          muted
          playsInline
          loop
          onPlaying={() => setLoaded(true)}
          aria-hidden="true"
        />
      )}
      {playing && !mobile && c.motion && (
        <canvas ref={canvas} aria-hidden="true" style={{ opacity: +loaded }} />
      )}
    </div>
  )
}

function Copy({ value, children }: { value: string; children: ReactNode }) {
  const [done, set] = useState(false)
  return (
    <button
      className="action"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          set(true)
          setTimeout(() => set(false), 1800)
        } catch {
          window.prompt('Copy prompt', value)
        }
      }}
    >
      {done ? 'Copied' : children}
    </button>
  )
}

function Text({ card }: { card: Card }) {
  const out: ReactNode[] = []
  let rest = card.body
  for (const { text, url } of card.links || []) {
    const index = rest.indexOf(text)
    if (index < 0 || !url.startsWith('https://')) continue
    out.push(
      rest.slice(0, index),
      <a key={out.length} href={url} target="_blank" rel="noreferrer">
        {text}
      </a>,
    )
    rest = rest.slice(index + text.length)
  }
  return (
    <>
      {out}
      {rest}
    </>
  )
}

export function Feature({ card, open }: { card: Card; open?: (c: Card) => void }) {
  const { variant, action } = card
  const terse = !!open && variant === 'text'
  return (
    <article
      className={'item ' + variant + (open ? ' selectable' : '')}
      data-card={open ? card.id : undefined}
      style={{ gridColumn: 'span ' + card.span }}
      aria-label={card.title}
      onClick={(e) => {
        if (!(e.target as Element).closest('a,button')) open?.(card)
      }}
    >
      <div className="copy">
        {!terse && <h3>{card.title}</h3>}
        <p>
          <Text card={card} />
        </p>
        {action &&
          (action.copyText ? (
            <Copy value={action.copyText}>{action.title}</Copy>
          ) : (
            <a className="action" href={action.url} target="_blank" rel="noreferrer">
              {action.title}
            </a>
          ))}
      </div>
      {open && (
        <button className="open-card" aria-label={'Inspect ' + card.title} onClick={() => open(card)} />
      )}
      {card.image && <Artwork card={card} />}
      {open && !terse && <div className="wall" aria-hidden="true" />}
    </article>
  )
}
