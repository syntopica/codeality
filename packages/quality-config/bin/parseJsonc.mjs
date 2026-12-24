/**
 * Parses JSON with the comments and trailing commas a tsconfig may hold.
 * Strings are matched first and kept, so the `/*` of a glob is not a comment.
 */
export function parseJsonc(text) {
  return JSON.parse(
    text
      .replaceAll(/("(?:\\.|[^"\\])*")|\/\/.*|\/\*[\s\S]*?\*\//g, '$1')
      .replaceAll(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, '$1'),
  )
}
