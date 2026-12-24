import { describe, expect, it } from 'vitest'

import { sitemapLocations } from '@/sitemap/sitemapLocations.js'

const locationOf = (text: string): string[] =>
  sitemapLocations(`<urlset><url><loc>${text}</loc></url></urlset>`)

describe('sitemapLocations encodings', () => {
  it('takes an address out of CDATA, where entities are plain text', () => {
    expect(locationOf('<![CDATA[https://x.test/a?b=1&c[]=2]]>')).toEqual([
      'https://x.test/a?b=1&c[]=2',
    ])
    expect(locationOf('\n <![CDATA[ https://x.test/a&amp;b ]]>\n')).toEqual([
      'https://x.test/a&amp;b',
    ])
  })
  it('decodes decimal and hexadecimal entities', () => {
    expect(locationOf('https://x.test/?a=1&#38;b=2&#x26;c=3')).toEqual([
      'https://x.test/?a=1&b=2&c=3',
    ])
  })
  it('decodes once, and keeps what is not an entity', () => {
    expect(locationOf('/?a=&amp;lt;')).toEqual(['/?a=&lt;'])
    expect(locationOf('/?a=&#x110000;&nope;')).toEqual(['/?a=&#x110000;&nope;'])
  })
})
