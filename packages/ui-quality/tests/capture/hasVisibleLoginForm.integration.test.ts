import { afterEach, describe, expect, it, vi } from 'vitest'

import { hasVisibleLoginForm } from '@/capture/hasVisibleLoginForm.js'
import { authFrom } from '@/config/authFrom.js'
import { withPage } from '@tests/withPage.js'

const FORM =
  '<form><input type="email" name="email"><input type="password"></form>'
const auth = authFrom({
  loginPath: '/login',
  usernameEnv: 'UIQ_TEST_USER',
  passwordEnv: 'UIQ_TEST_PASSWORD',
})

describe('hasVisibleLoginForm', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('answers no at once when the form goes away while it is read', async () => {
    if (!auth) throw new Error('the fixture has no auth')
    await withPage(async (page) => {
      await page.setContent(FORM)
      expect(await hasVisibleLoginForm(page, auth)).toBe(true)
      page.setDefaultTimeout(2000)
      const locator = Object.getPrototypeOf(page.locator('form')) as {
        isVisible: () => Promise<boolean>
      }
      vi.spyOn(locator, 'isVisible').mockImplementationOnce(async () => {
        await page.setContent('<h1>Orders</h1>')
        return true
      })
      expect(await hasVisibleLoginForm(page, auth)).toBe(false)
    })
  }, 60_000)
})
