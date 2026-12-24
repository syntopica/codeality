import type { Locator } from 'playwright'

/** The `aria-pressed` value of every option of a toggle group, in order. */
export const pressedStatesOf = async (
  options: Locator,
): Promise<(string | null)[]> => {
  const states: (string | null)[] = []
  for (const option of await options.all())
    states.push(await option.getAttribute('aria-pressed'))
  return states
}
