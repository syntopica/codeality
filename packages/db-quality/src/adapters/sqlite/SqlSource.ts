/**
 * A name after `FROM`, `JOIN`, `UPDATE`, `INTO` or a comma. `target` is what
 * it names and `shown` its alias, or the target without one: the name a plan
 * prints. `listed` tells a comma, which may be in a select list and name no
 * source at all. `group` is where the parenthesised group around it opens.
 */
export type SqlSource = {
  target: string
  shown: string
  qualified: boolean
  listed: boolean
  group: number
}
