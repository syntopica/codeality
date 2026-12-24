import type { Page } from 'playwright'

import { MODAL_READ } from '@/capture/MODAL_READ.js'
import type { ModalReading } from '@/capture/ModalReading.js'
import { OPEN_MODALS } from '@/capture/OPEN_MODALS.js'

/** The open modal dialog of the page and its backdrop point; null when none is open or it cannot be read. */
export const readModal = async (page: Page): Promise<ModalReading | null> =>
  (await page
    .evaluate(`(${MODAL_READ})(${OPEN_MODALS})`)
    .catch(() => null)) as ModalReading | null
