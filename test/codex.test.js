import { describe, expect, test } from "vitest"

import { AGE_BANDS, CARDS } from "@/data/cards.js"
import { EVENTS } from "@/data/events.js"
import { codexPages, codexTotals, ENDINGS, turnPage } from "@/logic/codex.js"
import { effectsText } from "@/entities/codex.js"
import { emptySave } from "@/logic/memory.js"

const DATA = { cards: CARDS, events: EVENTS, bands: AGE_BANDS }

describe("codexPages", () => {
  test("lists every card, event and ending exactly once", () => {
    const pages = codexPages(emptySave(), DATA)
    const ids = pages.flatMap((page) => page.entries.map((e) => `${e.kind}:${e.id}`))
    expect(ids).toHaveLength(CARDS.length + EVENTS.length + ENDINGS.length)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test("pages run through the age bands, then events and endings", () => {
    const pages = codexPages(emptySave(), DATA)
    expect(pages.length).toBeGreaterThanOrEqual(AGE_BANDS.length + 1)
    expect(pages.at(-1).title).toMatch(/^Events & endings/)
    expect(pages[0].entries.every((e) => CARDS.find((c) => c.id === e.id).band === "young")).toBe(true)
  })

  test("a fresh save knows nothing", () => {
    expect(codexTotals(codexPages(emptySave(), DATA)).known).toBe(0)
  })

  test("known cards, events and endings are marked from the save", () => {
    const save = { ...emptySave(), known: ["party", "flu"], endings: ["old-age"] }
    const pages = codexPages(save, DATA)
    const all = pages.flatMap((page) => page.entries)
    expect(all.filter((e) => e.known).map((e) => e.id).sort()).toEqual(["flu", "old-age", "party"])
    expect(codexTotals(pages).known).toBe(3)
    expect(pages[0].known).toBe(1)
  })

  test("an event that shares an id with a card is only known as the one remembered", () => {
    // "promotion" and "grandkids" exist as both a card and an event id.
    const save = { ...emptySave(), known: ["promotion"] }
    const all = codexPages(save, DATA).flatMap((page) => page.entries)
    expect(all.filter((e) => e.id === "promotion").every((e) => e.known)).toBe(true)
  })

  test("tolerates an old save without endings", () => {
    const pages = codexPages({ known: [] }, DATA)
    expect(codexTotals(pages).known).toBe(0)
  })
})

describe("page splitting", () => {
  test("no page holds more than perPage entries, so nothing is hidden", () => {
    const pages = codexPages(emptySave(), DATA)
    expect(Math.max(...pages.map((page) => page.entries.length))).toBeLessThanOrEqual(16)
  })

  test("a long section splits into numbered pages, in order", () => {
    const cards = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, name: `C${i}`, band: "young" }))
    const pages = codexPages(emptySave(), { cards, events: [], endings: [], bands: [{ id: "young", min: 18, max: 29 }], perPage: 16 })
    expect(pages.map((page) => page.title)).toEqual(["Young adult  18–29 (1/2)", "Young adult  18–29 (2/2)"])
    expect(pages.map((page) => page.entries.length)).toEqual([16, 4])
    expect(pages[1].entries[0].id).toBe("c16")
  })
})

describe("turnPage", () => {
  test("wraps in both directions", () => {
    expect(turnPage(0, -1, 5)).toBe(4)
    expect(turnPage(4, 1, 5)).toBe(0)
    expect(turnPage(2, 1, 5)).toBe(3)
  })

  test("no pages means page 0", () => {
    expect(turnPage(3, 1, 0)).toBe(0)
  })
})

describe("effectsText", () => {
  test("uses the same labels as the cards", () => {
    expect(effectsText({ money: 260, health: -2 })).toBe("+260 $  -2 HP")
  })

  test("investment returns keep their percent sign", () => {
    expect(effectsText({ moneyPct: 6 })).toBe("+6% $")
  })

  test("connections read CON", () => {
    expect(effectsText({ connections: 3 })).toBe("+3 CON")
  })

  test("skips zeros and non-numbers", () => {
    expect(effectsText({ money: 0, partner: true, skill: 1 })).toBe("+1 SKL")
  })
})
