import { access, readdir, readFile } from 'node:fs/promises'
import { dirname, relative, resolve, sep } from 'node:path'

import { collectWorkspaceDeps } from '../legacy/collectWorkspaceDeps.mjs'
import { collectDeps } from '../scaffold/collectDeps.mjs'
import { readManifest } from '../scaffold/readManifest.mjs'
import { workspaceRoots } from '../scaffold/workspaceRoots.mjs'
import { isDartExample } from './isDartExample.mjs'
import { isModuleMarker } from './isModuleMarker.mjs'
import { listIgnoredDirectories } from './listIgnoredDirectories.mjs'

/**
 * Every project inside one repository, by manifest: package.json (npm),
 * pyproject.toml, pubspec.yaml, go.mod, Cargo.toml, Package.swift. A project
 * counts whether or not it adopted the baseline - `adopted` says which, read
 * with the markers the estate finders use - because the estate denominator
 * has to include what never adopted anything. Workspace members of an npm
 * root, and crates under a Cargo project, belong to that root. A package.json
 * that only sets the module type is not a project, and neither is a Dart
 * package's unadopted `example/`. The baseline's
 * own tools are not consumers of themselves. Nested repositories (a `.git`
 * below the root) are their own repositories, and directories git ignores
 * are build output; neither is entered.
 */
export async function detectProjects(repoRoot, { maxDepth = 3 } = {}) {
  // Every path below is inside the repository this command was pointed at:
  // reading it is the tool's job, not untrusted input.
  const text = async (dir, name) => {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      return await readFile(resolve(dir, name), 'utf8')
    } catch {
      return null
    }
  }
  const exists = async (dir, name) => {
    try {
      await access(resolve(dir, name))
      return true
    } catch {
      return false
    }
  }
  const skip = new Set(['node_modules', 'build', 'dist', 'target'])
  // A directory git ignores is build output or a local copy, never a
  // project of this repository.
  const ignored = await listIgnoredDirectories(repoRoot)
  const npmMembers = new Set()
  const rustRoots = []
  const projects = []
  const add = (dir, ecosystem, adopted) =>
    projects.push({
      path: relative(repoRoot, dir) || '.',
      ecosystem,
      adopted,
    })

  const inspect = async (dir) => {
    if (!npmMembers.has(dir) && (await exists(dir, 'package.json'))) {
      const members = await workspaceRoots(dir)
      for (const member of members) npmMembers.add(member)
      let deps = {}
      let marker = false
      try {
        const manifest = await readManifest(dir)
        // The root of a workspace is a project however little it declares.
        marker = members.length === 0 && isModuleMarker(manifest)
        deps = {
          ...(await collectWorkspaceDeps(dir)),
          ...collectDeps(manifest),
        }
      } catch {
        /* an unreadable package.json is still a project, not adopted */
      }
      if (!marker) {
        add(
          dir,
          'npm',
          Object.keys(deps).some(
            (name) =>
              name.startsWith('@syntopica/') ||
              name === 'eslint-plugin-code-policy',
          ),
        )
      }
    }
    const pyproject = await text(dir, 'pyproject.toml')
    if (
      pyproject != null &&
      !/^name = "syntopica-codeality-py"/m.test(pyproject)
    ) {
      add(dir, 'python', pyproject.includes('syntopica-codeality-py'))
    }
    const pubspec = await text(dir, 'pubspec.yaml')
    if (
      pubspec != null &&
      !/^name:\s*codeality_(?:dart|lints)\s*$/m.test(pubspec)
    ) {
      const adopted = /^\s+codeality_lints:/m.test(pubspec)
      const example =
        !adopted &&
        isDartExample(dir, pubspec, await text(dirname(dir), 'pubspec.yaml'))
      if (!example) add(dir, 'dart', adopted)
    }
    const goMod = await text(dir, 'go.mod')
    if (goMod != null && !/^module\s+\S+\/codeality-go$/m.test(goMod)) {
      add(dir, 'go', await exists(dir, 'codeality-go.yaml'))
    }
    const cargo = await text(dir, 'Cargo.toml')
    const inRust = rustRoots.some((root) => dir.startsWith(root + sep))
    const isTool = (manifest) =>
      /^name\s*=\s*"cargo-baseline"/m.test(manifest ?? '')
    // A workspace manifest whose members are all the tool is the tool's own
    // workspace (this repository's root), not a consumer.
    const members = [
      ...(/^members\s*=\s*\[([^\]]*)\]/m.exec(cargo ?? '')?.[1] ?? '').matchAll(
        /"([^"]+)"/g,
      ),
    ].map((match) => match[1])
    const toolWorkspace =
      members.length > 0 &&
      (
        await Promise.all(
          members.map(async (member) =>
            isTool(await text(resolve(dir, member), 'Cargo.toml')),
          ),
        )
      ).every(Boolean)
    if (cargo != null && !inRust && !isTool(cargo) && !toolWorkspace) {
      rustRoots.push(dir)
      add(dir, 'rust', await exists(dir, 'baseline.toml'))
    }
    const swift = await text(dir, 'Package.swift')
    const swiftConfig = await exists(dir, 'codeality-swift.yaml')
    // An app built by Xcode (or Flutter) has no Package.swift; its
    // codeality-swift.yaml is what marks it, as baseline-estate reads it.
    if (
      (swift != null || swiftConfig) &&
      !/name:\s*"codeality-swift"/.test(swift ?? '')
    ) {
      add(dir, 'swift', swiftConfig)
    }
  }

  const walk = async (dir, depth) => {
    if (depth > 0 && (await exists(dir, '.git'))) return
    await inspect(dir)
    if (depth >= maxDepth) return
    let entries
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    const dirs = entries
      .filter(
        (entry) =>
          entry.isDirectory() &&
          !/^[._]/.test(entry.name) &&
          !skip.has(entry.name) &&
          !ignored.has(`${relative(repoRoot, resolve(dir, entry.name))}/`),
      )
      .map((entry) => entry.name)
      .sort()
    for (const name of dirs) await walk(resolve(dir, name), depth + 1)
  }
  await walk(repoRoot, 0)

  return projects.sort((a, b) =>
    a.path === b.path
      ? a.ecosystem.localeCompare(b.ecosystem)
      : a.path < b.path
        ? -1
        : 1,
  )
}
