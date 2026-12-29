/** As much of a DOM element as judging a pager needs, without the DOM library. */
export type PagerCandidate = {
  matches: (css: string) => boolean
  closest: (css: string) => object | null
  getAttribute: (name: string) => string | null
  textContent: string | null
}
