// Tool config entrypoints and ambient declaration files: their shape is set by
// the tool or the compiler, not by the author.
export function isConfigOrDeclarationFilename(filename: string): boolean {
  return (
    /\.config\.[mc]?[jt]s$/.test(filename) || /\.d\.[mc]?ts$/.test(filename)
  )
}
