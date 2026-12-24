import { compareSemver } from '../versions/compareSemver.mjs'

/**
 * A finding for a tool pinned to something other than the current release:
 * `dart-pin-not-released` style when `pinned` is not a version, `-pin-outdated`
 * when it is an older one. A newer pin is fine: each tool is released more
 * often than the CLI that carries `current`.
 */
export function pinFinding(prefix, tool, pinned, current) {
  if (pinned === current) return []
  if (!/^\d+\.\d+\.\d+$/.test(pinned ?? '')) {
    return [
      {
        id: `${prefix}-pin-not-released`,
        level: 'error',
        message: `${tool} is pinned to ${pinned ?? 'a source'}, not a release`,
        detail: `Pin the released ${current} once it is published.`,
      },
    ]
  }
  if (compareSemver(pinned, current) > 0) return []
  return [
    {
      id: `${prefix}-pin-outdated`,
      level: 'error',
      message: `${tool} is pinned to ${pinned}, current is ${current}`,
      detail: `Move the pin to ${current}.`,
      data: { tool, from: pinned, to: current },
    },
  ]
}
