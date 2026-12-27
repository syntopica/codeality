import { describe, expect, it } from 'vitest'

import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import { pageWidthDriftFinding } from '@/check/pageWidthDriftFinding.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const capture = (
  route: string,
  width: number,
  maxWidth: number | null,
): CapturedScreen => ({
  route: { ...ruleContext().route, path: route },
  snapshot: snapshotOf([elementBox({ id: 0, isMain: true, width, maxWidth })], {
    screen: {
      route,
      viewport: { width: 1440, height: 900 },
      colorScheme: 'light',
    },
  }),
})

describe('pageWidthDriftFinding', () => {
  const enabled = ['page-width-drift']
  const drifting = [capture('/a', 720, 720), capture('/b', 960, 960)]

  it('names each width with a route that uses it', () => {
    expect(pageWidthDriftFinding(drifting, enabled)?.message).toContain(
      '960px on /b, 720px on /a',
    )
  })
  it('accepts one width, and a page that fills the window', () => {
    expect(
      pageWidthDriftFinding(
        [
          capture('/a', 960, 960),
          capture('/b', 960, 960),
          capture('/c', 1440, null),
        ],
        enabled,
      ),
    ).toBeNull()
  })
  it('is off by default', () => {
    expect(pageWidthDriftFinding(drifting, [])).toBeNull()
  })
})
