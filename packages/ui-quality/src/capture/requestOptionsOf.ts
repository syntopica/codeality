import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import type { UiQualityConfig } from '@/config/UiQualityConfig.js'

/** What every screen request of a run takes from its configuration. */
export const requestOptionsOf = ({
  stress,
  enable,
  rules,
  axe,
  siblings = [],
}: UiQualityConfig): Pick<
  ScreenRequest,
  'stress' | 'collectActions' | 'siblingRoutes' | 'slowRequestMs' | 'axe'
> => ({
  stress,
  siblingRoutes: siblings.flat(),
  collectActions: enable.includes('phone-action-missing'),
  slowRequestMs: rules.slowRequest.maxMs,
  axe,
})
