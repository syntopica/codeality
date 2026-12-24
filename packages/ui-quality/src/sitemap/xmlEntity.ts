import { XML_ENTITIES } from '@/sitemap/XML_ENTITIES.js'

/** The character an entity such as `amp`, `#38` or `#x26` stands for, if any. */
export const xmlEntity = (entity: string): string | undefined => {
  if (!entity.startsWith('#')) return XML_ENTITIES.get(entity)
  // `#x26` becomes `0x26`, which Number reads as hexadecimal.
  const code = Number(entity.slice(1).replace(/^x/, '0x'))
  return code <= 0x10_ff_ff ? String.fromCodePoint(code) : undefined
}
