/** As much of a DOM element as matching it needs, without the DOM library. */
export type MatchableElement = { matches: (css: string) => boolean }
