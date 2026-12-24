import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { submitLogin } from '@/capture/submitLogin.js'
import { authFrom } from '@/config/authFrom.js'
import { withPage } from '@tests/withPage.js'

const FORM =
  '<form method="post" action="/session"><input type="email" name="email"><input type="password" name="password"><button type="submit">Sign in</button></form>'

// The form waits hidden, shows again with the answer, and goes once the next page is there.
const ACCEPTED = `<script>
  document.querySelector('form').addEventListener('submit', async (event) => {
    event.preventDefault()
    const form = event.target
    form.hidden = true
    await fetch('/session', { method: 'POST' })
    form.hidden = false
    setTimeout(() => {
      history.pushState(null, '', '/orders')
      document.body.innerHTML = '<h1>Orders</h1>'
    }, 1500)
  })
</script>`

const signInAt = async (path: string, script: string): Promise<string> =>
  withPage(async (page) => {
    await page.route('http://fixture.test/**', async (route) => {
      if (route.request().method() === 'POST' && !script) {
        // Playwright cannot fulfill a redirect of a document, so the page makes it.
        await route.fulfill({
          contentType: 'text/html',
          body: `<script>setTimeout(() => location.replace('/login?error=1'), 300)</script>`,
        })
        return
      }
      await route.fulfill({ contentType: 'text/html', body: FORM + script })
    })
    await page.goto(`http://fixture.test${path}`)
    const auth = authFrom({
      usernameEnv: 'UIQ_TEST_USER',
      passwordEnv: 'UIQ_TEST_PASSWORD',
    })
    if (!auth) throw new Error('no auth')
    await submitLogin(page, auth)
    return page.url()
  })

describe('submitLogin', () => {
  beforeEach(() => {
    process.env['UIQ_TEST_USER'] = 'reader@example.com'
    process.env['UIQ_TEST_PASSWORD'] = 'not-a-secret'
  })
  afterEach(() => {
    delete process.env['UIQ_TEST_USER']
    delete process.env['UIQ_TEST_PASSWORD']
  })
  it('accepts a form that shows for a moment before the next page', async () => {
    expect(await signInAt('/login', ACCEPTED)).toBe(
      'http://fixture.test/orders',
    )
  }, 60_000)
  it('refuses a form in place that leads to the login page', async () => {
    await expect(signInAt('/orders', '')).rejects.toThrow('UIQ_TEST_PASSWORD')
  }, 60_000)
})
