const MARKER_KEYS = new Set(['type', 'sideEffects', 'private'])

/**
 * Whether a package.json only tells Node how to load the files beside it
 * (`{ "type": "module" }`): it has no name, scripts or dependencies, so it is
 * not a project.
 */
export function isModuleMarker(manifest) {
  return (
    manifest.type !== undefined &&
    Object.keys(manifest).every((key) => MARKER_KEYS.has(key))
  )
}
