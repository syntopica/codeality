#!/usr/bin/env node
/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/ or packages/codeality/templates, or the --from/--to a test passes */
// `codeality install` adopts a project from the template of its framework,
// and a published package cannot read `templates/` at the repository root.
// This copies the files install creates (the ESLint, Prettier, TypeScript and
// commitlint configs), the scripts it adds and the devDependencies each of
// those needs (tools.json) from each template into
// packages/codeality/templates/<name>/, so there is still one source of truth.
//
// Usage:
//   node scripts/sync-install-templates.mjs          write the copies
//   node scripts/sync-install-templates.mjs --check  fail (exit 1) if any is stale; used in CI
//   --from <dir> --to <dir>                          other directories (tests)

import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { argv, exit } from 'node:process'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const option = (name, fallback) =>
  argv.includes(name) ? resolve(argv[argv.indexOf(name) + 1]) : fallback
const from = option('--from', resolve(REPO_ROOT, 'templates'))
const to = option('--to', resolve(REPO_ROOT, 'packages/codeality/templates'))
const check = argv.includes('--check')

const FILES = [
  'eslint.config.ts',
  // The Next.js config imports it; a config without it does not load.
  'eslint.architecture.ts',
  'prettier.config.mjs',
  'tsconfig.json',
  'commitlint.config.mjs',
]
const SCRIPTS = ['lint', 'type-check', 'format', 'format:check', 'test']

// The template devDependencies each created config or script needs to run.
// Packages the version catalog already adds (workspace: here) are left out.
const ESLINT =
  /^(?:eslint$|eslint-|@eslint\/|globals$|typescript$|typescript-eslint$)|\/eslint(?:-plugin)?|-eslint-parser$/
const PRETTIER = /^prettier(?:$|-)/
const TYPES = /^(?:typescript$|@typescript\/native$|vue-tsc$|@astrojs\/check$)/
const TOOLS = {
  'eslint.config.ts': ESLINT,
  'prettier.config.mjs': PRETTIER,
  'tsconfig.json': /^@types\/(?:node|react|react-dom)$/,
  lint: /^(?:eslint|typescript)$/,
  'type-check': TYPES,
  format: /^prettier$/,
  'format:check': /^prettier$/,
  test: /^(?:vitest|@vitest\/coverage-v8)$/,
}

async function readOptional(path) {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

const wanted = new Map()
for (const entry of await readdir(from, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const manifest = await readOptional(resolve(from, entry.name, 'package.json'))
  if (manifest === null) continue
  for (const file of FILES) {
    const text = await readOptional(resolve(from, entry.name, file))
    // `.template`, so no tool takes a copy for a live config of the package:
    // ESLint resolves the nearest eslint.config.* to the file it lints.
    if (text !== null) wanted.set(`${entry.name}/${file}.template`, text)
  }
  const { scripts = {}, devDependencies = {} } = JSON.parse(manifest)
  const tools = Object.entries(TOOLS)
    .filter(
      ([name]) => scripts[name] || wanted.has(`${entry.name}/${name}.template`),
    )
    .map(([name, pattern]) => [
      name,
      Object.fromEntries(
        Object.entries(devDependencies).filter(
          ([dependency, range]) =>
            pattern.test(dependency) && !range.startsWith('workspace:'),
        ),
      ),
    ])
  wanted.set(
    `${entry.name}/tools.json`,
    `${JSON.stringify(Object.fromEntries(tools), null, 2)}\n`,
  )
  wanted.set(
    `${entry.name}/scripts.json`,
    `${JSON.stringify(
      Object.fromEntries(
        SCRIPTS.filter((name) => scripts[name]).map((name) => [
          name,
          scripts[name],
        ]),
      ),
      null,
      2,
    )}\n`,
  )
}

const present = new Set()
for (const entry of await readdir(to, {
  recursive: true,
  withFileTypes: true,
}).catch(() => [])) {
  if (!entry.isFile()) continue
  present.add(
    resolve(entry.parentPath, entry.name)
      .slice(to.length + 1)
      .replaceAll('\\', '/'),
  )
}

const stale = []
for (const [path, text] of wanted) {
  if ((await readOptional(resolve(to, path))) !== text) stale.push(path)
}
const extra = [...present].filter((path) => !wanted.has(path))

if (check) {
  for (const path of [...stale, ...extra]) {
    console.error(`sync-install-templates: ${path} is stale`)
  }
  if (stale.length + extra.length) {
    console.error('Run `pnpm sync-install-templates` and commit the result.')
    exit(1)
  }
  console.log('sync-install-templates: the install templates are current.')
} else {
  for (const path of stale) {
    await mkdir(dirname(resolve(to, path)), { recursive: true })
    await writeFile(resolve(to, path), wanted.get(path))
    console.log(`sync-install-templates: wrote ${path}`)
  }
  for (const path of extra) {
    await rm(resolve(to, path))
    console.log(`sync-install-templates: removed ${path}`)
  }
  console.log('sync-install-templates: done.')
}
