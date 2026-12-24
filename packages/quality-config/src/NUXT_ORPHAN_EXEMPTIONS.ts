/**
 * What Nuxt and Nitro load by path or auto-import, so no module imports it.
 * `no-orphans` patterns: each one goes through safe-regex.
 */
export const NUXT_ORPHAN_EXEMPTIONS = [
  '(^|/)app/(middleware|plugins|layouts|components|composables|utils)/',
  '(^|/)app/error\\.vue$',
  '(^|/)server/(api|routes|middleware|plugins|utils|tasks)/',
  '(^|/)shared/(utils|types)/',
]
