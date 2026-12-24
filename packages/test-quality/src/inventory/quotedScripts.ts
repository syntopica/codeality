import type { SplitCommand } from '@/inventory/SplitCommand.js'

/**
 * Splits off the quoted arguments that are shell text themselves, as in
 * `sh -c "npm run lint && npm test"`: `text` is the command without them.
 */
export const quotedScripts = (command: string): SplitCommand => {
  const scripts: string[] = []
  const text = command.replaceAll(
    /"((?:\\.|[^"\\])*)"|'([^']*)'/g,
    (quoted, double?: string, single?: string) => {
      const inner = double?.replaceAll(/\\(["\\$`])/g, '$1') ?? single ?? ''
      if (!/&&|\|\||;|\b(?:pnpm|npm|yarn|bun)\s/.test(inner)) return quoted
      scripts.push(inner)
      return '""'
    },
  )
  return { text, scripts }
}
