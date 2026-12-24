/** The command lines of a script: continuations joined, comments and blanks dropped. */
export const shellCommands = (script: string): string[] =>
  script
    .replaceAll(/\\\r?\n\s*/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'))
