import type { AxeViolation } from '@/model/AxeViolation.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'
import type { FailurePlace } from '@/model/FailurePlace.js'
import type { FocusStop } from '@/model/FocusStop.js'
import type { HeadlineFigure } from '@/model/HeadlineFigure.js'
import type { InputIcon } from '@/model/InputIcon.js'
import type { InteractionFailure } from '@/model/InteractionFailure.js'
import type { MotionRecord } from '@/model/MotionRecord.js'
import type { ProbeResult } from '@/model/ProbeResult.js'
import type { RequestTiming } from '@/model/RequestTiming.js'
import type { Screen } from '@/model/Screen.js'
import type { ScreenParts } from '@/model/ScreenParts.js'

/** Everything the rules read about one screen. */
export type PageSnapshot = ProbeResult & {
  screen: Screen
  axe: AxeViolation[]
  screenshot: string
  /** SHA-256 of the screenshot, to tell two schemes that rendered alike. */
  screenshotDigest: string
  /** Console errors and uncaught exceptions logged while the page loaded. */
  consoleErrors: string[]
  /** The configured clicks, scrolls, hovers and focuses that found no target. */
  interactionFailures: InteractionFailure[]
  /** Data requests the page made while it loaded, with their durations. */
  requests: RequestTiming[]
  /** What sorting and searching the main table got wrong; empty when not exercised. */
  behaviour: BehaviourFailure[]
  /** Cumulative layout shift from navigation until the page settled, input-driven shifts aside. */
  layoutShift: number
  /** Addresses of images whose request failed or answered 400 and up while the page loaded. */
  failedImages: string[]
  /** The elements the Tab pass reached, in order, and whether focus showed on each. */
  focusStops: FocusStop[]
  /** The animations running with motion not reduced, transitions aside; the probe's own run has it reduced. */
  freeAnimations: MotionRecord[]
  /** The picker icons the browser draws inside date-family inputs; empty off Chromium. */
  inputIcons: InputIcon[]
  /** The main list's row checkboxes, all unticked at rest; 0 or absent when the screen is not measured with rows ticked. */
  selectableRows?: number
  /** Ticking the rows sent a write or left the page, so the screen is not a selection state. */
  selectionWrote?: boolean
  /** The value written into the rows of a stressed screen; null when no row could take it. */
  stressed?: string | null
  /** The shared parts of a route in a `siblings` group, read at rest. */
  parts?: ScreenParts
  /** Headline figures of each sample record; absent without `samples`. */
  samples?: HeadlineFigure[][]
  /** Where a failed submit was told; absent when not compared. */
  failurePlace?: FailurePlace
  /** Names of the buttons, links and checkboxes shown, menus opened; only when compared. */
  actions?: string[]
}
