import type { Page } from 'playwright'

import { checkCollectionPagination } from '@/capture/checkCollectionPagination.js'
import { checkEmptyState } from '@/capture/checkEmptyState.js'
import { checkFiltering } from '@/capture/checkFiltering.js'
import { checkInteractionShift } from '@/capture/checkInteractionShift.js'
import { checkModalDismiss } from '@/capture/checkModalDismiss.js'
import { checkPagination } from '@/capture/checkPagination.js'
import { checkRowHover } from '@/capture/checkRowHover.js'
import { checkSorting } from '@/capture/checkSorting.js'
import { firstDataTable } from '@/capture/firstDataTable.js'
import { listOfTable } from '@/capture/listOfTable.js'
import { mainIsCovered } from '@/capture/mainIsCovered.js'
import type { RouteConfig } from '@/config/RouteConfig.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Uses the main table the way its reader would: searches it, searches for
 * nothing, pages it, then sorts it by each column. Runs after the screen is
 * measured, since all of it changes what it shows. A control that cannot be
 * operated at all (covered by a drawer, detached by a re-render) is skipped
 * rather than reported: the click rules already own that failure. So is a
 * main region a modal dialog covers. Search and empty results read every
 * table of a grouped list. A main region with no table is paged through
 * its repeated collection, a card grid or a list, instead. Before any of
 * it, every toggle group is pressed through to see the bar around it keep
 * its height. First of all, an open dialog is closed by its backdrop and by
 * Escape, and opened again with the route's clicks. The pointer rests once on
 * a row of a list that opens as a whole.
 */
export const exerciseScreen = async (
  page: Page,
  { main, click }: RouteConfig,
): Promise<BehaviourFailure[]> => {
  const failures: BehaviourFailure[] = await checkModalDismiss(
    page,
    click,
  ).catch(() => [])
  if (await mainIsCovered(page, main).catch(() => true)) return failures
  failures.push(...(await checkInteractionShift(page, main).catch(() => [])))
  failures.push(...(await checkRowHover(page, main).catch(() => [])))
  const table = await firstDataTable(page, main)
  if (!table) {
    failures.push(
      ...(await checkCollectionPagination(page, main).catch(() => [])),
    )
    return failures
  }
  const list = await listOfTable(page, main, table)
  failures.push(...(await checkFiltering(page, main, list).catch(() => [])))
  failures.push(...(await checkEmptyState(page, main, list).catch(() => [])))
  failures.push(...(await checkPagination(page, main, table).catch(() => [])))
  failures.push(...(await checkSorting(page, table).catch(() => [])))
  return failures
}
