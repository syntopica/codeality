import { existsSync, readFileSync } from 'node:fs'

/** Whether the project in the current directory is a Nuxt application. */
export const usesNuxt = (): boolean => {
  if (existsSync('nuxt.config.ts') || existsSync('nuxt.config.js')) return true
  if (!existsSync('package.json')) return false
  const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as Record<
    string,
    Record<string, string> | undefined
  >
  return Boolean(manifest.dependencies?.nuxt ?? manifest.devDependencies?.nuxt)
}
