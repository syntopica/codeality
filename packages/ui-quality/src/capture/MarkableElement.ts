/** As much of a DOM element as marking it needs, without the DOM library. */
export type MarkableElement = {
  setAttribute: (name: string, value: string) => void
}
