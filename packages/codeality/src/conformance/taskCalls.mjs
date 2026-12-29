import { packageManagerCall } from './packageManagerCall.mjs'
import { runnerCalls } from './runnerCalls.mjs'
import { shellWords } from './shellWords.mjs'

/**
 * Every script or task a command text runs, as `{ task, root, members,
 * virtual }`. `scriptNames` are the root scripts a `run-s` glob can name.
 */
export function taskCalls(text, scriptNames = []) {
  return shellWords(text).flatMap((words) =>
    words.flatMap((_, index) => [
      ...packageManagerCall(words, index),
      ...runnerCalls(words, index, scriptNames),
    ]),
  )
}
