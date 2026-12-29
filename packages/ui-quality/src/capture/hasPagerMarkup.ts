import type { PagerCandidate } from '@/capture/PagerCandidate.js'

/** Whether a "next" control says it pages, by itself or by where it sits. Runs in the page. */
export const hasPagerMarkup = (
  control: PagerCandidate,
  landmark: string,
): boolean =>
  control.matches('a[rel~="next" i]') ||
  /page|página/i.test(
    control.getAttribute('aria-label') ?? control.textContent ?? '',
  ) ||
  control.closest(landmark) !== null
