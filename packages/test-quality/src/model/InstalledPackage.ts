/** A package found in a `node_modules`: its real path and its manifest. */
export type InstalledPackage = {
  directory: string
  manifest: Record<string, unknown>
}
