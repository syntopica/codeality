import { describe, expect, it } from 'vitest'

import { configFromDocument } from '@/config/configFromDocument.js'
import { routesMatching } from '@/config/routesMatching.js'

const config = configFromDocument({
  baseUrl: 'http://localhost',
  routes: ['/', '/admin', '/admin/users', '/users', '/users/list'].map(
    (path) => ({ path }),
  ),
})

const selected = (glob: string) =>
  routesMatching(config, glob).routes.map(({ path }) => path)

describe('routesMatching', () => {
  it('selects everything outside admin, at any depth', () => {
    expect(selected('!/admin/**')).toEqual(['/', '/users', '/users/list'])
  })
  it('counts /admin as part of /admin/**', () => {
    expect(selected('/admin/**')).toEqual(['/admin', '/admin/users'])
  })
  it('keeps an extglob a glob', () => {
    expect(selected('/!(admin)')).toContain('/users')
  })
})
