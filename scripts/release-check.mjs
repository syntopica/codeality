#!/usr/bin/env node
// A release is not done when the version is bumped. This checks that every
// publishable package's package.json "version" is actually released:
//   - a git tag `<unscoped-name>@<version>` exists on origin, and is annotated
//   - that exact version exists on the npm registry
//   - CHANGELOG.md documents it (a `## <version>` or `## [<version>]` heading)
// The Dart packages (pubspec.yaml) are checked the same way against pub.dev,
// tagged `<name>-v<version>`. codeality-swift has no registry: its tag
// `codeality-swift-v<version>` is the release consumers build from.
// codeality-go is tagged `packages/codeality-go/v<version>`, which is what
// `go install ...@v<version>` resolves. codeality-py is checked against PyPI and
// tagged `codeality-py-v<version>`; cargo-baseline has no registry, its tag
// `cargo-baseline-v<version>` is what `cargo install --git` builds. A folder of
// packages/ that nothing here reads is printed, not passed over in silence.
//
// Deliberately NOT part of `check:ci`: it needs the network, and the commit
// that bumps a version legitimately precedes its tag and its publish. Run it
// after a release, or to audit what the repo claims to have shipped.
//
// Usage:
//   node scripts/release-check.mjs            check tags, registries and changelogs
//   node scripts/release-check.mjs --no-npm   skip the registries and origin (offline)

import { execFile } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { argv, exit } from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { changelogVersions } from './changelogVersions.mjs'
import { readManifestTable } from './readManifestTable.mjs'
import { readPypiVersions } from './readPypiVersions.mjs'
import { tagProblem } from './tagProblem.mjs'

const run = promisify(execFile)

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '..')
const PACKAGES_DIR = resolve(REPO_ROOT, 'packages')

async function readPackageJson(dir) {
  try {
    // `dir` comes from a directory listing of this repo's own packages/
    // folder, not untrusted input.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const pkg = JSON.parse(await readFile(resolve(dir, 'package.json'), 'utf8'))
    if (!pkg.name || !pkg.version || pkg.private) return null
    return { dir, name: pkg.name, version: pkg.version, registry: 'npm' }
  } catch {
    return null
  }
}

async function readPubspec(dir) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const text = await readFile(resolve(dir, 'pubspec.yaml'), 'utf8')
    const name = /^name:\s*(\S+)/m.exec(text)?.[1]
    const version = /^version:\s*(\S+)/m.exec(text)?.[1]
    if (!name || !version || /^publish_to:\s*none/m.test(text)) return null
    return { dir, name, version, registry: 'pub', tag: `${name}-v${version}` }
  } catch {
    return null
  }
}

async function readSwiftPackage(dir) {
  try {
    const path = resolve(dir, 'Sources/CodealitySwiftCore/PackageVersion.swift')
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const text = await readFile(path, 'utf8')
    const version = /packageVersion\s*=\s*"([^"]+)"/.exec(text)?.[1]
    if (!version) return null
    const name = 'codeality-swift'
    return { dir, name, version, registry: null, tag: `${name}-v${version}` }
  } catch {
    return null
  }
}

// A Go module in a subdirectory is released by the tag the Go toolchain
// resolves `@v<version>` to: `<directory>/v<version>`.
async function readGoModule(dir) {
  try {
    const path = resolve(dir, 'internal/version/number.go')
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const text = await readFile(path, 'utf8')
    const version = /Number\s*=\s*"([^"]+)"/.exec(text)?.[1]
    if (!version) return null
    const name = 'codeality-go'
    return {
      dir,
      name,
      version,
      registry: null,
      tag: `packages/${name}/v${version}`,
    }
  } catch {
    return null
  }
}

async function readPyproject(dir) {
  const pkg = await readManifestTable(dir, 'pyproject.toml', 'project')
  return (
    pkg && {
      ...pkg,
      registry: 'pypi',
      tag: `${basename(dir)}-v${pkg.version}`,
    }
  )
}

async function readCargoPackage(dir) {
  const pkg = await readManifestTable(dir, 'Cargo.toml', 'package')
  return pkg && { ...pkg, registry: null, tag: `${pkg.name}-v${pkg.version}` }
}

async function readPublishablePackages() {
  const entries = await readdir(PACKAGES_DIR, { withFileTypes: true })
  const packages = []
  const skipped = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const dir = resolve(PACKAGES_DIR, entry.name)
    const pkg =
      (await readPackageJson(dir)) ??
      (await readPubspec(dir)) ??
      (await readSwiftPackage(dir)) ??
      (await readGoModule(dir)) ??
      (await readPyproject(dir)) ??
      (await readCargoPackage(dir))
    if (pkg) packages.push(pkg)
    else skipped.push(entry.name)
  }
  packages.sort((a, b) => a.name.localeCompare(b.name))
  return { packages, skipped }
}

// Tag convention in this repo: the unscoped package name, e.g.
// `@syntopica/quality-config@0.1.0` is tagged `quality-config@0.1.0`.
function tagFor({ name, version, tag }) {
  return tag ?? `${name.replace(/^@[^/]+\//, '')}@${version}`
}

async function readGitTags() {
  const { stdout } = await run('git', ['tag', '--list'], { cwd: REPO_ROOT })
  return new Set(stdout.split('\n').filter(Boolean))
}

