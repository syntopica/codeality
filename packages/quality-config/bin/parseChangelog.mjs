import { trackCodeFences } from './trackCodeFences.mjs'

const VERSION_HEADING = /^## \[?(\d+\.\d+\.\d+)\]?/

// Splits a changelog into released sections. `## [Unreleased]` and any heading
// without a version number end the previous section and start none.
export function parseChangelog(text) {
  const sections = []
  let current = null
  const isCode = trackCodeFences()
  for (const line of text.split('\n')) {
    const code = isCode(line)
    if (!code && line.startsWith('## ')) {
      const version = VERSION_HEADING.exec(line)?.[1]
      current = version ? { version, lines: [] } : null
      if (current) sections.push(current)
    } else if (current) {
      current.lines.push(line)
    }
  }
  return sections.map(({ version, lines }) => ({
    version,
    body: lines.join('\n').trim(),
  }))
}
