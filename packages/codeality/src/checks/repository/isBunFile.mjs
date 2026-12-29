import { readProjectFile } from '../../config/readProjectFile.mjs'

/** Whether `bun run <target>` runs a file rather than a package script. */
export async function isBunFile(root, target) {
  if (/\.(?:[cm]?[jt]sx?|json|sh|wasm|html)$/.test(target)) return true
  return (await readProjectFile(root, target).catch(() => null)) !== null
}
