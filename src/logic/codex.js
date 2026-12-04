// Memory codex: every card, event and ending, split into pages, each known or ???.
// Pure: takes data and a save, returns plain objects for the codex entity to draw.

export const ENDINGS = [
  { id: "old-age", name: "A Long Life", text: "You passed peacefully of old age." },
  { id: "millionaire", name: "Made a Fortune", text: "You made your first million.", win: true },
  { id: "well-connected", name: "Well Connected", text: "Your people would cross town for you.", win: true },
  { id: "centenarian", name: "Centenarian", text: "You lived to see 100.", win: true },
  { id: "health-crisis", name: "Body Gave Out", text: "Your body gave out." },
  { id: "early-death", name: "Cut Short", text: "Your life ended unexpectedly." },
]

const BAND_TITLES = { young: "Young adult", adult: "Adult", midlife: "Midlife", elder: "Elder" }

// perPage: how many entries a page can show. A longer section is split into
// several pages titled "Adult 30–44 (1/2)", so no entry is ever hidden.
export function codexPages(save, { cards, events, bands, endings = ENDINGS, perPage = 16 }) {
  const known = new Set(save.known ?? [])
  const seenEndings = new Set(save.endings ?? [])
  const entry = (item, kind, isKnown) => ({
    id: item.id,
    kind,
    name: item.name,
    place: item.place ?? null,
    effects: item.effects ?? {},
    text: item.text ?? "",
    known: isKnown,
  })

  const cardPages = bands.map((band) => {
    const entries = cards.filter((card) => card.band === band.id).map((card) => entry(card, "card", known.has(card.id)))
    const max = band.max >= 100 ? "+" : `–${band.max}`
    return { title: `${BAND_TITLES[band.id] ?? band.id}  ${band.min}${max}`, entries }
  })
  const eventPage = {
    title: "Events & endings",
    entries: [
      ...events.map((event) => entry(event, "event", known.has(event.id))),
      ...endings.map((ending) => entry(ending, "ending", seenEndings.has(ending.id))),
    ],
  }

  return [...cardPages, eventPage]
    .flatMap((page) => split(page, perPage))
    .map((page) => ({ ...page, known: page.entries.filter((e) => e.known).length }))
}

function split(page, perPage) {
  const parts = Math.ceil(page.entries.length / perPage)
  return Array.from({ length: parts }, (_, i) => ({
    title: parts > 1 ? `${page.title} (${i + 1}/${parts})` : page.title,
    entries: page.entries.slice(i * perPage, (i + 1) * perPage),
  }))
}

export function codexTotals(pages) {
  const all = pages.flatMap((page) => page.entries)
  return { known: all.filter((e) => e.known).length, total: all.length }
}

export function turnPage(page, delta, count) {
  if (!count) return 0
  return (((page + delta) % count) + count) % count
}
