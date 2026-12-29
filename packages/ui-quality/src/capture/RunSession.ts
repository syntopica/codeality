import type { RouteRequest } from '@/capture/RouteRequest.js'

export type RunSession = Pick<RouteRequest, 'statePath' | 'signIn'>
