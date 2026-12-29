import { screenPartsOf } from '@/capture/screenPartsOf.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'

/** The parts to compare with sibling routes, read only off a route at rest. */
export const sharedPartsOf = async ({
  page,
  route,
  screen,
  siblingRoutes,
}: ScreenRequest): Promise<Pick<PageSnapshot, 'parts'>> => {
  const atRest = !screen.disclosure && !screen.selection && !screen.stress
  if (!atRest || !siblingRoutes?.includes(route.path)) return {}
  return { parts: await screenPartsOf(page, route.main) }
}
