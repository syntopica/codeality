import type { Page } from 'playwright'

import type { RouteRequest } from '@/capture/RouteRequest.js'
import type { WriteBlock } from '@/capture/WriteBlock.js'
import type { AxeConfig } from '@/config/AxeConfig.js'
import type { RouteConfig } from '@/config/RouteConfig.js'
import type { Screen } from '@/model/Screen.js'

/** One route to load in an open page and measure. */
export type ScreenRequest = RouteRequest & {
  page: Page
  route: RouteConfig
  screen: Screen
  screensDir: string
  probe: string
  /** Whether to sort and search the screen after measuring it. */
  exercise: boolean
  /** Whether to capture the route again with extreme values in its rows. */
  stress?: boolean | undefined
  /** Whether to list the actions of each state, menus opened. */
  collectActions?: boolean | undefined
  /** Routes whose shared parts are read for comparison. */
  siblingRoutes?: string[] | undefined
  /** The opt-in rules whose checks press something that writes. */
  disruptiveRules?: string[] | undefined
  /** Data requests slower than this are timed a second time. */
  slowRequestMs: number
  /** What axe leaves out and how long it may take. */
  axe: AxeConfig
  /** Set for a screen with rows ticked. */
  hold?: WriteBlock | undefined
}
