import { constraintVersion } from './constraintVersion.mjs'
import { lintsSection } from './lintsSection.mjs'

/**
 * The codeality_lints constraint in pubspec.yaml and the codeality_dart
 * version the CI job activates. `pinned` is the version, null for a git or
 * path source, and `written` the activation as the workflow has it; an entry is
 * absent when the tool is not used at all.
 */
export function dartToolPins({ pubspec, codealityWorkflow }) {
  const pins = []
  const lints = lintsSection(pubspec ?? '')
  if (lints) {
    pins.push({
      tool: 'codeality_lints',
      pinned: constraintVersion(lints.constraint),
    })
  }
  // One job per project, each with its own activation: an old pin in the
  // second job is as stale as one in the first.
  const activated = new Set(
    [
      ...(codealityWorkflow ?? '').matchAll(
        /dart pub global activate (?:--source git\b|codeality_dart\s+("[^"]*"|'[^']*'|[^\s"']+))/g,
      ),
    ].map(([, written]) => written ?? null),
  )
  for (const written of activated) {
    const pinned = written && (constraintVersion(written) ?? written)
    pins.push({ tool: 'codeality_dart', pinned, written })
  }
  return pins
}
