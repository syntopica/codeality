import { expect, it } from 'vitest'

import { configFromDocument } from '@/config/configFromDocument.js'

it('reads where a route redirects on purpose', () => {
  const redirectOf = (redirectsTo: string): string | null | undefined =>
    configFromDocument({
      baseUrl: 'https://app.test',
      routes: [{ path: '/', redirectsTo }],
    }).routes[0]?.redirectsTo
  expect(redirectOf('/en')).toBe('/en')
  expect(() => redirectOf('en')).toThrow('must start with "/"')
})
