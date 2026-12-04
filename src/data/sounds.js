// Sound cues, synthesized with WebAudio (no audio files to load).
// Each cue is a list of notes: { f: Hz, t: start seconds, d: duration, wave?, gain?, slide? }
// slide: target frequency the note glides to over its duration.

export const SOUNDS = {
  pick: [{ f: 660, t: 0, d: 0.07, wave: "square", gain: 0.08 }],
  memory: [
    { f: 784, t: 0, d: 0.1, wave: "triangle" },
    { f: 988, t: 0.07, d: 0.1, wave: "triangle" },
    { f: 1319, t: 0.14, d: 0.22, wave: "triangle" },
  ],
  achievement: [
    { f: 523, t: 0, d: 0.12, wave: "square", gain: 0.07 },
    { f: 659, t: 0.1, d: 0.12, wave: "square", gain: 0.07 },
    { f: 784, t: 0.2, d: 0.12, wave: "square", gain: 0.07 },
    { f: 1047, t: 0.3, d: 0.3, wave: "square", gain: 0.07 },
  ],
  turn: [{ f: 330, t: 0, d: 0.12, wave: "sine", gain: 0.1 }],
  born: [{ f: 262, t: 0, d: 0.6, wave: "sine", slide: 523, gain: 0.14 }],
  die: [
    { f: 392, t: 0, d: 0.35, wave: "triangle", slide: 330 },
    { f: 330, t: 0.3, d: 0.35, wave: "triangle", slide: 262 },
    { f: 262, t: 0.6, d: 0.9, wave: "triangle", slide: 131 },
  ],
  reincarnate: [
    { f: 523, t: 0, d: 0.5, wave: "sine", gain: 0.08 },
    { f: 659, t: 0.12, d: 0.5, wave: "sine", gain: 0.08 },
    { f: 988, t: 0.24, d: 0.9, wave: "sine", gain: 0.08 },
  ],
  page: [{ f: 1200, t: 0, d: 0.04, wave: "triangle", gain: 0.05 }],
}

// Game event → cue. Payloads are ignored.
export const EVENT_SOUNDS = {
  cardChosen: "pick",
  memoryLearned: "memory",
  achievement: "achievement",
  turnEnded: "turn",
  lifeStart: "born",
  personDie: "die",
  reincarnate: "reincarnate",
  codexOpen: "page",
}
