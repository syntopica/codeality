import { cappedConsoleText } from '@/rules/cappedConsoleText.js'
import { consoleMessageText } from '@/rules/consoleMessageText.js'
import type { Rule } from '@/rules/Rule.js'
import { untimedText } from '@/rules/untimedText.js'

// A page that logs errors while it loads is broken somewhere a screenshot
// cannot show: a missing translation, duplicate React keys, a failed script.
// Times leave before the cut, so a date that straddles it leaves no trace.
export const consoleError: Rule = (snapshot) => {
  const byIdentity = new Map<string, string>()
  for (const text of snapshot.consoleErrors.map(consoleMessageText)) {
    const identity = cappedConsoleText(untimedText(text))
    if (!byIdentity.has(identity)) byIdentity.set(identity, text)
  }
  return [...byIdentity].map(([identity, text]) => ({
    rule: 'console-error',
    severity: 'error',
    message: `the page logged an error while loading: ${cappedConsoleText(text)}`,
    subject: 'console',
    identity,
  }))
}
