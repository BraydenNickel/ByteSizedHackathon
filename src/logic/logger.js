import { DEV_LOG_CONFIG } from "../data/dev-logging.js"

const LEVELS = ["error", "warn", "info", "debug"]
const entries = []
let cursor = 0
let count = 0
let context = { lifeNumber: null, age: null }
let mode = "normal"
let initialized = false
let capturedLife = null
let capturedTrace = []
let lastTrace = []
const sessionId = makeSessionId()

export function initializeLogger() {
  if (!DEV_LOG_CONFIG.enabled || initialized) return
  initialized = true
  if (typeof window !== "undefined") {
    window.exportGameLogs = exportLogBuffer
    window.exportGameTrace = () => exportLogBuffer("again-life-trace.jsonl", lastTrace)
    window.setGameLogCategory = (category, enabled) => setCategory(category, enabled)
    window.setGameLogMode = setLoggerMode
    window.addEventListener("error", (event) => {
      log("error", "errors", "Uncaught error", errorData(event.error ?? event.message))
    })
    window.addEventListener("unhandledrejection", (event) => {
      log("error", "errors", "Unhandled promise rejection", errorData(event.reason))
    })
  }
}

export function setLogContext(next = {}) {
  context = {
    lifeNumber: next.lifeNumber ?? context.lifeNumber,
    age: next.age ?? context.age,
  }
}

export function log(level, category, message, data = {}) {
  if (!DEV_LOG_CONFIG.enabled || !LEVELS.includes(level)) return null
  if (DEV_LOG_CONFIG.categories[category] === false) return null
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    category,
    message,
    data: data && typeof data === "object" ? data : { value: data },
    sessionId,
    lifeNumber: context.lifeNumber,
    age: context.age,
  }
  entries[cursor] = entry
  cursor = (cursor + 1) % DEV_LOG_CONFIG.maxEntries
  count = Math.min(count + 1, DEV_LOG_CONFIG.maxEntries)
  if (capturedLife != null && context.lifeNumber === capturedLife) capturedTrace.push(entry)
  if (mode !== "quiet" || level === "error" || category === "summary") {
    const method = level === "debug" ? "debug" : level
    console[method]?.(`[${entry.timestamp}] [${level.toUpperCase()}] [${category}] ${message}`, entry.data)
  }
  return entry
}

export function setCategory(category, enabled) {
  if (!(category in DEV_LOG_CONFIG.categories)) return false
  DEV_LOG_CONFIG.categories[category] = Boolean(enabled)
  log("info", "logger", `Category ${category} ${enabled ? "enabled" : "disabled"}`)
  return true
}

export function setLoggerMode(nextMode) { mode = nextMode === "quiet" ? "quiet" : "normal" }

export function getLogEntries(limit = count) {
  const ordered = count < DEV_LOG_CONFIG.maxEntries
    ? entries.slice(0, count)
    : [...entries.slice(cursor), ...entries.slice(0, cursor)]
  return ordered.slice(-Math.max(0, limit))
}

export function beginTrace(lifeNumber) {
  capturedLife = lifeNumber
  capturedTrace = []
}

export function endTrace() {
  const trace = capturedTrace
  lastTrace = trace
  capturedLife = null
  capturedTrace = []
  return trace
}

export function exportLogBuffer(filename = "again-dev-log.jsonl", selected = getLogEntries()) {
  const jsonl = selected.map((entry) => JSON.stringify(entry)).join("\n")
  if (typeof document === "undefined" || typeof Blob === "undefined") return jsonl
  const url = URL.createObjectURL(new Blob([jsonl], { type: "application/x-ndjson" }))
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
  return jsonl
}

export function getSessionId() { return sessionId }

function errorData(error) {
  return {
    name: error?.name ?? "Error",
    message: error?.message ?? String(error),
    stack: error?.stack ?? null,
    recentEntries: getLogEntries(DEV_LOG_CONFIG.recentErrorEntries),
  }
}

function makeSessionId() {
  try { return crypto.randomUUID() } catch { return `session-${Date.now().toString(36)}` }
}

initializeLogger()
