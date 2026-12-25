import type { Page } from 'playwright'
import { describe, expect, it } from 'vitest'

import { checkEmptyState } from '@/capture/checkEmptyState.js'
import { checkFiltering } from '@/capture/checkFiltering.js'
import { checkPagination } from '@/capture/checkPagination.js'
import { withPage } from '@tests/withPage.js'

const NAMES = ['Mieres', 'Zamora', 'Burgos', 'Toledo']
// Longer than a table is given to change (SETTLE_TIMEOUT_MS, CHANGE_TIMEOUT_MS and the debounce).
const SLOW_MS = 20_000
const BOARD = `<main><input type="search" aria-label="Search">
<table><tbody>${NAMES.map((name) => `<tr><td>${name}</td></tr>`).join('')}</tbody></table>
<button id="next">Next page</button></main>
<script>
  const load = async (query) => {
    if (location.search === '?clears') document.querySelector('tbody').innerHTML = ''
    const names = await (await fetch('/rows?' + query)).json()
    document.querySelector('tbody').innerHTML =
      names.map((name) => '<tr><td>' + name + '</td></tr>').join('')
  }
  document.querySelector('input').addEventListener('input', (event) => load('q=' + event.target.value))
  document.querySelector('#next').addEventListener('click', () => load('page=2'))
</script>`

/** Opens a board whose server ignores the search and the page, `delay` ms later. */
const openBoard = async (
  page: Page,
  delay: number,
  search: string,
): Promise<void> => {
  await page.route('http://fixture.test/**', async (route) => {
    if (!route.request().url().includes('/rows')) {
      await route.fulfill({ contentType: 'text/html', body: BOARD })
      return
    }
    await new Promise((resolve) => setTimeout(resolve, delay))
    await route.fulfill({ json: NAMES }).catch(() => undefined)
  })
  await page.goto(`http://fixture.test/board${search}`)
}

const CHECKS = {
  filter: checkFiltering,
  'empty state': checkEmptyState,
  pagination: checkPagination,
}

const rulesOf = async (
  name: keyof typeof CHECKS,
  delay: number,
  search = '',
): Promise<string[]> =>
  withPage(async (page) => {
    await openBoard(page, delay, search)
    const failures = await CHECKS[name](page, 'main', page.locator('table'))
    return failures.map((failure) => failure.rule)
  })

// The waits are real, so the cases run at once instead of adding up.
describe.concurrent('a table that answers later than the wait', () => {
  it.each([
    ['filter', ''],
    // The rows are taken away while the answer is on its way.
    ['empty state', '?clears'],
    ['pagination', ''],
  ] as const)(
    'is not judged on what it shows meanwhile by the %s check',
    async (name, search) => {
      expect(await rulesOf(name, SLOW_MS, search)).toEqual([])
    },
    90_000,
  )
  it.each([
    ['filter', 'filter-broken'],
    ['pagination', 'pagination-broken'],
  ] as const)(
    'is reported by the %s check when the answer changes nothing',
    async (name, rule) => {
      expect(await rulesOf(name, 0)).toEqual([rule])
    },
    90_000,
  )
})
