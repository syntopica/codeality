/** The names in the first `[...]` of an attribute, without `sort`, `length` or `ops`: `[a(sort: Desc), b]` is a and b. */
export const fieldList = (args: string): string[] => {
  let list = /\[([^\]]*)\]/.exec(args)?.[1] ?? ''
  while (/\([^()]*\)/.test(list)) list = list.replaceAll(/\([^()]*\)/g, '')
  return list
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '')
}
