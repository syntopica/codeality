/** The body as JSON, or null when it is not JSON or passes `maxBytes`. */
export async function readBoundedJson(
  body: ReadableStream<Uint8Array<ArrayBuffer>> | null,
  maxBytes: number,
): Promise<unknown> {
  if (body === null) return null
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  try {
    // Leaving the loop cancels the stream, so an endless body is not read on.
    for await (const chunk of body) {
      size += chunk.byteLength
      if (size > maxBytes) return null
      chunks.push(chunk)
    }
    return JSON.parse(await new Blob(chunks).text()) as unknown
  } catch {
    return null
  }
}
