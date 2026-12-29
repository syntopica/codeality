import { exampleFiles } from './exampleFiles'

/** The **Wrong:** and **Right:** blocks under each code-policy heading. */
export const standardExamples = (document: string) =>
  document.split(/^### /m).flatMap((section) => {
    const rule = /^`(code-policy\/[\w-]+)`/.exec(section)?.[1]
    if (!rule) return []
    const blocks = section.matchAll(
      /\*\*(?<verdict>Wrong|Right):\*\*\n\n(?<fences>(?:```\w+\n[\s\S]*?```\n\n?)+)/g,
    )
    return Array.from(blocks, ({ groups }) => ({
      rule,
      verdict: String(groups?.['verdict']),
      files: exampleFiles(String(groups?.['fences'])),
    }))
  })
