import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const templates = new URL('../templates/', import.meta.url)

// A variable set in the environment wins over .env, so an empty one stands for
// a missing one even on a machine that has the file.
test('a Vite template does not build without its API address', async (t) => {
  for (const template of ['vite-react-app', 'vue-app', 'tauri-app']) {
    const root = new URL(`${template}/`, templates)
    const vite = createRequire(root).resolve('vite')
    const { resolveConfig } = await import(pathToFileURL(vite).href)
    // resolveConfig runs the plugins' `config` hooks, as a build does.
    const load = (command) =>
      resolveConfig(
        {
          root: fileURLToPath(root),
          configFile: fileURLToPath(new URL('vite.config.ts', root)),
          logLevel: 'silent',
        },
        command,
        'production',
      )

    process.env.VITE_API_BASE_URL = ''
    await assert.rejects(load('build'), /VITE_API_BASE_URL/, template)
    await assert.doesNotReject(load('serve'), template)
    const warn = t.mock.method(console, 'warn', () => {})
    process.env.VITE_API_BASE_URL = 'https://api.test.invalid'
    await assert.doesNotReject(load('build'), template)
    assert.equal(warn.mock.callCount(), 0, template)
    process.env.VITE_API_BASE_URL = 'https://api.example.com'
    await load('build')
    assert.match(warn.mock.calls[0]?.arguments[0], /example API/, template)
    warn.mock.restore()
  }
})
