/** Splits fenced code into files at its `// path` comments. */
export const exampleFiles = (fences: string): Record<string, string> => {
  const code = fences.replaceAll(/^```\w*\n/gm, '')
  const parts = code.split(/^\/\/ ([\w./-]+\.tsx?)(?=[ \n])[^\n]*\n/m).slice(1)
  return Object.fromEntries(
    parts.flatMap((name, index) =>
      index % 2 === 0 ? [[name, `${parts[index + 1]?.trim()}\n`]] : [],
    ),
  )
}
