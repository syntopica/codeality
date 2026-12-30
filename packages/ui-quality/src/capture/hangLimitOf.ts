import type { AxeConfig } from '@/config/AxeConfig.js'

/**
 * How long a page may answer nothing before it counts as hung. The audit keeps
 * the page busy too, so its own timeout ends first and is reported as such.
 */
export const hangLimitOf = (axe: AxeConfig): number => axe.timeoutMs + 5000
