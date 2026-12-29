import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import type { ServedSite } from './ServedSite.js'

/** The given pages over HTTP, with every request other than a GET noted. */
export const serveHtmlPages = async (
  pages: Record<string, string>,
  writes: string[] = [],
): Promise<ServedSite> => {
  const server = createServer((request, response) => {
    const path = request.url ?? ''
    if (request.method !== 'GET')
      writes.push(`${String(request.method)} ${path}`)
    response.setHeader('content-type', 'text/html')
    response.end(pages[path] ?? 'Saved')
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  const { port } = server.address() as AddressInfo
  return { server, baseUrl: `http://127.0.0.1:${String(port)}` }
}
