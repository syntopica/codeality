import type { Instrumentation } from 'next'

import { reportFailure } from '@/failureReports/reportFailure'

/** Failures no handler caught. Only the route template is read, never the request. */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  _request,
  context,
) =>
  reportFailure({
    surface: 'web',
    operation: `uncaught-${context.routeType}`,
    error,
    route: context.routePath,
  })
