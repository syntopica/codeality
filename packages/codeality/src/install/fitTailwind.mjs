const PRESET = /cssConfigPath: '\.\/([^']+)'/
const BLOCK =
  / {2}\.\.\.createTailwindConfig\([^\n]*\n {2}\{\n[\s\S]*?\n {2}\},\n/
const PATH_IMPORT = /^import path from 'node:path'\n\n?/m

/**
 * A template's ESLint config fitted to a project: its Tailwind entry pointed
 * at `css`, or the whole Tailwind layer removed when `css` is null. ESLint
 * does not start when the stylesheet it names is missing.
 */
export function fitTailwind(config, css) {
  const shipped = PRESET.exec(config)?.[1]
  if (!shipped) return config
  if (css)
    return config.replaceAll(shipped, css.replaceAll("'", String.raw`\'`))
  const rest = config
    .replace(BLOCK, '')
    .replace(/^import \{ createTailwindConfig \}[^\n]*\n/m, '')
    .replace(/ (?:→|->) tailwind\b/, '')
  return rest.includes('path.') ? rest : rest.replace(PATH_IMPORT, '')
}
