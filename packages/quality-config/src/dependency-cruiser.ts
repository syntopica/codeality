import type { IConfiguration, IForbiddenRuleType } from 'dependency-cruiser'

import { moduleBoundaryRules } from './moduleBoundaryRules'
import { NUXT_ORPHAN_EXEMPTIONS } from './NUXT_ORPHAN_EXEMPTIONS'
import { usesNuxt } from './usesNuxt'

// Next.js App Router file conventions. Next loads each of these by filename at
// build or request time, so nothing imports them and having no importer is
// their normal state rather than a defect.
const NEXT_FILE_CONVENTIONS =
  'page|layout|loading|error|global-error|not-found|template|default|route|sitemap|robots|manifest|icon|apple-icon|opengraph-image|twitter-image'

// Orphan exemptions that hold at either scope. Every pattern is anchored on a
// path segment rather than the repo root, so it matches whether the cruise runs
// from the repo root or from inside a single workspace.
//
// **Every pattern here goes through safe-regex, and a single rejection disables
// the whole rule.** dependency-cruiser reports
// `rule ... has an unsafe regular expression. Bailing out.` and stops checking
// orphans altogether - it does not skip the offending pattern and keep the
// rest, so a careless addition turns the gate off while still exiting 0 on a
// clean tree. Nested quantifiers are what trip it: `(^|/)app/(.*/)?(page)\.tsx$`
// is rejected for the `(.*/)?` group, which is why the two Next patterns below
// are split into a direct-child form and a nested form instead of using one
// optional-directory group.
const ORPHAN_EXEMPTIONS = [
  '(^|/)\\.[^/]+\\.(js|cjs|mjs|ts|json)$',
  // Declaration files of every extension: `.d.ts`, and the `.d.mts`/`.d.cts`
  // a package ships beside an `.mjs`/`.cjs` entry point. They carry types, not
  // modules, so nothing imports them.
  '\\.d\\.[cm]?ts$',
  '(^|/)tsconfig\\.json$',
  // Framework/tooling config files: loaded directly by that tool's own
  // runtime, never imported by application code. Being an orphan in the module
  // graph is their normal state, not a defect.
  '(^|/)(babel|webpack|vite|vitest|eslint|knip|prettier|tsup|astro|next|nuxt|commitlint|stryker|lighthouse)\\.config\\.(js|cjs|mjs|ts)$',
  // Next.js App Router file conventions, in two forms: directly under `app/`,
  // and nested at any depth below it. The nested one requires the trailing
  // slash so that `app/blog/mypage.tsx` is not read as a `page.tsx`.
  `(^|/)app/(${NEXT_FILE_CONVENTIONS})\\.tsx?$`,
  `(^|/)app/.*/(${NEXT_FILE_CONVENTIONS})\\.tsx?$`,
  // Next 16 renamed `middleware.ts` to `proxy.ts`; both are loaded by the same
  // filename convention, and a project has one or the other. The `(^|/)` prefix
  // covers `src/proxy.ts` as well as a root-level one.
  '(^|/)(middleware|proxy)\\.ts$',
  // Nuxt file-convention entry points: app.vue is the framework's root
  // component and everything under pages/ is resolved by Nuxt's file-based
  // router. Both are loaded directly by Nuxt's build/runtime, not by any
  // application import (verified with `depcruise --output-type json`: zero
  // dependencies AND zero dependents), so having no importer is their normal
  // state.
  '(^|/)app/(app\\.vue$|pages/)',
  // ESLint rule test fixtures: read from disk by filename in RuleTester cases,
  // never imported as real modules. Being unreferenced in the graph is their
  // intended state.
  '(^|/)tests/fixtures/',
]

