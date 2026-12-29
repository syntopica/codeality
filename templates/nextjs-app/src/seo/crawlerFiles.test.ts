import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

it('points robots.txt and sitemap.xml at the configured address', async () => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://shop.example.org')
  const { default: robots } = await import('../../app/robots')
  const { default: sitemap } = await import('../../app/sitemap')

  expect(robots().sitemap).toBe('https://shop.example.org/sitemap.xml')
  expect(sitemap().map((entry) => entry.url)).toEqual([
    'https://shop.example.org',
  ])
})
