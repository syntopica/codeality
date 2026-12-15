/**
 * The events of a workflow's `on:` that run it without a person: push,
 * pull_request, pull_request_target, merge_group and schedule. Accepts the
 * string, list and map forms GitHub allows.
 */
export function automaticTriggers(on) {
  const automatic = new Set([
    'push',
    'pull_request',
    'pull_request_target',
    'merge_group',
    'schedule',
  ])
  const events =
    typeof on === 'string'
      ? [on]
      : Array.isArray(on)
        ? on
        : on && typeof on === 'object'
          ? Object.keys(on)
          : []
  return events.filter((event) => automatic.has(event))
}