async function readOriginTags() {
  const { stdout } = await run(
    'git',
    ['ls-remote', '--tags', '--refs', 'origin'],
    { cwd: REPO_ROOT },
  )
  return new Set(
    stdout
      .split('\n')
      .filter(Boolean)
      .map((line) => line.split('\trefs/tags/')[1]),
  )
}

// A release tag should carry its own message and tagger. `git cat-file -t`
// answers `tag` for an annotated one and `commit` for a lightweight one,
// which is just a moving branch-like pointer with no record of who cut it.
// This is a warning, not a failure: the three lightweight tags cut on
// 2026-08-04 are already pushed, and a release tag is immutable.
async function readLightweightTags(tags) {
  const lightweight = []
  for (const tag of tags) {
    const { stdout } = await run('git', ['cat-file', '-t', tag], {
      cwd: REPO_ROOT,
    })
    if (stdout.trim() !== 'tag') lightweight.push(tag)
  }
  return lightweight.sort()
}

async function readNpmVersions(name) {
  try {
    const { stdout } = await run('npm', ['view', name, 'versions', '--json'], {
      cwd: REPO_ROOT,
    })
    const parsed = JSON.parse(stdout)
    return { versions: new Set([parsed].flat()) }
  } catch (err) {
    const output = `${err.stdout ?? ''}${err.stderr ?? ''}`
    if (output.includes('E404')) return { versions: new Set() }
    return { error: output.trim().split('\n').at(-1) ?? String(err) }
  }
}

async function readPubVersions(name) {
  try {
    const response = await fetch(`https://pub.dev/api/packages/${name}`)
    if (response.status === 404) return { versions: new Set() }
    if (!response.ok) return { error: `HTTP ${response.status}` }
    const body = await response.json()
    return { versions: new Set(body.versions.map((v) => v.version)) }
  } catch (err) {
    return { error: String(err.message) }
  }
}

const REGISTRIES = {
  npm: { label: 'npm', read: readNpmVersions },
  pub: { label: 'pub.dev', read: readPubVersions },
  pypi: { label: 'PyPI', read: readPypiVersions },
}

async function readChangelogVersions(dir) {
  let content
  try {
    // `dir` is a directory of this repo's own packages/ folder.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    content = await readFile(resolve(dir, 'CHANGELOG.md'), 'utf8')
  } catch {
    return null /* no CHANGELOG.md at all */
  }
  return changelogVersions(content)
}

async function checkPackage(pkg, { tags, checkNpm }) {
  const problems = []

  const untagged = tagProblem(tagFor(pkg), tags)
  if (untagged) problems.push(untagged)

  const registry = REGISTRIES[pkg.registry]
  if (checkNpm && registry) {
    const { versions, error } = await registry.read(pkg.name)
    if (error) problems.push(`${registry.label} lookup failed: ${error}`)
    else if (!versions.size) problems.push(`not published on ${registry.label}`)
    else if (!versions.has(pkg.version))
      problems.push(
        `${registry.label} has no ${pkg.version} (latest published: ${[...versions].at(-1)})`,
      )
  }

  const changelogVersions = await readChangelogVersions(pkg.dir)
  if (changelogVersions === null) problems.push('no CHANGELOG.md')
  else if (!changelogVersions.has(pkg.version))
    problems.push(`CHANGELOG.md has no \`## ${pkg.version}\` entry`)

  return problems
}

async function main() {
  const checkNpm = !argv.includes('--no-npm')
  const [{ packages, skipped }, local, remote] = await Promise.all([
    readPublishablePackages(),
    readGitTags(),
    checkNpm ? readOriginTags() : null,
  ])
  const tags = { local, remote }
  for (const name of skipped) {
    console.log(
      `release-check: skip  packages/${name} (private, or no manifest read here)`,
    )
  }

  let failed = false
  for (const pkg of packages) {
    const problems = await checkPackage(pkg, { tags, checkNpm })
    if (!problems.length) {
      console.log(`release-check: ok    ${pkg.name}@${pkg.version}`)
      continue
    }
    failed = true
    console.error(`release-check: FAIL  ${pkg.name}@${pkg.version}`)
    for (const problem of problems) console.error(`  - ${problem}`)
  }

  if (failed) {
    console.error(
      '\nEach failure means the repo claims a version it has not fully released.\n' +
        'Tag the release commit, publish it, or add the missing CHANGELOG entry.',
    )
    exit(1)
  }
  // Every tag in this repo is a release tag, and the point of the warning is
  // the next one, so this looks at the whole history rather than only the
  // versions currently declared in package.json.
  const lightweight = await readLightweightTags(local)
  if (lightweight.length) {
    console.warn(
      `\nrelease-check: ${lightweight.length} release tag(s) are lightweight, ` +
        'not annotated - they carry no message and no tagger:\n' +
        lightweight.map((tag) => `  - ${tag}`).join('\n') +
        '\n\nThese are already pushed and a release tag is immutable, so they ' +
        'stay as they are.\nCut the next one with `git tag -a <tag> -m "<message>"` ' +
        'so the history stops mixing both kinds.',
    )
  }

  console.log(
    `release-check: ${packages.length} packages fully released${
      checkNpm ? '' : ' (registries and origin not asked)'
    }.`,
  )
}

try {
  await main()
} catch (err) {
  console.error(err)
  exit(1)
}
