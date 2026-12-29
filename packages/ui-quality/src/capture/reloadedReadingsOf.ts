import { reachableActionsOf } from '@/capture/reachableActionsOf.js'
import { sampleFiguresOf } from '@/capture/sampleFiguresOf.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'

/** The readings that load the route again, so they are taken last. */
export const reloadedReadingsOf = async (
  asked: ScreenRequest,
): Promise<Partial<PageSnapshot>> => ({
  ...(await reachableActionsOf(asked)),
  ...(await sampleFiguresOf(asked)),
})
