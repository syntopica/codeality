import type { ElementBox } from '@/model/ElementBox.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import { columnRailsOf } from '@/rules/columnRailsOf.js'

/**
 * The sides of `main` a rail stands on, where the header runs over the rail
 * and its edge has nothing to line up with: a sidebar fixed to the window, at
 * least half the window tall, that ends where the main region starts, or one
 * laid out in a column beside it.
 */
export const railSidesOf = (
  main: ElementBox,
  banner: ElementBox,
  snapshot: PageSnapshot,
): Set<string> => {
  const fixed = snapshot.elements.filter(
    (element) =>
      element.position === 'fixed' &&
      element.height >= snapshot.viewportHeight / 2,
  )
  const rails = [...fixed, ...columnRailsOf(main, banner, snapshot.elements)]
  const sides = new Set<string>()
  for (const rail of rails) {
    if (rail.x + rail.width <= main.x + 1) sides.add('left')
    if (rail.x >= main.x + main.width - 1) sides.add('right')
  }
  return sides
}
