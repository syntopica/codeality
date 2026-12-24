/** The words of one shell command, quotes kept; an unbalanced quote is a plain character. */
export const shellWords = (command: string): string[] =>
  command.match(/(?:\\.|\$\([^()]*\)|"(?:\\.|[^"\\])*"|'[^']*'|\S)+/g) ?? []
