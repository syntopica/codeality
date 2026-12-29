import type { Page } from 'playwright'

import { screenshotPage } from '@/capture/screenshotPage.js'
import { holdsState } from '@/config/holdsState.js'
import type { RouteConfig } from '@/config/RouteConfig.js'
import type { Screen } from '@/model/Screen.js'

/** A screen put in a state by hand keeps that state in its screenshot. */
export const screenshotScreen = async (
  page: Page,
  screensDir: string,
  route: RouteConfig,
  screen: Screen,
): Promise<string> => {
  const keep =
    holdsState(route) ||
    screen.selection !== undefined ||
    screen.stress !== undefined
  return screenshotPage(page, screensDir, screen, keep)
}
