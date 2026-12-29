import { actionsBehindMenusOf } from '@/capture/actionsBehindMenusOf.js'
import type { ActionsReading } from '@/capture/ActionsReading.js'
import { arrangeScreen } from '@/capture/arrangeScreen.js'
import { failWrites } from '@/capture/failWrites.js'
import { interactWithRoute } from '@/capture/interactWithRoute.js'
import { openRouteFresh } from '@/capture/openRouteFresh.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'

/**
 * The actions this state of the route offers, menus included, read on a fresh
 * load with every write failing; absent when the run does not compare them.
 */
export const reachableActionsOf = async ({
  page,
  route,
  screen,
  collectActions,
  ...request
}: ScreenRequest): Promise<ActionsReading> => {
  if (!collectActions || screen.stress) return {}
  await openRouteFresh(page, route, request)
  await interactWithRoute(page, route, screen)
  await arrangeScreen(page, route.main, screen, request.hold)
  const failure = await failWrites(page.context())
  try {
    return { actions: await actionsBehindMenusOf(page) }
  } finally {
    await failure.stop()
  }
}
