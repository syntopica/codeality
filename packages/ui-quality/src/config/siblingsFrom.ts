import { expectConfig } from '@/config/expectConfig.js'
import { listFrom } from '@/config/listFrom.js'
import type { RouteConfig } from '@/config/RouteConfig.js'
import { stringList } from '@/config/stringList.js'

/** `siblings`: groups of configured routes that show the same kind of screen. */
export const siblingsFrom = (
  value: unknown,
  routes: RouteConfig[],
): string[][] =>
  listFrom(value, [], 'siblings', (item, index) => {
    const where = `siblings[${String(index)}]`
    const group = stringList(item, where)
    expectConfig(group.length > 1, `${where} must name at least two routes`)
    for (const path of group)
      expectConfig(
        routes.some((route) => route.path === path),
        `${where} names "${path}", which is not a configured route`,
      )
    return group
  })
