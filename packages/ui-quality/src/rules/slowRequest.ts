import type { RawFinding } from '@/model/RawFinding.js'
import { maskedQuery } from '@/rules/maskedQuery.js'
import type { Rule } from '@/rules/Rule.js'
import { valuelessPath } from '@/rules/valuelessPath.js'

// A screen that waits on a slow request shows an empty table or a spinner
// first, and a capture taken then passes every other rule: on InteliFactu a
// 2.5s report query was measured as a clean, empty page. A GET that answered
// fast when timed again was slowed by the machine, not the app.
export const slowRequest: Rule = (snapshot, { options }) =>
  snapshot.requests
    .filter(
      (request) =>
        request.durationMs > options.slowRequest.maxMs &&
        (request.retimedMs ?? Infinity) > options.slowRequest.maxMs,
    )
    .map((request): RawFinding => {
      const action = request.action
        ? ` (server action ${request.action.slice(0, 12)})`
        : ''
      const name = `${request.method} ${maskedQuery(request.path)}${action}`
      const took = request.unanswered
        ? `had no response ${String(request.durationMs)}ms after it was sent, when the screen was measured`
        : `took ${String(request.durationMs)}ms while the page loaded${request.retimedMs === undefined ? '' : ` and ${String(request.retimedMs)}ms again`}`
      return {
        rule: 'slow-request',
        severity: 'error',
        message: `${name} ${took}, over ${String(options.slowRequest.maxMs)}ms; the screen waits on it to show its data`,
        subject: name,
        identity: `${request.method} ${valuelessPath(request.path)}${action}`,
      }
    })
    // Requests that differ only in their query values are now one finding.
    .filter(
      (finding, index, all) =>
        all.findIndex((other) => other.identity === finding.identity) === index,
    )
