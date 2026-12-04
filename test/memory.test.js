import { describe, expect, test } from "vitest"

import {
  emptySave,
  isKnown,
  loadSave,
  remember,
  SAVE_KEY,
  writeSave,
} from "@/logic/memory.js"

function fakeStorage(initial = {}) {
  const data = { ...initial }
  return {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = String(value)
    },
  }
}

describe("loadSave", () => {
  test("missing save starts fresh", () => {
    expect(loadSave(fakeStorage())).toEqual(emptySave())
  })

  test("corrupt save starts fresh instead of crashing", () => {
    expect(loadSave(fakeStorage({ [SAVE_KEY]: "{not json" }))).toEqual(
      emptySave(),
    )
    expect(loadSave(fakeStorage({ [SAVE_KEY]: '{"known":5}' }))).toEqual(
      emptySave(),
    )
  })

  test("no storage at all starts fresh", () => {
    expect(loadSave(undefined)).toEqual(emptySave())
  })

  test("round-trips through writeSave", () => {
    const storage = fakeStorage()
    const save = { known: ["gym"], bestScore: 120, lives: 2 }
    writeSave(storage, save)
    expect(loadSave(storage)).toMatchObject(save)
  })
})

describe("remember", () => {
  test("a new id is learned once", () => {
    const first = remember(emptySave(), "gym")
    expect(first.isNew).toBe(true)
    expect(isKnown(first.save, "gym")).toBe(true)

    const second = remember(first.save, "gym")
    expect(second.isNew).toBe(false)
    expect(second.save.known).toEqual(["gym"])
  })
})
