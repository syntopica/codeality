/** The elements an `aria-controls` value names, which may be several. */
export const controlledElementsCss = (controls: string): string =>
  controls
    .trim()
    .split(/\s+/u)
    .map((id) => `[id=${JSON.stringify(id)}]`)
    .join(', ')
