import assert from 'node:assert/strict'
import { test } from 'node:test'

const config = new URL(
  '../templates/nextjs-app/next.config.ts',
  import.meta.url,
)

test('a Next production build with the example address says so', async (t) => {
  process.env.NODE_ENV = 'production'
  const warn = t.mock.method(console, 'warn', () => {})
  const load = async (address) => {
    warn.mock.resetCalls()
    if (address === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
    else process.env.NEXT_PUBLIC_SITE_URL = address
    // A new query evaluates the config again.
    await import(`${config.href}?address=${address}`)
    return warn.mock.calls.map((call) => call.arguments[0]).join('\n')
  }

  assert.match(await load(undefined), /NEXT_PUBLIC_SITE_URL/)
  assert.match(await load('https://example.com'), /NEXT_PUBLIC_SITE_URL/)
  assert.equal(await load('https://site.test.invalid'), '')
})
