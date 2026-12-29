/**
 * The lines of one section of an INI file, up to the next section, or null
 * when the file has no such section.
 */
export function iniSection(text, name) {
  const lines = text.split(/\r?\n/)
  const start = lines.findIndex((line) => line.startsWith(`[${name}]`))
  if (start === -1) return null
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => line.startsWith('['))
  return rest.slice(0, end === -1 ? rest.length : end).join('\n')
}
