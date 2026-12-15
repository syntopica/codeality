import { depCruiserConfig } from './depCruiserConfig.mjs'
import { knipConfig } from './knipConfig.mjs'
import { lefthookConfig } from './lefthookConfig.mjs'
import { oxlintConfig } from './oxlintConfig.mjs'
import { renovateConfig } from './renovateConfig.mjs'

/**
 * The gate wiring files a project gets when it has none: `[name, render,
 * alternatives]`. `alternatives` is every other filename the tool itself
 * would load; a file written next to one of them is shadowed and useless, so
 * callers skip the row and report it instead.
 */
export function wiringFiles({ root, framework, tadu }) {
  return [
    [
      'knip.config.ts',
      () => knipConfig(framework),
      [
        'knip.config.js',
        'knip.config.mjs',
        'knip.config.cjs',
        'knip.json',
        'knip.jsonc',
        '.knip.json',
        '.knip.jsonc',
      ],
    ],
    [
      'lefthook.yml',
      () => lefthookConfig({ tadu }),
      ['lefthook.yaml', '.lefthook.yml'],
    ],
    ['.oxlintrc.json', () => oxlintConfig(root), ['oxlint.json', '.oxlintrc']],
    [
      'renovate.json',
      renovateConfig,
      [
        'renovate.json5',
        '.renovaterc',
        '.renovaterc.json',
        '.github/renovate.json',
        '.github/renovate.json5',
      ],
    ],
    [
      '.dependency-cruiser.cjs',
      depCruiserConfig,
      [
        '.dependency-cruiser.js',
        '.dependency-cruiser.mjs',
        '.dependency-cruiser.json',
        '.dependency-cruiser.jsonc',
      ],
    ],
  ]
}
