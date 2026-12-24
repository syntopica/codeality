#!/usr/bin/env node
// The licences a package would ship, checked against an allowlist.
//
// Usage:
//   baseline-licenses [dir]
//
// Scoped to one package's *production* closure - its `dependencies` and
// installed `optionalDependencies`, and theirs, transitively. Development
// dependencies are excluded on purpose: a copyleft test runner is not
// distributed and is not a licence question, while a copyleft transitive
// runtime dependency of an MIT package is.
//
// `pnpm licenses list` is not the data source. Inside a workspace it reports
// the whole store - 986 packages for a config package with eight direct
// dependencies - so it cannot answer the only question that matters here.
// Walking the closure from the manifest can.
//
// Six packages in this repository publish to npm under MIT. Nothing verified
// that a transitive dependency had not introduced a copyleft licence into that
// tree. It had not, today: the four copyleft packages in the workspace
// (sharp-libvips, axe-core, lightningcss, node-forge) are all reached through
// templates and dev tooling. Nothing would have noticed if that changed.
import { resolve } from 'node:path'
import { argv, cwd, exit } from 'node:process'
import { isPermissiveLicense } from './isPermissiveLicense.mjs'
import { productionClosure } from './productionClosure.mjs'
import { readWaivers } from './readWaivers.mjs'

const ALLOWLIST_FILE = '.baseline-licenses.json'
const root = resolve(cwd(), argv[2] ?? '.')
const today = new Date().toISOString().slice(0, 10)

let allowlist
let closure
try {
  allowlist = await readWaivers(resolve(root, ALLOWLIST_FILE))
  closure = await productionClosure(root)
} catch (error) {
  console.error(`baseline-licenses: ${error.message}`)
  exit(2)
}

const findings = []
const waived = []
const stale = []

for (const item of [
  ...closure.missing.map((entry) => ({ ...entry, license: 'not installed' })),
  ...closure.packages
    .filter((entry) => !entry.own && !isPermissiveLicense(entry.license))
    .map((entry) => ({ ...entry, license: entry.license ?? 'no licence' })),
]) {
  const entry = Object.hasOwn(allowlist, item.name)
    ? allowlist[item.name]
    : undefined
  if (!entry) findings.push(item)
  else if (entry.expires < today) stale.push({ ...item, entry })
  else waived.push({ ...item, entry })
}

for (const item of waived) {
  console.log(
    `waived   ${item.license} ${item.name}  (expires ${item.entry.expires})\n` +
      `         ${item.entry.reason}`,
  )
}
for (const item of stale) {
  console.error(
    `EXPIRED  ${item.license} ${item.name}  (expired ${item.entry.expires})\n` +
      `         ${item.entry.reason}\n         Re-check it, then renew or remove it.`,
  )
}
for (const item of findings) {
  console.error(
    `FAIL     ${item.license} ${item.name}\n` +
      `         reached via ${item.via}\n` +
      (closure.missing.some(({ via }) => via === item.via)
        ? '         Its licence cannot be read. Install the dependencies first.'
        : '         Not a permissive licence. Replace the dependency, or record ' +
          `the decision in ${ALLOWLIST_FILE} with a reason and an expiry.`),
  )
}

console.log(
  `\nbaseline-licenses: ${closure.packages.length} production dependencies, ` +
    `${findings.length} unreviewed, ${stale.length} expired, ${waived.length} waived.`,
)
if (findings.length + stale.length) exit(1)
