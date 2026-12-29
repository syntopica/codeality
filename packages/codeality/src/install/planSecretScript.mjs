import { readProjectFile } from '../config/readProjectFile.mjs'
import { PRE_PUSH_SECRET_SCRIPT } from '../hooks/prePushSecretScript.mjs'
import { PRE_PUSH_SECRET_SCRIPT_PATH } from '../hooks/prePushSecretScriptPath.mjs'

/**
 * The `create` of the secret scan script, or null when the project has another
 * file at that path: a hook must not be pointed at it.
 */
export async function planSecretScript(ctx, base) {
  const current = await readProjectFile(
    ctx.repo.root,
    PRE_PUSH_SECRET_SCRIPT_PATH,
  )
  if (current !== null && current !== PRE_PUSH_SECRET_SCRIPT) return null
  return {
    ...base,
    kind: 'file',
    path: PRE_PUSH_SECRET_SCRIPT_PATH,
    edit: { type: 'create', content: PRE_PUSH_SECRET_SCRIPT },
  }
}
