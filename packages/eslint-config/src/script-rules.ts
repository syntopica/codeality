import importPlugin from 'eslint-plugin-import'
import unusedImports from 'eslint-plugin-unused-imports'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const promisePlugin = require('eslint-plugin-promise') as Record<
  string,
  unknown
>
// eslint-disable-next-line @typescript-eslint/no-require-imports
const regexp = require('eslint-plugin-regexp') as {
  configs: {
    'flat/recommended': {
      plugins: Record<string, unknown>
      rules: Record<string, unknown>
    }
  }
}
// eslint-disable-next-line @typescript-eslint/no-require-imports
const security = require('eslint-plugin-security') as {
  configs: {
    recommended: {
      plugins: Record<string, unknown>
      rules: Record<string, unknown>
    }
  }
}

/**
 * The rules that need no type information: imports, promises, regular
 * expressions, security. The base preset applies them to scripts and the Vue
 * preset to the scripts of components.
 */
export const createScriptRulesConfig = (files: string[]) => [
  {
    files,
    plugins: {
      import: importPlugin,
      'unused-imports': unusedImports,
    },
    settings: {
      'import/resolver': { typescript: true },
      // eslint-plugin-import defaults to ['.js', '.mjs', '.cjs'] for its
      // own cross-file export-map resolution (separate from the parser
      // ESLint itself uses). Without .ts/.tsx/.jsx listed here, every rule
      // that needs that resolution -- import/no-cycle included -- silently
      // treats every non-JS file as unresolvable and reports nothing.
      // Mirrors SCRIPT_FILES.
      'import/extensions': [
        '.js',
        '.jsx',
        '.mjs',
        '.cjs',
        '.ts',
        '.tsx',
        '.mts',
        '.cts',
      ],
    },
    rules: {
      // Neither is in eslint:recommended, and neither is in
      // strictTypeChecked: `==` against anything but null is a coercion
      // nobody wrote on purpose, and a console.log is a debugging statement
      // that reached production. `warn` and `error` stay allowed - they are
      // the ones that are meant to ship.
      eqeqeq: ['error', 'smart'],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-duplicates': 'error',
      'import/no-self-import': 'error',
      // No maxDepth: shallow caps miss exactly the long cycles that tangle
      // large codebases. `allowUnsafeDynamicCyclicDependency` stays off.
      'import/no-cycle': ['error', { ignoreExternal: true }],
      'unused-imports/no-unused-imports': 'error',
      '@typescript-eslint/no-unused-vars': 'off',
      'unused-imports/no-unused-vars': [
        'error',
        {
          args: 'after-used',
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  // ── Promise best practices ──────────────────────────────────────────────
  // (no-floating-promises in TS block already covers unhandled Promises)
  {
    files,
    plugins: { promise: promisePlugin },
    rules: {
      // prefer async/await over .then() chaining
      'promise/prefer-await-to-then': 'warn',
      // prefer async/await over callback patterns
      'promise/prefer-await-to-callbacks': 'warn',
      // no Promise inside .then() / .catch() (Promise hell)
      'promise/no-nesting': 'error',
      // no return Promise.resolve(x) inside .then() — redundant
      'promise/no-return-wrap': 'error',
      // resolve/reject param naming convention
      'promise/param-names': 'error',
    },
  },
  // ── Regular expressions ─────────────────────────────────────────────────
  // `security/detect-non-literal-regexp` below only notices that a pattern
  // came from a variable. This reads the pattern itself: catastrophic
  // backtracking (ReDoS) written as a literal, an always-true assertion, a
  // character class that does not match what it looks like, a useless flag.
  // A real security class, statically decidable, and with a low enough
  // false-positive rate that the recommended set is adopted as-is.
  {
    files,
    plugins: {
      regexp: regexp.configs['flat/recommended'].plugins['regexp'],
    },
    rules: { ...regexp.configs['flat/recommended'].rules },
  },
  // ── Security best practices ─────────────────────────────────────────────
  {
    files,
    plugins: { security: security.configs.recommended.plugins['security'] },
    rules: {
      // eval() with a variable — always dangerous
      'security/detect-eval-with-expression': 'error',
      // non-literal RegExp — potential ReDoS
      'security/detect-non-literal-regexp': 'warn',
      // fs calls with non-literal paths — potential path traversal
      'security/detect-non-literal-fs-filename': 'warn',
      // timing-attack-prone equality checks (passwords, tokens)
      'security/detect-possible-timing-attacks': 'warn',
      // Math.random() for security purposes
      'security/detect-pseudoRandomBytes': 'error',
      // detect-object-injection intentionally OFF — too many false positives
      // with normal bracket-notation array/object access
    },
  },
]
