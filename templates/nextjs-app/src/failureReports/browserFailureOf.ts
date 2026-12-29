import type { BrowserFailure } from './BrowserFailure'
import { browserFailureLimits } from './browserFailureLimits'
import { routeTemplateOf } from './routeTemplateOf'

/**
 * An error reduced to its type, its positions in our own built files and the
 * route template, or null when none of our files is on the stack, as with
 * browser extensions. Reads the stacks of Chrome (`at fn (url:1:2)`) and of
 * Firefox and Safari (`fn@url:1:2`).
 */
export function browserFailureOf(
  error: unknown,
  pageUrl: string,
): BrowserFailure | null {
  if (!(error instanceof Error)) return null
  const page = new URL(pageUrl)
  // Next serves its files under assetPrefix, or else basePath (next.config.ts).
  const basePath = process.env.APP_BASE_PATH ?? ''
  const prefix = process.env.APP_ASSET_PREFIX || basePath
  const ours = new URL(`${prefix.replace(/\/$/, '')}/_next/static/`, page).href
  const frames = (error.stack ?? '').split('\n').flatMap((line) => {
    // The stack may repeat the message, so only a line that is a frame counts.
    const [, url, row, column] =
      /^(?:\s+at (?:.*\()?|[^@]*@)(https?:\/\/[^\s()]+):(\d+):(\d+)\)?$/.exec(
        line,
      ) ?? []
    if (!url?.startsWith(ours)) return []
    const [path = ''] = url.slice(ours.length).split(/[?#]/)
    return [
      {
        file: `_next/static/${path}`,
        line: Number(row),
        column: Number(column),
      },
    ]
  })
  if (frames.length === 0) return null
  return {
    type: /^[a-z][a-z0-9]{0,59}$/i.test(error.name) ? error.name : 'Error',
    route: routeTemplateOf(page.pathname.slice(basePath.length) || '/'),
    frames: frames.slice(0, browserFailureLimits.frames),
  }
}
