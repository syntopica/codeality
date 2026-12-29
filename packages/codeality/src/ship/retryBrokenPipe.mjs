/**
 * Runs `push`, and once more when it died by SIGPIPE with origin unmoved: the
 * server drops a connection left idle behind a long pre-push gate. A refusal
 * of the hook or of the server ends otherwise and is not repeated.
 */
export async function retryBrokenPipe({ push, landed, say }) {
  try {
    await push()
  } catch (error) {
    if (error.status !== 'SIGPIPE' && error.status !== 141) throw error
    if (await landed()) return
    say('the connection dropped during the push; pushing once more')
    await push()
  }
}
