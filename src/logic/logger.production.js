// Vite aliases this module only for production builds, removing dev logging code.
export const initializeLogger = () => {}
export const setLogContext = () => {}
export const log = () => null
export const setCategory = () => false
export const setLoggerMode = () => {}
export const getLogEntries = () => []
export const beginTrace = () => {}
export const endTrace = () => []
export const exportLogBuffer = () => ""
export const getSessionId = () => "production-logging-disabled"
