/* eslint-disable security/detect-non-literal-fs-filename -- the path is under templates/tauri-app */
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const template = new URL('../templates/tauri-app/', import.meta.url)
const root = fileURLToPath(template)

test('the tauri-app dev server stops when the devUrl port is taken', async () => {
  const vite = createRequire(template).resolve('vite')
  const { createServer: createViteServer } = await import(
    pathToFileURL(vite).href
  )
  const { build } = JSON.parse(
    readFileSync(new URL('src-tauri/tauri.conf.json', template), 'utf8'),
  )
  const port = Number(new URL(build.devUrl).port)
  const occupant = createServer()
  occupant.listen(port, 'localhost')
  // Another process on the port serves the purpose as well.
  await once(occupant, 'listening').catch((error) =>
    assert.equal(error.code, 'EADDRINUSE'),
  )

  const server = await createViteServer({ root, logLevel: 'silent' })
  try {
    assert.equal(server.config.server.port, port)
    assert.ok(server.config.server.watch.ignored.includes('**/src-tauri/**'))
    await assert.rejects(server.listen(), /already in use/)
  } finally {
    await server.close()
    occupant.close()
  }
})
