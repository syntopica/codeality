import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import type { UiQualityConfig } from '@/config/UiQualityConfig.js'

/** What every screen request of a run takes from its configuration. */
export const requestOptionsOf = ({
  stress,
  enable,
  rules,
  axe,
}: UiQualityConfig): Pick<
  ScreenRequest,
  'stress' | 'collectActions' | 'slowRequestMs' | 'axe'
> => ({
  stress,
  collectActions: enable.includes('phone-action-missing'),
  slowRequestMs: rules.slowRequest.maxMs,
  axe,
})
