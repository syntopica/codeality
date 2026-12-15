import { lintsSection } from './lintsSection.mjs'

/**
 * The codeality_lints constraint in pubspec.yaml and the codeality_dart
 * version the CI job activates. `pinned` is the version, null for a git or
 * path source; an entry is absent when the tool is not used at all.
 */
export function dartToolPins({ pubspec, codealityWorkflow }) {
  const pins = []
  const lints = lintsSection(pubspec ?? '')
  if (lints) {
    pins.push({
      tool: 'codeality_lints',
      pinned: /^\^?(\d+\.\d+\.\d+)$/.exec(lints.constraint)?.[1] ?? null,
    })
  }
  const activate =
    /dart pub global activate (?:--source git\b|codeality_dart\s+(\S+))/.exec(
      codealityWorkflow ?? '',
    )
  if (activate)
    pins.push({ tool: 'codeality_dart', pinned: activate[1] ?? null })
  return pins
}
