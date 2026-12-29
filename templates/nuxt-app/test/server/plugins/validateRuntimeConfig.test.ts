import { beforeEach, expect, it, vi } from 'vitest'

const config = vi.hoisted(() => ({ public: { apiBaseUrl: '' } }))

// The Nuxt test setup rewrites the plugin's auto-import to this module.
vi.mock('#app/nuxt', () => ({ useRuntimeConfig: () => config }))

beforeEach(() => {
  vi.stubGlobal('defineNitroPlugin', (plugin: () => void) => plugin)
})

const load = async () => {
  const { default: plugin } =
    await import('../../../server/plugins/validateRuntimeConfig')

  return plugin as unknown as () => void
}

it('stops the server start and names the missing variable', async () => {
  config.public.apiBaseUrl = ''

  expect(await load()).toThrow('NUXT_PUBLIC_API_BASE_URL')
})

it('lets the server start with an API address', async () => {
  config.public.apiBaseUrl = 'https://api.example.com'

  expect(await load()).not.toThrow()
})
