// A quote after the `#` means it may sit inside a string: left alone.
const COMMENT = /(?:^[ \t]*#.*|[ \t]#[^'"\n]*)$/gm
const PRINTED =
  /(^|[;&|({]|\b(?:then|do|else)\b)([ \t]*)(?:echo|printf)[ \t](?:"(?:\\.|[^"\\])*"|'[^']*'|[^;&|\n"'])*/gm

/**
 * A `run:` block without what the shell never runs: comments, and the text
 * `echo` and `printf` print. A step that says `echo "run pnpm lint"` does not
 * run it.
 */
export function runnableShell(text) {
  return text
    .replace(COMMENT, '')
    .replace(PRINTED, '$1')
    .replace(/^[ \t]*\n/gm, '')
    .trim()
}
