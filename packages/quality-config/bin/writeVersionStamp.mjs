import { writeFile } from 'node:fs/promises'

// Keys other ecosystems' tools keep in the same file are left as they are.
export async function writeVersionStamp(path, stamp, installed) {
  const next = { ...stamp }
  for (const { name, version } of installed) next[name] = version
  const sorted = Object.fromEntries(
    Object.entries(next).toSorted(([a], [b]) => a.localeCompare(b)),
  )
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  await writeFile(path, `${JSON.stringify(sorted, null, 2)}\n`)
}
