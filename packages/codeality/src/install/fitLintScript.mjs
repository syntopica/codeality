import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'

/**
 * A template's `eslint <folders> <flags>` script with only the folders the
 * project has, or `.` when it has none of them: ESLint fails on a folder
 * that does not exist. What runs before it, such as a type generator, stays.
 */
export async function fitLintScript(script, directory) {
  const steps = script.split(' && ')
  const [command, ...rest] = steps.pop().split(' ')
  const flags = rest.findIndex((part) => part.startsWith('--'))
  const folders = flags === -1 ? rest : rest.slice(0, flags)
  const present = []
  for (const folder of folders) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a folder a template of this package names
    const found = await stat(resolve(directory, folder)).catch(() => null)
    if (found?.isDirectory()) present.push(folder)
  }
  const eslint = [
    command,
    ...(present.length ? present : ['.']),
    ...rest.slice(folders.length),
  ].join(' ')
  return [...steps, eslint].join(' && ')
}
