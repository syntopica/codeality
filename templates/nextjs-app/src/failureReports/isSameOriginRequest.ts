/** Whether a page of this app sent the request, by its `Origin` header. */
export function isSameOriginRequest({ headers }: Request): boolean {
  const origin = headers.get('origin')
  if (!origin || !URL.canParse(origin)) return false
  const host = headers.get('x-forwarded-host') ?? headers.get('host')
  return new URL(origin).host === host
}
