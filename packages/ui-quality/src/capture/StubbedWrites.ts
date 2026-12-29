import type { InjectedFailure } from '@/capture/InjectedFailure.js'

/** Writes answered in the browser, and what each carried: its address and body. */
export type StubbedWrites = InjectedFailure & { sent: () => string[] }
