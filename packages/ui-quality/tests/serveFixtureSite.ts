import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { fileURLToPath } from 'node:url'

import type { ServedSite } from './ServedSite.js'

/**
 * The fixture site over HTTP, for the tests that sign in. From `file://` a
 * page can load before the `localStorage` its predecessor wrote reaches it, so
 * an accepted sign-in sometimes bounced back to the form.
 */
export const serveFixtureSite = async (): Promise<ServedSite> => {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')
    try {
      const page = new URL(`fixtures/site${pathname}`, import.meta.url)
      const body = readFileSync(fileURLToPath(page))
      response.writeHead(200, { 'content-type': 'text/html' })
      response.end(body)
    } catch {
      response.writeHead(404)
      response.end()
    }
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  const { port } = server.address() as AddressInfo
  return { server, baseUrl: `http://127.0.0.1:${String(port)}` }
}
