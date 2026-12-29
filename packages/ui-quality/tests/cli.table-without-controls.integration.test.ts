import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const routes = [
  { path: '/table-bare.html' },
  { path: '/table-unsorted.html' },
  { path: '/table-controlled.html' },
  { path: '/table-short.html' },
  { path: '/table-in-form.html' },
]

describe('codeality-ui table-without-controls', () => {
  it('says which control a long table lacks, only when enabled', async () => {
    const findings = await fixtureFindings({
      routes,
      enable: ['table-without-controls'],
    })
    const bare = findings.filter(
      ({ rule }) => rule === 'table-without-controls',
    )
    expect(bare.map(({ route }) => route).toSorted()).toEqual([
      '/table-bare.html',
      '/table-unsorted.html',
    ])
    expect(
      bare.find(({ route }) => route === '/table-bare.html')?.message,
    ).toContain('no sortable header and no search or filter')
    expect(
      bare.find(({ route }) => route === '/table-unsorted.html')?.message,
    ).toContain('has no sortable header;')
    const quiet = await fixtureFindings({ routes: [routes[0]] })
    expect(
      quiet.filter(({ rule }) => rule === 'table-without-controls'),
    ).toEqual([])
  }, 120_000)
})
