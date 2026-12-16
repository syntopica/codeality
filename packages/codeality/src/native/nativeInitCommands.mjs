import { NATIVE_TOOLS } from './nativeTools.mjs'

/**
 * The commands that print the plan of an ecosystem's `init` for the project
 * at `abs`; the last one prints it. `--check` keeps every one of them from
 * writing to the project. Python, Dart and Go fetch the release `version`
 * into a cache (`scratch` for Dart, whose global activation would otherwise
 * replace the person's own); Swift and Rust run the tool on PATH.
 */
export function nativeInitCommands(ecosystem, { abs, version, scratch }) {
  const { name } = NATIVE_TOOLS[ecosystem]
  const flags = ['--check', '--json', '--ci']
  if (ecosystem === 'python') {
    const tool = ['uvx', '--from', `${name}==${version}`, 'codeality-py']
    return [
      { argv: [...tool, 'init', '--project', abs, ...flags], cwd: scratch },
    ]
  }
  if (ecosystem === 'dart') {
    const pub = ['dart', 'pub', 'global']
    const at = { cwd: scratch, env: { PUB_CACHE: scratch } }
    return [
      { argv: [...pub, 'activate', name, version], ...at },
      {
        argv: [...pub, 'run', name, 'init', '--project', abs, ...flags],
        ...at,
      },
    ]
  }
  if (ecosystem === 'go') {
    const tool = `${name}/cmd/codeality-go@v${version}`
    return [{ argv: ['go', 'run', tool, 'init', ...flags], cwd: abs }]
  }
  if (ecosystem === 'swift') {
    return [{ argv: [name, 'init', '--project', abs, ...flags], cwd: scratch }]
  }
  return [{ argv: [name, 'baseline', 'init', abs, ...flags], cwd: scratch }]
}
