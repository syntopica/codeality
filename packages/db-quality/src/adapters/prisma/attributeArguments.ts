/** The text between the parentheses of every `name(...)` in a block, nested parentheses included. */
export const attributeArguments = (text: string, name: RegExp): string[] =>
  [...text.matchAll(name)].map((match) => {
    const start = match.index + match[0].length
    let depth = 1
    let end = start
    while (end < text.length && depth > 0) {
      if (text[end] === '(') depth += 1
      if (text[end] === ')') depth -= 1
      end += 1
    }
    return text.slice(start, end - 1)
  })
