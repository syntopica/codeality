import { captureScreens } from '@/capture/captureScreens.js'
import type { CheckResult } from '@/check/CheckResult.js'
import { findingsFrom } from '@/check/findingsFrom.js'
import { routesMatching } from '@/config/routesMatching.js'
import type { UiQualityConfig } from '@/config/UiQualityConfig.js'
import { screenLabel } from '@/model/screenLabel.js'
import { sitemapPages } from '@/sitemap/sitemapPages.js'
import { uncoveredRouteFindings } from '@/sitemap/uncoveredRouteFindings.js'

export const runCheck = async (
  root: string,
  config: UiQualityConfig,
  log: (text: string) => void,
  routeGlob: string | null = null,
): Promise<CheckResult> => {
  const scoped = routeGlob === null ? config : routesMatching(config, routeGlob)
  if (routeGlob !== null)
    log(
      `--routes selected ${String(scoped.routes.length)} of ${String(config.routes.length)} configured routes\n`,
    )
  const { captured, failed } = await captureScreens(
    root,
    scoped,
    log,
    routeGlob === null,
  )
  // A run of selected routes leaves the rest uncovered on purpose.
  const uncovered =
    routeGlob === null
      ? uncoveredRouteFindings(
          config.baseUrl,
          await sitemapPages(config.baseUrl, log),
          config.routes,
        )
      : []
  return {
    findings: findingsFrom(captured, failed, scoped, uncovered),
    screens: captured.map(({ snapshot }) => ({
      route: snapshot.screen.route,
      screen: screenLabel(snapshot.screen),
      screenshot: snapshot.screenshot,
    })),
  }
}
