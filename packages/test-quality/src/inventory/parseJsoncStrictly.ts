import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser'

/** JSON with comments, throwing on what `jsonc-parser` would skip over. */
export const parseJsoncStrictly = (text: string): unknown => {
  const errors: ParseError[] = []
  const value: unknown = parse(text, errors, { allowTrailingComma: true })
  if (errors[0] !== undefined) {
    throw new Error(printParseErrorCode(errors[0].error))
  }
  return value
}
