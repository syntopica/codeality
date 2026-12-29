/** The merged lefthook config, and what it `extends` or adds that was not read. */
export type LefthookConfig = {
  config: Record<string, unknown>
  unread: string[]
}
