import tailwindcss from '@tailwindcss/vite'

// Nuxt requires a single default-export config object; this file is exempt from
// the one-export / hidden-declaration policy via eslint.config.mjs.
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-05-30',
  modules: ['@nuxt/eslint', '@nuxt/test-utils/module'],
  css: ['~/assets/css/main.css'],
  app: {
    // Nuxt has no default, and a screen reader needs the page language.
    head: { htmlAttrs: { lang: 'en' } },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  typescript: {
    // Type checking runs separately via `vue-tsc --noEmit` (the `type-check`
    // script), so the build does not pay the in-process checker cost.
    typeCheck: false,
    strict: true,
  },
  eslint: {
    config: {
      // Let our shared @syntopica flat-config layers own JS/TS/Vue linting;
      // @nuxt/eslint then contributes only Nuxt-aware rules and auto-import globals.
      standalone: false,
    },
  },
  nitro: {
    // Nuxt puts only test/nuxt in a program: the other tests belong to the
    // server one, or `type-check` never reads them. Paths start at `.nuxt/`.
    typescript: {
      tsConfig: { include: ['../test/*.ts', '../test/server/**/*.ts'] },
    },
  },
  runtimeConfig: {
    public: {
      // The server does not start without it (server/plugins).
      apiBaseUrl: '',
    },
  },
})
