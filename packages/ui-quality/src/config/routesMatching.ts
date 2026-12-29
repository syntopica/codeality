import { expectConfig } from '@/config/expectConfig.js'
import { routeMatches } from '@/config/routeMatches.js'
import type { UiQualityConfig } from '@/config/UiQualityConfig.js'

/**
 * The configuration narrowed to the route whose path is `glob`, else to those
 * that match it (`/admin/**`, `!/admin/**`). The path comes first because a
 * query such as `?filter[status]=open` holds glob characters.
 */
export const routesMatching = (
  config: UiQualityConfig,
  glob: string,
): UiQualityConfig => {
  const named = config.routes.filter((route) => route.path === glob)
  const routes =
    named.length > 0
      ? named
      : config.routes.filter((route) => routeMatches(route.path, glob))
  expectConfig(
    routes.length > 0,
    `--routes ${glob} matches none of the configured routes`,
  )
  return { ...config, routes }
}
