import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { readWorkflows } from '../conformance/readWorkflows.mjs'
import { extendsGeneratedTsConfig } from '../legacy/extendsGeneratedTsConfig.mjs'
import { TSCONFIG_PACKAGE } from '../legacy/tsconfigPackage.mjs'
import { baselineScripts } from '../scaffold/baselineScripts.mjs'
import { ciWorkflow } from '../scaffold/ciWorkflow.mjs'
import { collectDeps } from '../scaffold/collectDeps.mjs'
import { hasTaduBacklog } from '../scaffold/hasTaduBacklog.mjs'
import { readManifest } from '../scaffold/readManifest.mjs'
import { inProject } from './inProject.mjs'
import { planWiringFiles } from './planWiringFiles.mjs'
import { profileFor } from './profileFor.mjs'

const TEMPLATES = fileURLToPath(new URL('../../templates/', import.meta.url))

// A template config is created only when the project has no file matching
// its pattern (and, for Prettier, no `prettier` key in package.json).
const CONFIGS = [
  // The Next.js config imports eslint.architecture.ts beside it.
  [
    'eslint.config.ts',
    /^eslint\.config\.[cm]?[jt]s$/,
    'eslint.architecture.ts',
  ],
  ['prettier.config.mjs', /^(?:prettier\.config\.|\.prettierrc)/],
  ['tsconfig.json', /^tsconfig\.json$/],
  ['commitlint.config.mjs', /^(?:commitlint\.config\.|\.commitlintrc)/],
]

/**
 * Everything a project that never adopted the baseline needs, from the
 * template of its framework: the catalog packages it does not declare, the
 * ESLint, Prettier, TypeScript and commitlint configs it lacks, the scripts
 * it does not define, the gate wiring files and, at the repository root
 * with no workflow yet, the CI workflow. Nothing that exists is replaced.
 * Throws when the framework has no single template: `--profile` decides.
 */
export async function planAdoption(ctx, finding, { profile } = {}) {
  const root = ctx.repo.root
  const project = ctx.project.path
  const directory = ctx.project.abs
  const manifest = await readManifest(directory)
  const deps = collectDeps(manifest)
  const chosen = profileFor(deps, profile)
  if (chosen.candidates) {
    throw new Error(
      `ambiguous profile: ${chosen.candidates.join(', ')}; pass --profile <template>`,
    )
  }
  const base = { check: finding.id, subject: finding.subject, project }
  const templates = resolve(TEMPLATES, chosen.template)
  const operations = []

  const generated = await extendsGeneratedTsConfig(directory)
  const packages = Object.entries(ctx.catalogs.npm)
    .filter(
      ([name]) =>
        deps[name] == null && !(generated && name === TSCONFIG_PACKAGE),
    )
    .map(([name, range]) => `${name}@${range}`)
  if (packages.length) {
    operations.push({ ...base, kind: 'command', action: 'add', packages })
  }

  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the project directory
  const present = await readdir(directory)
  const template = async (name) => {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- a file this package ships
      return await readFile(resolve(templates, `${name}.template`), 'utf8')
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  }
  for (const [name, pattern, companion] of CONFIGS) {
    if (present.some((file) => pattern.test(file))) continue
    if (name === 'prettier.config.mjs' && manifest.prettier != null) continue
    for (const file of companion ? [name, companion] : [name]) {
      const content = await template(file)
      if (content === null || present.includes(file)) continue
      operations.push({
        ...base,
        kind: 'file',
        path: inProject(project, file),
        edit: { type: 'create', content },
      })
    }
  }

  const scripts = {
    ...baselineScripts(),
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a file this package ships
    ...JSON.parse(await readFile(resolve(templates, 'scripts.json'), 'utf8')),
  }
  for (const [name, value] of Object.entries(scripts)) {
    // A script the project already defines is its own, whatever it runs.
    if (manifest.scripts?.[name] != null) continue
    operations.push({
      ...base,
      kind: 'file',
      path: inProject(project, 'package.json'),
      edit: {
        type: 'json-set',
        pointer: ['scripts', name],
        value,
        owned: false,
      },
    })
  }

  const tadu = await hasTaduBacklog(root)
  operations.push(
    ...(await planWiringFiles(
      { root, project, framework: chosen.framework, tadu },
      base,
    )),
  )
  // GitHub reads workflows at the repository root only, and a repository
  // that has any is wired by hand: a second pipeline would run beside it.
  if (project === '.' && !(await readWorkflows(root)).length) {
    operations.push({
      ...base,
      kind: 'file',
      path: '.github/workflows/ci.yml',
      edit: {
        type: 'create',
        content: ciWorkflow({
          hasBuild: Boolean(manifest.scripts?.build),
          tadu,
        }),
      },
    })
  }
  return operations
}
