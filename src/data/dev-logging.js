// Single place for development logging, validation, timing, and replay settings.
export const DEV_LOG_CONFIG = {
  enabled: import.meta.env?.DEV ?? true,
  maxEntries: 500,
  recentErrorEntries: 50,
  performanceWarnMs: 12,
  seedOverride: null, // number or string; reuse it to replay a life exactly
  traceLifeNumber: null, // set one life number to retain its complete in-memory trace
  productionLevels: ["error"],
  categories: {
    logger: true,
    duration: true,
    draw: true,
    flags: true,
    statLinks: true,
    legacy: true,
    ambitions: true,
    backgrounds: true,
    journal: true,
    choiceResolution: true,
    statChanges: true,
    randomEvents: true,
    death: true,
    skills: true,
    hiddenEffects: true,
    saveLoad: true,
    sceneFlow: true,
    performance: true,
    errors: true,
    validation: true,
    summary: true,
    harness: true,
  },
}
