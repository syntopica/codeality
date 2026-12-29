import type { MarkableElement } from '@/capture/MarkableElement.js'

/** Sets `name` on an element with no value. Runs in the page. */
export const setEmptyAttribute = (
  element: MarkableElement,
  name: string,
): void => {
  element.setAttribute(name, '')
}
