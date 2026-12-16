import { parse } from 'yaml'

/**
 * The text of pnpm-workspace.yaml (null when absent) with `name` allowed to
 * run its install script. A decision the file already records, `false`
 * included, stays, and so does a file with pnpm 10's own list.
 */
export function allowBuild(text, name) {
  const line = `  ${name}: true\n`
  if (text === null) return `allowBuilds:\n${line}`
  const config = parse(text) ?? {}
  if (config.allowBuilds?.[name] !== undefined) return text
  if (config.onlyBuiltDependencies || config.ignoredBuiltDependencies) {
    return text
  }
  const block = /^allowBuilds:[\t ]*(?:#.*)?\r?\n/m.exec(text)
  if (!block) {
    return config.allowBuilds === undefined
      ? `${text.trimEnd()}\n\nallowBuilds:\n${line}`
      : null
  }
  const at = block.index + block[0].length
  return text.slice(0, at) + line + text.slice(at)
}
