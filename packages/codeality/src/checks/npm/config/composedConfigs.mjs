/**
 * The npm tool configs that must build on the one the baseline ships:
 * `files` matches every name the tool loads, `key` is its package.json
 * alternative, `composes` is what the config has to mention, and `create` is
 * the file `install` writes when there is none. The former `@busirocket` scope
 * still composes them; that it is out of date is `npm:packages`' finding.
 */
export const COMPOSED_CONFIGS = [
  {
    subject: 'prettier',
    files: /^(?:\.prettierrc(?:\.\w+)?|prettier\.config\.\w+)$/,
    key: 'prettier',
    composes: /@(?:syntopica|busirocket)\/prettier-config/,
    create: 'prettier.config.mjs',
  },
  {
    subject: 'knip',
    files: /^(?:knip\.(?:config\.\w+|jsonc?)|\.knip\.jsonc?)$/,
    key: 'knip',
    composes: /@(?:syntopica|busirocket)\/quality-config/,
    create: 'knip.config.ts',
  },
  {
    subject: 'dependency-cruiser',
    files: /^\.dependency-cruiser\.\w+$/,
    key: null,
    composes: /@(?:syntopica|busirocket)\/quality-config/,
    create: '.dependency-cruiser.cjs',
  },
  {
    subject: 'commitlint',
    files: /^(?:commitlint\.config\.\w+|\.commitlintrc(?:\.\w+)?)$/,
    key: 'commitlint',
    composes:
      /@(?:syntopica|busirocket)\/quality-config|@commitlint\/config-conventional/,
    create: 'commitlint.config.mjs',
    repositoryOnly: true,
  },
]
