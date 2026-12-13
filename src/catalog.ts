import data from './edition.json'

export type Card = {
  id: string
  title: string
  body: string
  span: number
  variant: string
  group?: string
  links?: { text: string; url: string }[]
  action?: { title: string; url?: string; copyText?: string }
  image?: string
  imageSize?: number[]
  mobile?: string
  mobileSize?: number[]
  tags: string[]
  clip?: string
  portrait?: string
  motion?: string
  artboard?: string
  machine?: string
  bindings?: Record<string, string>
  strings?: Record<string, string>
}
export type Area = { id: string; title: string; color: string; cards: Card[] }
export const areas = data as Area[]
export const catalogue = areas.flatMap((area) => area.cards.map((card) => ({ area, card })))
export const media = (name: string) => '/media/' + name
export const reduced = window.matchMedia('(prefers-reduced-motion:reduce)')
export const small = window.matchMedia('(max-width:939px)')
export const num = (n: number) => String(n).padStart(2, '0')
export const brand = 'DopenD'
