import { describe, expect, it } from 'vitest'

import { storageInitScript } from '@/capture/storageInitScript.js'
import { withPage } from '@tests/withPage.js'

const viewAfterOpening = async (
  written: string,
  opened: string,
): Promise<unknown> =>
  withPage(async (page) => {
    await page.route('http://fixture.test/**', async (route) =>
      route.fulfill({ contentType: 'text/html', body: '<p>Sales</p>' }),
    )
    await page.addInitScript(
      storageInitScript(`http://fixture.test${written}`, { view: 'sales' }),
    )
    await page.goto(`http://fixture.test${opened}`)
    return page.evaluate(`localStorage.getItem('view')`)
  })

describe('storageInitScript', () => {
  it.each(['/búsqueda', '/monthly sales', '/sales?name=José#totals'])(
    'writes the entries of %s',
    async (path) => {
      expect(await viewAfterOpening(path, path)).toBe('sales')
    },
  )
  it('writes nothing on another route', async () => {
    expect(await viewAfterOpening('/búsqueda', '/busqueda')).toBeNull()
  })
})
