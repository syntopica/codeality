const VALUED =
  /^(?:--filter|-F|--concurrency|--cache-dir|--output-logs|--env-mode|--log-order|--log-prefix|--cwd|--ui|--cache|--token|--team|--profile)$/
const SUBCOMMAND =
  /^(?:bin|boundaries|completion|config|daemon|gen|generate|info|link|login|logout|ls|prune|query|scan|telemetry|unlink)$/

/** The tasks of `turbo run a b` or `turbo a b`, from the words after `turbo`. */
export function turboTasks(words) {
  const tasks = []
  let explicit = false
  for (let index = 0; index < words.length; index++) {
    const word = words[index]
    if (word === '--') break
    if (word.startsWith('-')) {
      if (VALUED.test(word)) index++
    } else if (word === 'run' && !tasks.length) explicit = true
    else if (!explicit && !tasks.length && SUBCOMMAND.test(word)) break
    else if (/^[a-z][\w:-]*$/.test(word)) tasks.push(word)
  }
  return tasks
}
