import type { MatchableElement } from '@/capture/MatchableElement.js'

/** The place of the first element `css` matches, or -1. Runs in the page. */
export const indexOfMatch = (
  elements: MatchableElement[],
  css: string,
): number => elements.findIndex((element) => element.matches(css))
