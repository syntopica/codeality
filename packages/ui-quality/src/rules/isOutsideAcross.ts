import type { ElementBox } from '@/model/ElementBox.js'

/** No part of the element shows between the container's left and right edges, up to the 1px that rounding can add. */
export const isOutsideAcross = (
  element: ElementBox,
  container: ElementBox,
): boolean =>
  element.x + 1 >= container.x + container.width ||
  element.x + element.width <= container.x + 1
