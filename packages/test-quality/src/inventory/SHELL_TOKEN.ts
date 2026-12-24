/**
 * What is never cut (an escape, a quoted text, a substitution), a comment, a
 * separator or one plain character. An unbalanced quote is a plain character.
 */
export const SHELL_TOKEN =
  /\\.|\$\([^()&|;]*\)|"(?:\\.|[^"\\])*"|'[^']*'|(?<![^\s;&|(])#[^\n]*|&&|\|\||./gs
