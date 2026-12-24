import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { gzipSync } from 'node:zlib'

import { afterEach, describe, expect, it } from 'vitest'

import { sitemapPages } from '@/sitemap/sitemapPages.js'

const PUBLISHED = 'https://www.example.com'
const closers: (() => void)[] = []

const urlset = (...paths: string[]): string =>
  `<urlset>${paths.map((path) => `<url><loc>${PUBLISHED}${path}</loc></url>`).join('')}</urlset>`

const index = (...paths: string[]): string =>
  `<sitemapindex>${paths.map((path) => `<sitemap><loc>${PUBLISHED}${path}</loc></sitemap>`).join('')}</sitemapindex>`

// Serves `files` on localhost and returns the page paths read, and the log.
const read = async (files: Record<string, string | Buffer>) => {
  const server = createServer((request, response) => {
    const body = files[request.url ?? '']
    response.statusCode = body === undefined ? 404 : 200
    response.end(body)
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  closers.push(() => server.close())
  const { port } = server.address() as AddressInfo
  const base = `http://127.0.0.1:${String(port)}`
  const logged: string[] = []
  const pages = await sitemapPages(base, (text) => logged.push(text))
  return {
    paths: pages.map((page) => page.replace(base, '')),
    log: logged.join(''),
  }
}

afterEach(() => {
  for (const close of closers.splice(0)) close()
})

describe('sitemapPages', () => {
  it('reads production addresses on localhost, through an index and gzip', async () => {
    const { paths, log } = await read({
      '/sitemap.xml': index('/a.xml', '/b.xml.gz'),
      '/a.xml': urlset('/', '/legal'),
      '/b.xml.gz': gzipSync(urlset('/blog/one')),
    })
    expect(paths).toEqual(['/', '/legal', '/blog/one'])
    expect(log).toBe('')
  })
  it('says how many children it did not read', async () => {
    const names = Array.from({ length: 12 }, (_, i) => `/${String(i)}.xml`)
    const files = Object.fromEntries(names.map((name) => [name, urlset(name)]))
    const { paths, log } = await read({
      ...files,
      '/sitemap.xml': index(...names),
    })
    expect(paths).toHaveLength(10)
    expect(log).toContain('2 of 12 child sitemaps not read')
  })
  it('counts a missing, a corrupt and a nested child as not read', async () => {
    const { paths, log } = await read({
      '/sitemap.xml': index(
        '/gone.xml',
        '/bad.xml.gz',
        '/nested.xml',
        '/a.xml',
      ),
      '/bad.xml.gz': Buffer.from([0x1f, 0x8b, 0, 0]),
      '/nested.xml': index('/deep.xml'),
      '/a.xml': urlset('/legal'),
    })
    expect(paths).toEqual(['/legal'])
    expect(log).toContain('3 of 4 child sitemaps not read')
  })
  it('counts a child answered with the HTML of the app as not read', async () => {
    const { paths, log } = await read({
      '/sitemap.xml': index('/gone.xml', '/a.xml'),
      '/gone.xml': '<!doctype html><div id="root"></div>',
      '/a.xml': urlset('/legal'),
    })
    expect(paths).toEqual(['/legal'])
    expect(log).toContain('1 of 2 child sitemaps not read')
  })
  it('says how many pages are on another site', async () => {
    const { paths, log } = await read({
      '/sitemap.xml':
        urlset('/a') + '<url><loc>https://blog.example.com/b</loc></url>',
    })
    expect(paths).toEqual(['/a'])
    expect(log).toContain('1 of 2 sitemap pages are on another site')
  })
})
