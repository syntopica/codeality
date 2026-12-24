import { describe, expect, it } from 'vitest'

import { routeFrom } from '@/config/routeFrom.js'
import { uncoveredRouteFindings } from '@/sitemap/uncoveredRouteFindings.js'

const uncovered = (base: string, pages: string[], routes: string[]) =>
  uncoveredRouteFindings(
    base,
    pages,
    routes.map((path) => routeFrom(path, 0)),
  ).map(({ route, subject }) => [route, subject])

describe('uncoveredRouteFindings', () => {
  it('ignores a page that only shares the first letters of the base path', () => {
    expect(
      uncovered(
        'https://x.test/es',
        [
          'https://x.test/escuelas/madrid',
          'https://x.test/es',
          'https://x.test/es?page=2',
          'https://x.test/es/blog/one',
        ],
        ['/'],
      ),
    ).toEqual([['/blog/*', '/blog/one']])
  })
  it('matches an accent or a space with its encoded address', () => {
    const pages = [
      'https://x.test/dise%C3%B1o',
      'https://x.test/dos%20partes/a',
      'https://x.test/50%',
    ]
    const routes = ['/diseño', '/dos partes/b', '/50%']
    expect(uncovered('https://x.test', pages, routes)).toEqual([])
    expect(uncovered('https://x.test', pages, ['/50%'])).toEqual([
      ['/diseño', '/dise%C3%B1o'],
      ['/dos partes/*', '/dos%20partes/a'],
    ])
  })
})