// Rules that need the whole resolved graph and cannot be split per workspace:
// a cycle or a packages -> templates edge can span two workspaces, and
// `no-dev-dep-in-production-code` matches on a repo-relative path prefix.
const REPO_SCOPE_RULES: IForbiddenRuleType[] = [
  {
    name: 'no-circular',
    severity: 'error',
    comment:
      'Cycles make modules impossible to reason about or test in isolation.',
    from: {},
    to: { circular: true },
  },
  {
    name: 'packages-must-not-depend-on-templates',
    severity: 'error',
    comment:
      'Templates are scaffolding output. A shared package reaching into one inverts the dependency.',
    from: { path: '^packages/' },
    to: { path: '^templates/' },
  },
  {
    name: 'no-dev-dep-in-production-code',
    severity: 'warn',
    comment:
      'A devDependency imported by shipped code will be missing at runtime for consumers.',
    from: { path: '^packages/[^/]+/src/', pathNot: '\\.(test|spec)\\.ts$' },
    to: {
      dependencyTypes: ['npm-dev'],
      dependencyTypesNot: ['type-only', 'npm-peer'],
    },
  },
  {
    name: 'no-deprecated-core',
    severity: 'error',
    comment: 'Deprecated Node core modules are removed in future majors.',
    from: {},
    to: { dependencyTypes: ['core'], path: '^(punycode|domain|sys)$' },
  },
]

/**
 * Graph-level architecture rules. Complements ESLint: `import/no-cycle` runs
 * per file and cannot resolve across package boundaries, while this runs over
 * the whole resolved module graph.
 *
 * `scope: 'repo'` (the default) cruises the whole repository and owns every
 * rule that needs the full graph. `scope: 'workspace'` cruises one workspace
 * and owns only the orphan check, the one rule whose correctness depends on
 * alias resolution.
 *
 * A workspace-scoped cruise needs a `--ts-config` whose `paths` are written
 * relative to the workspace root: dependency-cruiser resolves them against the
 * current working directory rather than against the config file that declares
 * them, so a config that lives one directory down (a framework-generated one,
 * for instance) mis-resolves every alias.
 *
 * `orphanExemptions` adds project-specific `no-orphans` exemptions on top of
 * the framework-convention ones built in here. Use it for directories a
 * repo-wide run cannot judge - typically a workspace whose path aliases only
 * resolve under its own tsconfig, cruised separately at `scope: 'workspace'`.
 *
 * `moduleRoots` (opt-in) names directories whose children are modules, such
 * as `src/features`: a module may reach another only through its `index`.
 */
export const createDepCruiserConfig = (
  options: {
    tsConfigPath?: string
    scope?: 'repo' | 'workspace'
    orphanExemptions?: string[]
    moduleRoots?: string[]
  } = {},
): IConfiguration => ({
  forbidden: [
    {
      name: 'no-orphans',
      severity: 'error',
      comment:
        'A module nothing imports and that is not an entry point is dead weight.',
      from: {
        orphan: true,
        pathNot: [
          ...ORPHAN_EXEMPTIONS,
          ...(usesNuxt() ? NUXT_ORPHAN_EXEMPTIONS : []),
          ...(options.orphanExemptions ?? []),
        ],
      },
      to: {},
    },
    ...(options.scope === 'workspace' ? [] : REPO_SCOPE_RULES),
    ...moduleBoundaryRules(options.moduleRoots ?? []),
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: {
      // `.venv` is here because a Python workspace vendors JavaScript: urllib3
      // ships an Emscripten fetch worker, and cruising a repository that holds
      // a uv project reported four of those as orphan modules - errors about
      // files the repository does not own and cannot remove.
      path: [
        '(^|/)(dist|\\.next|\\.nuxt|\\.output|\\.astro|\\.venv|target)/',
        // The scripts of an HTML report, not the folder name: skipping a
        // feature folder called `coverage` also hid its imports, and what only
        // it used was reported as an orphan.
        '(^|/)coverage/.*(sorter|prettify|block-navigation|theme)\\.js$',
      ],
    },
    tsPreCompilationDeps: true,
    tsConfig: options.tsConfigPath
      ? { fileName: options.tsConfigPath }
      : undefined,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.vue'],
    },
  },
})
