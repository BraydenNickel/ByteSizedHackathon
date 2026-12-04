// Touch → click bridge for phones and tablets.
// The renderer calls preventDefault() on touchstart, so the browser never turns a tap
// into a "click" and every mouseClick handler stays silent on touch screens. This
// re-sends the end of a one-finger tap as mouseMove + mouseClick at the same spot.

export const Tap = {
  touchEnd(entity, { index, position }, api) {
    if (index !== 0) return
    api.notify("mouseMove", position)
    api.notify("mouseClick", position)
  },
}

export function createTap() {
  return { type: "Tap" }
}
