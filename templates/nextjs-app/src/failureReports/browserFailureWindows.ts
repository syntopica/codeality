import type { RateWindow } from './RateWindow'

/**
 * How many browser reports each address has sent.
 * shortcut: counted in this process's memory, so each instance has its own
 * quota; move it to a shared store when many instances run at once.
 */
export const browserFailureWindows = new Map<string, RateWindow>()
