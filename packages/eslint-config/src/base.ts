import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import { globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

import { SCRIPT_FILES } from './script-files'
import { createScriptRulesConfig } from './script-rules'
import { tsconfigOptions } from './tsconfig-options'
import { TYPESCRIPT_FILES } from './typescript-files'
import { TYPESCRIPT_RULES } from './typescript-rules'

export type SharedConfigOptions = {
  tsconfigRootDir?: string
}

// Root-level config files (eslint.config.ts, knip.config.ts, and any other
// *.config.{ts,mts,cts,mjs,js}) sit outside a template tsconfig's `include: ["src"]`,
// so the project service rejects them with "was not found by the project
// service" the moment lefthook lints a staged file that touches one.
// Reused below for both `allowDefaultProject` (so these globs get linted at
// all) and `disableTypeChecked` (so they get linted with rules that don't
// need real type information - see the comment at that block for why).
const DEFAULT_PROJECT_FILE_GLOBS = [
  '*.config.{ts,mts,cts}',
  '*.config.mjs',
  '*.config.js',
  'eslint.config.ts',
  'knip.config.ts',
]

export const createBaseConfig = (options: SharedConfigOptions = {}) => {
  const tsconfigRootDir = options.tsconfigRootDir ?? process.cwd()

  return [
    globalIgnores([
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      // Stryker's mutant sandbox: a copy of src with instrumentation woven
      // through it. Linting it reports the instrumentation, not the code.
      '**/.stryker-tmp/**',
      '**/.next/**',
      '**/.astro/**',
      '**/.lighthouseci/**',
      '**/out/**',
      // Test fixtures are inputs, not code: a rule that reads the filesystem
      // needs deliberately malformed sample files on disk, and linting them
      // reports the very violations they exist to reproduce.
      '**/tests/fixtures/**',
      '**/__fixtures__/**',
    ]),
    // Scoped to JavaScript and TypeScript. Unscoped, ESLint's core
    // recommendations apply to every file a config touches, including the
    // Markdown, JSON and YAML that `data-files` adds - where a core rule that
    // reaches for `sourceCode.getAllComments()` throws rather than reporting,
    // taking the whole lint run down with a stack trace.
    { ...js.configs.recommended, files: SCRIPT_FILES },
    ...tseslint.configs.strictTypeChecked.map((config) => ({
      ...config,
      files: TYPESCRIPT_FILES,
    })),
    {
      files: TYPESCRIPT_FILES,
      settings: { tsconfigOptions: tsconfigOptions(tsconfigRootDir) },
      languageOptions: {
        parser: tseslint.parser,
        ecmaVersion: 2024,
        sourceType: 'module',
        parserOptions: {
          // allowDefaultProject lints DEFAULT_PROJECT_FILE_GLOBS with the
          // default compiler options instead of a real tsconfig project.
          // Entries must not contain `**` and are capped at 8 matched files
          // by typescript-eslint - both satisfied by these root-level globs.
          projectService: {
            allowDefaultProject: DEFAULT_PROJECT_FILE_GLOBS,
          },
          tsconfigRootDir,
        },
      },
      rules: TYPESCRIPT_RULES,
    },
    {
      // The default compiler options behind allowDefaultProject don't carry
      // the real tsconfig's module resolution and lib settings, so ordinary
      // imports here (even Node builtins like `node:path`) come back as
      // unresolved "error" types rather than their real types. Every rule
      // above that needs real type information (no-floating-promises,
      // no-misused-promises, switch-exhaustiveness-check, prefer-readonly,
      // and the strictTypeChecked rules from the block above this one) would
      // otherwise misfire on every import in these files. disableTypeChecked
      // only turns off rules that require type information; the purely
      // syntactic ones (no-explicit-any, consistent-type-imports, ...) still
      // apply.
      files: DEFAULT_PROJECT_FILE_GLOBS,
      ...tseslint.configs.disableTypeChecked,
    },
    ...createScriptRulesConfig(SCRIPT_FILES),
    // ── Declaration files ───────────────────────────────────────────────────
    // Augmenting a module or a global (`ImportMetaEnv`, `ProcessEnv`, a test
    // runner's matchers) merges with an existing interface. A `type` does not
    // merge, so the fix of consistent-type-definitions silently breaks the
    // augmentation. The other two rules reject what such a declaration has to
    // repeat from upstream: an empty extending interface and `any` generics.
    {
      files: ['**/*.d.{ts,mts,cts}'],
      rules: {
        '@typescript-eslint/consistent-type-definitions': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-empty-object-type': 'off',
      },
    },
    // ── dependency-cruiser's CommonJS config ────────────────────────────────
    // Every repo adopting the baseline's quality gates writes a
    // `.dependency-cruiser.cjs`: the tool loads CommonJS only, while the
    // shared factory is TypeScript, so the file is CJS in an otherwise ESM
    // project and reaches the factory through jiti. Without this it fails on
    // `__filename`/`require`/`module` as undefined globals. The matching
    // rule relaxation lives in the code-policy rule itself, so no order of
    // config composition can defeat it.
    {
      files: ['**/.dependency-cruiser.cjs'],
      languageOptions: {
        globals: {
          __filename: 'readonly',
          __dirname: 'readonly',
          module: 'writable',
          require: 'readonly',
        },
      },
    },
    prettier,
  ]
}
