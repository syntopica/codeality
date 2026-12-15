import { detectFramework } from '../scaffold/detectFramework.mjs'

const TEMPLATES = {
  tauri: 'tauri-app',
  nuxt: 'nuxt-app',
  astro: 'astro-site',
  nestjs: 'nestjs-app',
  nextjs: 'nextjs-app',
  'vite-vue': 'vue-app',
  'vite-react': 'vite-react-app',
  'ts-package': 'ts-package',
}

/**
 * The template a project is adopted from: the one of its detected
 * framework, or `override` when it names a shipped template. Returns `{
 * framework, template }`, or `{ candidates }` when there is no single
 * answer - a framework with no template of its own (TanStack Start), or an
 * override that names none - which the caller reports instead of guessing.
 */
export function profileFor(deps, override) {
  const framework = detectFramework(deps)
  const shipped = Object.values(TEMPLATES)
  if (override) {
    return shipped.includes(override)
      ? { framework, template: override }
      : { candidates: shipped }
  }
  const template = TEMPLATES[framework]
  return template
    ? { framework, template }
    : { candidates: ['vite-react-app', 'ts-package'] }
}
