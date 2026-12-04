// Sound: plays a synthesized cue for each game event in EVENT_SOUNDS. M mutes.
// The AudioContext is created on the first cue, which always follows a click,
// so browsers' autoplay rules are satisfied. Without WebAudio (tests) it is silent.
import { EVENT_SOUNDS, SOUNDS } from "@/data/sounds.js"

let audio = null

function context() {
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext
  if (!AudioContext) return null
  try {
    audio ??= new AudioContext()
    if (typeof audio.createOscillator !== "function") return null // jsdom's stub
    if (audio.state === "suspended") audio.resume()
    return audio
  } catch {
    return null // audio is a nice-to-have; never let it break the game
  }
}

export function playCue(name) {
  const notes = SOUNDS[name]
  const ctx = notes && context()
  if (!ctx) return
  const now = ctx.currentTime
  for (const { f, t, d, wave = "sine", gain = 0.1, slide } of notes) {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = wave
    osc.frequency.setValueAtTime(f, now + t)
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, now + t + d)
    amp.gain.setValueAtTime(0.0001, now + t)
    amp.gain.exponentialRampToValueAtTime(gain, now + t + 0.01)
    amp.gain.exponentialRampToValueAtTime(0.0001, now + t + d)
    osc.connect(amp).connect(ctx.destination)
    osc.start(now + t)
    osc.stop(now + t + d + 0.02)
  }
}

function cue(name) {
  return (entity) => {
    if (entity.muted) return
    entity.played = [...entity.played, name].slice(-8)
    playCue(name)
  }
}

export const Sound = {
  ...Object.fromEntries(Object.entries(EVENT_SOUNDS).map(([event, name]) => [event, cue(name)])),

  keyboardKeyDown(entity, code, api) {
    if (code !== "KeyM") return
    entity.muted = !entity.muted
    api.notify("toast", { text: entity.muted ? "Sound off  (M)" : "Sound on  (M)", color: "#a99fc4" })
  },
}

export function createSound() {
  return { type: "Sound", muted: false, played: [] }
}
