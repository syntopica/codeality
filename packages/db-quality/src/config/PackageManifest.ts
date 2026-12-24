export type PackageManifest = {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  prisma?: { schema?: string }
}
