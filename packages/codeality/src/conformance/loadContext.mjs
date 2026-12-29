import { access, readFile } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'

import { parse } from 'jsonc-parser'

import { stripBom } from '../config/stripBom.mjs'
import { readCatalogs } from '../npm/readCatalogs.mjs'
import { resolveCatalogSpecifiers } from '../npm/resolveCatalogSpecifiers.mjs'
import { repositoryRoot } from '../python/repositoryRoot.mjs'
import { collectDeps } from '../scaffold/collectDeps.mjs'
import { readManifest } from '../scaffold/readManifest.mjs'
import { workspaceRoots } from '../scaffold/workspaceRoots.mjs'
import { readWorkflows } from './readWorkflows.mjs'

const TEST_CONFIGS = [
  'vitest.config.ts',
  'vitest.config.mts',
  'vitest.config.js',
  'vitest.config.mjs',
  'vite.config.ts',
  'vite.config.mts',
  'vite.config.js',
  'vite.config.mjs',
  'jest.config.ts',
  'jest.config.js',
  'jest.config.mjs',
  'jest.config.cjs',
]

/**
 * Everything the conformance checks read, gathered once.
 *
 * Each check is a pure function of this object, which is what makes the suite
 * cheap enough to run over the whole estate: one pass over a repository's
 * files, then ten checks against the result.
 */
export async function loadContext(root, versions) {
  const manifest = await readManifest(root)

  // Workspace manifests first so the root's own entry wins a version clash and
  // the report names the version the repo installs at its top level. Without
  // this, a monorepo that declares the baseline per workspace reads as having
  // none of it - which is how consumer-y, running the whole toolchain, was
  // told it had nothing installed.
  const deps = {}
  const catalogs = await readCatalogs(root)
  const resolved = (specifiers) =>
    resolveCatalogSpecifiers(specifiers, catalogs).deps
  const members = []
  const memberTests = []
  for (const workspace of await workspaceRoots(root)) {
    try {
      const member = await readManifest(workspace)
      Object.assign(deps, collectDeps(member))
      members.push(member.scripts ?? {})
      const testConfig = await findTestConfig(workspace)
      if (testConfig) {
        const dir = relative(root, workspace).split(sep).join('/')
        memberTests.push({
          deps: resolved({
            ...collectDeps(manifest),
            ...collectDeps(member),
          }),
          testConfig: { ...testConfig, name: `${dir}/${testConfig.name}` },
        })
      }
    } catch {
      /* a directory without a manifest is not a workspace */
    }
  }
  Object.assign(deps, collectDeps(manifest))

  const scripts = manifest.scripts ?? {}
  const repository = await repositoryRoot(root)
  const judged = resolveCatalogSpecifiers(deps, catalogs)

  return {
    root,
    nested: repository !== resolve(root),
    manifest,
    scripts,
    members,
    memberTests,
    deps: judged.deps,
    catalogued: judged.catalogued,
    catalogFile: catalogs?.path,
    versions,
    runners: await readRunners(root, scripts),
    tsconfigs: await readTsconfigs(root),
    // GitHub reads workflows only at the repository root, so a project nested
    // in it is gated from there.
    workflows: await readWorkflows(repository),
    testConfig: await findTestConfig(root),
    hooks: { installed: await hooksInstalled(root) },
  }
}

// Git hooks belong to the repository, not to the directory the check runs in.
// A template or workspace nested inside a repo shares its hooks, so looking
// only at `<root>/.git` reports every one of them as unwired - eight
// templates, all of them covered by the hooks installed at the repo root.
async function hooksInstalled(root) {
  let dir = root
  for (;;) {
    if (await exists(resolve(dir, '.git'))) {
      return exists(resolve(dir, '.git/hooks/pre-commit'))
    }
    const parent = resolve(dir, '..')
    if (parent === dir) return false
    dir = parent
  }
}

// A local file a script hands its steps to, rather than chaining them inline.
// Only paths that appear in a script command are read, and only files that
// exist - this walks nothing and guesses nothing.
const RUNNER_PATH =
  /(?:\bnode\s+|\bbash\s+|\bsh\s+)([\w./-]+\.(?:mjs|cjs|js|ts|sh))\b/g

async function readRunners(root, scripts) {
  const runners = {}
  for (const command of Object.values(scripts)) {
    if (typeof command !== 'string') continue
    for (const match of command.matchAll(RUNNER_PATH)) {
      const path = match[1].replace(/^\.\//, '')
      // A path that climbs out of the project is not this project's runner.
      if (path.startsWith('../') || Object.hasOwn(runners, path)) continue
      try {
        // eslint-disable-next-line security/detect-non-literal-fs-filename
        runners[path] = await readFile(resolve(root, path), 'utf8')
      } catch {
        /* named but not present: nothing to follow */
      }
    }
  }
  return runners
}

// tsconfig permits comments and trailing commas. A file this cannot parse contributes `null`, never a guess.
async function parseTsconfig(path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const raw = stripBom(await readFile(path, 'utf8'))
    const errors = []
    const parsed = parse(raw, errors, { allowTrailingComma: true })
    return errors.length ? null : parsed
  } catch {
    return null
  }
}

// The root tsconfig and, when it is solution-style, the projects it
// references. Each leaf carries the reference as the root spells it (what a
// `type-check` script would name) and the config file it resolves to - `tsc`
// accepts either a directory holding a tsconfig.json or the file itself.
async function readTsconfigs(root) {
  const parsed = await parseTsconfig(resolve(root, 'tsconfig.json'))
  if (!parsed) return null

  const solution =
    Array.isArray(parsed.files) &&
    parsed.files.length === 0 &&
    parsed.include === undefined &&
    Array.isArray(parsed.references)

  const leaves = []
  if (solution) {
    for (const entry of parsed.references) {
      if (typeof entry?.path !== 'string') continue
      const reference = entry.path.replace(/^\.\//, '')
      const viaDirectory = await exists(
        resolve(root, reference, 'tsconfig.json'),
      )
      const config = viaDirectory ? `${reference}/tsconfig.json` : reference
      leaves.push({
        reference,
        config,
        parsed: await parseTsconfig(resolve(root, config)),
      })
    }
  }

  return { root: parsed, solution, leaves }
}

async function findTestConfig(root) {
  for (const name of TEST_CONFIGS) {
    const path = resolve(root, name)
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      return { name, path, text: await readFile(path, 'utf8') }
    } catch {
      /* next candidate */
    }
  }
  return null
}

async function exists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}
