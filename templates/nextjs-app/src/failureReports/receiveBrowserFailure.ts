import { allowBrowserFailure } from './allowBrowserFailure'
import { browserFailureLimits } from './browserFailureLimits'
import { browserFailureSchema } from './browserFailureSchema'
import { errorOfBrowserFailure } from './errorOfBrowserFailure'
import { isSameOriginRequest } from './isSameOriginRequest'
import { readBoundedJson } from './readBoundedJson'
import { reportFailure } from './reportFailure'

/**
 * Passes a browser error on to the failure reports. Public, because pages
 * without a session fail too. Always 204, so it cannot be used to probe
 * anything.
 */
export async function receiveBrowserFailure(
  request: Request,
): Promise<Response> {
  if (isSameOriginRequest(request)) {
    const { success, data } = browserFailureSchema.safeParse(
      await readBoundedJson(request.body, browserFailureLimits.bytes),
    )
    if (success && allowBrowserFailure(request.headers, Date.now()))
      await reportFailure({
        surface: 'browser',
        operation: 'browser-error',
        error: errorOfBrowserFailure(data),
        route: data.route,
      })
  }
  return new Response(null, { status: 204 })
}
