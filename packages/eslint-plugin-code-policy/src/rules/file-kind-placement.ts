import { dirname } from 'node:path'

import type { TSESTree } from '@typescript-eslint/utils'

import { createRule } from '@/utils/create-rule.js'
import { detectFileKind } from '@/utils/detect-file-kind.js'
import { hasColocationAnchor } from '@/utils/has-colocation-anchor.js'
import { isConfigOrDeclarationFilename } from '@/utils/is-config-or-declaration-filename.js'
import { isTestFilename } from '@/utils/is-test-filename.js'
import { projectPath } from '@/utils/project-path.js'
import { startsWithCamelPrefix } from '@/utils/starts-with-camel-prefix.js'
import { stripFolderPrivacyPrefix } from '@/utils/strip-folder-privacy-prefix.js'

type Options = [
  {
    allowGenericFolders?: boolean
    allowColocation?: boolean
  }?,
]

type MessageIds = 'invalidPlacement' | 'invalidGenericFolder'

export default createRule<Options, MessageIds>({
  name: 'file-kind-placement',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce that atomic units are placed within their corresponding feature-local semantic folders.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          // Allow `utils/` and `helpers/` (at any depth) as homes for pure
          // helpers. Files under such a folder are then exempt from placement
          // checks. Off by default to keep the strict semantic-folder policy.
          allowGenericFolders: { type: 'boolean' },
          // Allow colocation: a placement-checked unit (hook, mapper, ...) is
          // exempt when it sits next to its consumer (a component, a barrel, or
          // a neighbouring non-kind code file) instead of being orphaned in a
          // purely technical folder. Matches modern feature-folder guidance:
          // single-consumer units live beside their consumer; only shared units
          // graduate to a dedicated hooks//mappers/ folder. Off by default.
          allowColocation: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      invalidPlacement:
        'The file "{{basename}}" appears to be a {{kind}}, but it is not located in a "{{expectedFolder}}/" folder. Please respect placement boundaries.',
      invalidGenericFolder:
        'Generic grouping folders like "utils" or "helpers" are forbidden. Use semantic folders (e.g., formatters, validators, mappers, extractors), or enable the "allowGenericFolders" option.',
    },
  },
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- meta.defaultOptions needs ESLint 9.15; the peer range starts at 9.0
  defaultOptions: [{}],
  create(context, [options]) {
    const allowGenericFolders = options?.allowGenericFolders ?? false
    const allowColocation = options?.allowColocation ?? false
    const filename = context.filename || context.physicalFilename || ''

    const path = projectPath(filename, context.cwd)

    // A test is named after the unit it covers, so reading its name as a kind
    // would move it away from the code it tests.
    if (isTestFilename(path)) return {}

    if (isConfigOrDeclarationFilename(filename)) return {}

    // Linted text without a path (`<input>`) has no placement to check.
    if (!/[\\/]/.test(filename)) return {}
    const pathParts = path.split('/')

    const basename = pathParts[pathParts.length - 1] ?? ''
    const parentFolder = pathParts[pathParts.length - 2] ?? ''
    // Folder matching is Next.js `_`-private aware: `_hooks` matches `hooks`.
    const normalizedDirs = pathParts.slice(0, -1).map(stripFolderPrivacyPrefix)
    const normalizedParent = stripFolderPrivacyPrefix(parentFolder)

    // When generic folders are allowed, any file under a `utils/`/`helpers/`
    // ancestor is an accepted pure helper, exempt from placement checks.
    if (
      allowGenericFolders &&
      (normalizedDirs.includes('utils') || normalizedDirs.includes('helpers'))
    ) {
      return {}
    }

    // Otherwise, generic grouping folders are banned outright.
    if (normalizedParent === 'utils' || normalizedParent === 'helpers') {
      return {
        Program(node: TSESTree.Program) {
          context.report({
            node,
            messageId: 'invalidGenericFolder',
          })
        },
      }
    }

    const detected = detectFileKind(basename)
    if (!detected) return {}
    const { kind, expectedFolder } = detected

    // `use*` units may live in any framework-appropriate folder: React hooks
    // (hooks/), Vue composables (composables/), or stores (stores/, store/).
    const acceptedFolders = startsWithCamelPrefix(basename, 'use')
      ? ['hooks', 'composables', 'stores', 'store']
      : [expectedFolder]

    if (acceptedFolders.some((folder) => normalizedDirs.includes(folder))) {
      return {}
    }

    // Colocation escape hatch: a unit sitting next to its consumer (an anchored
    // feature folder) is not orphaned, so placement is not enforced.
    if (allowColocation && hasColocationAnchor(dirname(filename), basename)) {
      return {}
    }

    return {
      Program(node: TSESTree.Program) {
        context.report({
          node,
          messageId: 'invalidPlacement',
          data: { basename, kind, expectedFolder },
        })
      },
    }
  },
})
