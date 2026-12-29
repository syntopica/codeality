import type { Page } from 'playwright'
import { describe, expect, it } from 'vitest'

import { assertArrived } from '@/capture/assertArrived.js'
import type { RouteRequest } from '@/capture/RouteRequest.js'
import type { RouteConfig } from '@/config/RouteConfig.js'

const request = {
  baseUrl: 'http://site.test',
  auth: { loginPath: '/#/login' },
} as RouteRequest

const landed = (redirectsTo?: string): void => {
  assertArrived(
    { url: () => 'http://site.test/#/dashboard' } as Page,
    { path: '/', redirectsTo } as RouteConfig,
    request,
  )
}

describe('assertArrived under a hash router', () => {
  it('wants a root that moves to a hash route declared', () => {
    expect(() => {
      landed()
    }).toThrow('/ led to /#/dashboard; set routes[].redirectsTo')
    expect(() => {
      landed('/#/dashboard')
    }).not.toThrow()
  })
})
