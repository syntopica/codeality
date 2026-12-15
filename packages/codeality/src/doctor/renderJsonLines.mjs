import { sortFindings } from './sortFindings.mjs'

/** One JSON object per finding per line, sorted; empty for no findings. */
export function renderJsonLines(findings) {
  return sortFindings(findings)
    .map((finding) => `${JSON.stringify(finding)}\n`)
    .join('')
}
