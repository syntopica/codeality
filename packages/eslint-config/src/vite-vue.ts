import js from '@eslint/js'
import tseslint from 'typescript-eslint'

import { createFrontendBoundariesConfig } from './frontend-boundaries'
import { createScriptRulesConfig } from './script-rules'
import { skipDataFiles } from './skip-data-files'
import { TYPESCRIPT_RULES } from './typescript-rules'
import { VUE_FILES } from './vue-files'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const pluginVue = require('eslint-plugin-vue') as {
  configs: Record<string, unknown[]>
}
// eslint-disable-next-line @typescript-eslint/no-require-imports
const vueA11y = require('eslint-plugin-vuejs-accessibility') as {
  configs: Record<string, unknown[]>
}
// eslint-disable-next-line @typescript-eslint/no-require-imports
const vueParser = require('vue-eslint-parser') as {
  parseForESLint: (...args: unknown[]) => unknown
}

export type ViteVueConfigOptions = {
  tsconfigRootDir?: string
}

/**
 * Vue 3 SFC linting layer for Vite apps.
 *
 * - eslint-plugin-vue `flat/recommended` (highest priority tier: essential +
 *   strongly-recommended + recommended).
 * - eslint-plugin-vuejs-accessibility `flat/recommended` (jsx-a11y does not lint
 *   `.vue` SFCs, so Vue gets its own a11y layer here).
 * - `.vue` files parsed by vue-eslint-parser with typescript-eslint as the
 *   `<script lang="ts">` parser (type-aware via projectService).
 * - Reuses the shared frontend import boundaries.
 */
export const createViteVueConfig = (options: ViteVueConfigOptions = {}) => {
  const tsconfigRootDir = options.tsconfigRootDir ?? process.cwd()
  const vueRecommended = pluginVue.configs['flat/recommended'] ?? []
  const a11yRecommended = vueA11y.configs['flat/recommended'] ?? []

  return [
    // The base preset covers scripts by extension and cannot reach a component,
    // whose types only exist once the Vue parser below is in place.
    { ...js.configs.recommended, files: VUE_FILES },
    ...tseslint.configs.strictTypeChecked.map((config) => ({
      ...config,
      files: VUE_FILES,
    })),
    ...createScriptRulesConfig(VUE_FILES),
    ...skipDataFiles([...vueRecommended, ...a11yRecommended]),
    {
      files: VUE_FILES,
      languageOptions: {
        parser: vueParser,
        parserOptions: {
          parser: tseslint.parser,
          projectService: true,
          tsconfigRootDir,
          extraFileExtensions: ['.vue'],
          ecmaVersion: 2024,
          sourceType: 'module',
        },
      },
      rules: {
        ...TYPESCRIPT_RULES,
        // Outside vue-tsc another component is an opaque module, so everything
        // read from one looks unsafe. vue-tsc sees the real types.
        '@typescript-eslint/no-unsafe-argument': 'off',
        '@typescript-eslint/no-unsafe-assignment': 'off',
        '@typescript-eslint/no-unsafe-call': 'off',
        '@typescript-eslint/no-unsafe-member-access': 'off',
        '@typescript-eslint/no-unsafe-return': 'off',
        // `<script>` and `<script setup>` are parsed as one program, so the
        // imports of the second block always follow the code of the first.
        'import/first': 'off',
        // TypeScript (not core ESLint) resolves identifiers inside `<script
        // setup lang="ts">`; core `no-undef` cannot see ambient/global types and
        // would false-positive on them. typescript-eslint disables it for .ts
        // for the same reason — mirror that for .vue SFCs.
        'no-undef': 'off',
        // Either way of joining a label to its field is accessible markup; the
        // recommended set asks for both at once.
        'vuejs-accessibility/label-has-for': [
          'error',
          { required: { some: ['nesting', 'id'] } },
        ],
        // raw HTML binding is an XSS vector
        'vue/no-v-html': 'error',
        // force the type-based defineProps<...>() form
        'vue/define-props-declaration': ['error', 'type-based'],
        // refs must carry a type when it cannot be inferred
        'vue/require-typed-ref': 'error',
        // multi-word component names (root App is the conventional exception)
        'vue/multi-word-component-names': ['error', { ignores: ['App'] }],
      },
    },
    ...createFrontendBoundariesConfig(),
  ]
}
