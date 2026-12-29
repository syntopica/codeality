import type { InjectedFailure } from '@/capture/InjectedFailure.js'

/** Writes failing for one page and the windows it opens meanwhile. */
export type PageWriteFailure = InjectedFailure & { openedWindow: () => boolean }
