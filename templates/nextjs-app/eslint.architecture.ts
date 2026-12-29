import { createFrontendBoundariesConfig } from '@syntopica/eslint-config/frontend-boundaries'

/**
 * Project-specific architecture boundaries (eslint-plugin-boundaries v7).
 *
 * Intent: domain-logic folders (formatters, mappers, validators, selectors) must
 * NOT import from components or hooks. They must remain pure and decoupled from
 * React views so they are testable without a DOM and reusable outside React.
 *
 * Notes:
 * - The elements and policies are added to those of the shared preset, not put
 *   in their place: a flat config that names a rule again replaces its options,
 *   so anything left out here is switched off.
 * - Element patterns are folder prefixes with partialMatch: false (anchored at
 *   the project root). The first element that matches a file wins, so `hooks`
 *   comes before the preset's `shared`, which also lists it.
 * - A later policy wins over an earlier one.
 * - Rule renamed in v6: boundaries/element-types -> boundaries/dependencies.
 * - Per-policy `message` is supported.
 */
// The plugin itself is registered once, by `createFrontendBoundariesConfig`
// inside `createNextjsConfig`, which this file is spread after. Registering it
// again here is not a no-op: ESLint accepts a repeated plugin key only when both
// entries are the same object, and pnpm resolves a peer-dependent plugin to a
// different physical copy per consumer whenever their peer sets differ, which
// fails the whole config with "Cannot redefine plugin". So only the settings and
// rules are taken from the preset.
export default createFrontendBoundariesConfig().map((preset) => {
  const domain = ['formatters', 'mappers', 'validators', 'selectors']
  const to = (types: string[]) => ({ element: { types: { anyOf: types } } })

  return {
    settings: {
      'boundaries/elements': [
        ...['hooks', ...domain].map((type) => ({
          type,
          partialMatch: false,
          pattern: [type, `src/${type}`],
        })),
        ...preset.settings['boundaries/elements'],
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            // The rule entry is [severity, options].
            ...preset.rules['boundaries/dependencies'].flatMap((entry) =>
              typeof entry === 'string' ? [] : entry.policies,
            ),
            {
              from: to(['app', 'components', 'shared', 'hooks', 'services']),
              allow: { to: to(['hooks', ...domain]) },
            },
            { from: to(['hooks']), allow: { to: to(['shared', 'services']) } },
            {
              from: to(domain),
              allow: { to: to([...domain, 'shared', 'services']) },
            },
            {
              from: to(domain),
              disallow: { to: to(['components', 'hooks']) },
              message:
                'Domain logic (formatters/mappers/validators/selectors) must be pure and decoupled from React views.',
            },
          ],
        },
      ],
    },
  }
})
