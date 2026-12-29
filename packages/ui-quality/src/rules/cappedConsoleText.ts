import { CONSOLE_MESSAGE_LENGTH } from '@/rules/CONSOLE_MESSAGE_LENGTH.js'
import { FAILED_REQUEST_TEXT } from '@/rules/FAILED_REQUEST_TEXT.js'

/**
 * A console line cut to a readable length. A failed request is kept whole: its
 * address comes last and is what tells it from the next one.
 */
export const cappedConsoleText = (text: string): string =>
  text.startsWith(FAILED_REQUEST_TEXT)
    ? text
    : text.slice(0, CONSOLE_MESSAGE_LENGTH)
