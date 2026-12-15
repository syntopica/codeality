/**
 * The `@syntopica/eslint-config` subpaths a project of this framework (as
 * `detectFramework` names it) must spread, in layer order - the presets the
 * matching template's `eslint.config.ts` imports, which a test keeps in
 * step. `tailwind` is left out: it depends on Tailwind being installed, not
 * on the framework.
 */
export function presetsForFramework(framework) {
  const layers = {
    astro: ['astro'],
    nestjs: ['nestjs'],
    nextjs: ['nextjs', 'accessibility'],
    nuxt: ['vite-vue'],
    tauri: ['vite-react', 'accessibility'],
    'tanstack-start': ['vite-react', 'accessibility'],
    'vite-react': ['vite-react', 'accessibility'],
    'vite-vue': ['vite-vue'],
    'ts-package': ['node'],
  }
  const [framed, ...after] = layers[framework] ?? layers['ts-package']
  return ['base', framed, 'code-quality', ...after]
}
