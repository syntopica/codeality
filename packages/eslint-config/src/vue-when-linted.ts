/**
 * Non-global `ignores` that leave only `.vue` files. Unlike a `files` glob it
 * does not make ESLint pick those files up, so a project that composes a layer
 * without a Vue parser does not start failing to parse its components.
 */
export const VUE_WHEN_LINTED = ['**/*', '!**/*.vue']
