import { PRE_PUSH_SECRET_SCAN } from './prePushSecretScan.mjs'

/**
 * What the baseline writes at `PRE_PUSH_SECRET_SCRIPT_PATH`. A script and not
 * a command: lefthook skips every command on a push that only deletes, renames
 * or moves files (https://github.com/evilmartians/lefthook/issues/1612).
 */
export const PRE_PUSH_SECRET_SCRIPT = `#!/bin/sh
# A lefthook script, not a command: lefthook skips every command on a push that
# only deletes, renames or moves files.
exec ${PRE_PUSH_SECRET_SCAN}
`
