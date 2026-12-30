import { expect, it, vi } from 'vitest'

import { restoreSeededStorage } from '@/capture/restoreSeededStorage.js'
import { storageInitScript } from '@/capture/storageInitScript.js'
import { withPage } from '@tests/withPage.js'

it('restores the entries when a redirect destroys the first document', async () => {
  const view = await withPage(async (page) => {
    await page.route('http://fixture.test/**', async (route) =>
      route.fulfill({ contentType: 'text/html', body: '<p>Sales</p>' }),
    )
    await page.addInitScript(
      storageInitScript('http://fixture.test/app', { view: 'sales' }),
    )
    await page.goto('http://fixture.test/app')
    vi.spyOn(page, 'evaluate').mockImplementationOnce(async () => {
      await page.goto('http://fixture.test/other')
      throw new Error('page.evaluate: Execution context was destroyed')
    })
    await restoreSeededStorage(page)
    return page.evaluate(`localStorage.getItem('view')`)
  })
  expect(view).toBeNull()
})
