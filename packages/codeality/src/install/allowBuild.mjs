import { parse } from 'yaml'

/**
 * The text of pnpm-workspace.yaml (null when absent) with `name` allowed to
 * run its install script. A decision the file already records, `false`
 * included, stays, and so does a file with pnpm 10's own list.
 */
export function allowBuild(text, name) {
  if (text === null) return `allowBuilds:\n  ${name}: true\n`
  const config = parse(text) ?? {}
  if (config.allowBuilds?.[name] !== undefined) return text
  if (config.onlyBuiltDependencies || config.ignoredBuiltDependencies) {
    return text
  }
  const block = /^allowBuilds:[\t ]*(?:#.*)?\r?\n/m.exec(text)
  if (!block) {
    return config.allowBuilds === undefined
      ? `${text.trimEnd()}\n\nallowBuilds:\n  ${name}: true\n`
      : null
  }
  const at = block.index + block[0].length
  // The indentation of the first entry, past any blank and comment lines; an
  // empty block is followed by a line at column zero, or by nothing.
  const indent = /^(?:[\t ]*(?:#.*)?\r?\n)*([\t ]+)/.exec(text.slice(at))?.[1]
  return `${text.slice(0, at)}${indent ?? '  '}${name}: true\n${text.slice(at)}`
}
