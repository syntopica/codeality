import { z } from 'zod'

import type { BrowserFailure } from './BrowserFailure'
import { browserFailureLimits } from './browserFailureLimits'
import { routeTemplateOf } from './routeTemplateOf'

/**
 * Body of `POST /api/browser-error`. Anyone can post here, so every text must
 * have the exact shape the browser sends: nothing else reaches the report.
 */
export const browserFailureSchema: z.ZodType<BrowserFailure> = z.strictObject({
  type: z.string().regex(/^[a-z][a-z0-9]{0,59}$/i),
  route: z
    .string()
    .max(255)
    .startsWith('/')
    .refine((route) => route === routeTemplateOf(route)),
  frames: z
    .array(
      z.strictObject({
        file: z
          .string()
          .max(200)
          .regex(/^_next\/static\/[\w.~%/-]+$/),
        line: z.int().nonnegative(),
        column: z.int().nonnegative(),
      }),
    )
    .min(1)
    .max(browserFailureLimits.frames),
})
