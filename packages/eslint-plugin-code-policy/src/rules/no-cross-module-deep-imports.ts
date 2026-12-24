import { createRule } from '@/utils/create-rule.js'
import { moduleSourceVisitors } from '@/utils/module-source-visitors.js'

/**
 * no-cross-module-deep-imports
 *
 * Prevents modules within a monorepo from bypassing each other's public API.
 * A "deep import" is any relative import that traverses up two or more directory
 * levels and then descends into another module's internal directory.
 *
 * Example monorepo:
 *   packages/core/src/utils/helper.ts
 *   packages/ui/src/Button.tsx
 *
 * ❌ Wrong (from Button.tsx):
 *   import { helper } from '../../core/src/utils/helper'
 *
 * ✅ Correct:
 *   import { helper } from '@myorg/core'   // through published public API
 *
 * The rule detects the pattern by looking for relative imports that:
 *   1. Go up at least `minParentTraversals` levels (default: 2)
 *   2. Then name another module and descend into a directory of it matching one
 *      of `internalDirs` (default: ['src'])
 *
 * Options (object):
 *   - minParentTraversals: number (default 2) — how many `../` levels must be
 *     present before we start looking for an internal dir descent.
 *   - internalDirs: string[] (default ['src']) — directory names that signal
 *     internal code that should be accessed only via the public API.
 */

type Options = [
  {
    minParentTraversals?: number
    internalDirs?: string[]
  }?,
]

type MessageIds = 'deepImport'

export default createRule<Options, MessageIds>({
  name: 'no-cross-module-deep-imports',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Forbid relative imports that bypass the public API of another module within the monorepo by importing directly from its internal directories.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          minParentTraversals: { type: 'number' },
          internalDirs: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      deepImport:
        'Cross-module deep import "{{importPath}}" bypasses the module\'s public API. Import from the module root (index) instead.',
    },
  },
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- meta.defaultOptions needs ESLint 9.15; the peer range starts at 9.0
  defaultOptions: [{}],
  create(context, [options]) {
    const minParentTraversals = options?.minParentTraversals ?? 2
    const internalDirs = options?.internalDirs ?? ['src']

    return moduleSourceVisitors((node, importPath) => {
      if (!importPath.startsWith('.')) return // ignore absolute/alias imports

      // Count leading `../` segments
      const parts = importPath.split('/')
      let parentCount = 0
      for (const part of parts) {
        if (part === '..') parentCount++
        else break
      }

      if (parentCount < minParentTraversals) return

      // Check if any of the non-`..` segments is an internal dir
      const descendantParts = parts.slice(parentCount)
      // after the module's own folder. A path that enters `src` straight away
      // names no other module: it is a package reaching its own code.
      const hasInternalSegment = descendantParts
        .slice(1)
        .some((p) => internalDirs.includes(p))

      if (hasInternalSegment) {
        context.report({
          node,
          messageId: 'deepImport',
          data: { importPath },
        })
      }
    })
  },
})
