/** A name as two viewports are compared by it: case and figures aside. */
export const actionKey = (name: string): string =>
  ` ${name.toLowerCase().replaceAll(/\d+/g, '#')} `.replaceAll(
    /[^\p{L}#]+/gu,
    ' ',
  )
