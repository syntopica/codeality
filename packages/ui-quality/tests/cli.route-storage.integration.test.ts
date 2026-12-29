import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { fixtureFindings } from '@tests/fixtureFindings.js'

// Each page is broken only when it sees what was not written for it.
const page = (broken: string): string =>
  `<!doctype html><html lang="en"><title>Page</title><main><h1>Page</h1></main><script>if (${broken}) document.querySelector('main').insertAdjacentHTML('beforeend', '<img alt="Chart" src="missing.png">')</script></html>`

describe('codeality-ui routes with their own localStorage', () => {
  it('does not show the entries of one route to the next', async () => {
    const site = mkdtempSync(join(tmpdir(), 'uiq-site-'))
    writeFileSync(
      join(site, 'app.html'),
      page("localStorage.getItem('view') !== 'sales'"),
    )
    writeFileSync(
      join(site, 'settings.html'),
      page("localStorage.getItem('view') !== null"),
    )
    const findings = await fixtureFindings({
      baseUrl: `file://${site}`,
      routes: [
        { path: '/app.html', localStorage: { view: 'sales' } },
        '/settings.html',
      ],
    })
    expect(findings.filter(({ rule }) => rule === 'broken-image')).toEqual([])
  }, 120_000)

  it('restores the storage of a route that failed to load before the next', async () => {
    const site = mkdtempSync(join(tmpdir(), 'uiq-site-'))
    writeFileSync(
      join(site, 'app.html'),
      `<!doctype html><title>App</title><script>if (localStorage.getItem('view')) location.replace('other.html')</script>`,
    )
    writeFileSync(join(site, 'other.html'), page('false'))
    writeFileSync(
      join(site, 'settings.html'),
      page("localStorage.getItem('view') !== null"),
    )
    const findings = await fixtureFindings({
      baseUrl: `file://${site}`,
      routes: [
        { path: '/app.html', localStorage: { view: 'sales' } },
        '/settings.html',
      ],
    })
    expect(findings.map(({ rule }) => rule)).toContain('capture-failed')
    expect(findings.filter(({ rule }) => rule === 'broken-image')).toEqual([])
  }, 120_000)
})
