// Presets are consumable only by a project that owns its compiler options. A
// framework that generates them (Nuxt writes `.nuxt/tsconfig.json`, which the
// project's own tsconfig then extends) leaves this package no insertion point,
// so requiring the dependency there would only add one nothing reads - which
// the knip gate correctly reports as dead weight.
export const TSCONFIG_PACKAGE = '@syntopica/tsconfig'
