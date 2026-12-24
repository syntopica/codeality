import { describe, expect, it } from 'vitest'

import { isOnSite } from '@/sitemap/isOnSite.js'

const SITE = 'https://x.test'
const FILES = 'file:///site'

describe('isOnSite', () => {
  it('accepts the same origin, or a path under a file: base', () => {
    expect(isOnSite('https://x.test/a.xml', SITE)).toBe(true)
    expect(isOnSite('file:///site/a.xml', FILES)).toBe(true)
  })
  it('refuses another host, another scheme, a file outside the base and junk', () => {
    expect(isOnSite('http://169.254.169.254/x', SITE)).toBe(false)
    expect(isOnSite('file:///etc/passwd', SITE)).toBe(false)
    expect(isOnSite('file:///etc/passwd', FILES)).toBe(false)
    expect(isOnSite('file:///site-other/a.xml', FILES)).toBe(false)
    expect(isOnSite('file:///site/../etc/passwd', FILES)).toBe(false)
    expect(isOnSite('not a url', SITE)).toBe(false)
  })
})
