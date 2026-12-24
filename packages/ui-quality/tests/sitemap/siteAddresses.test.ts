import { describe, expect, it } from 'vitest'

import { siteAddresses } from '@/sitemap/siteAddresses.js'

const LOCAL = 'http://localhost:3000'

describe('siteAddresses', () => {
  it('moves the production addresses to the site under test', () => {
    expect(
      siteAddresses(
        [
          'junk',
          'https://www.example.com/',
          'https://blog.example.com/a',
          'https://www.example.com/a?b=1',
        ],
        LOCAL,
      ),
    ).toEqual([`${LOCAL}/`, `${LOCAL}/a?b=1`])
  })
  it('keeps only its own addresses when the sitemap lists some', () => {
    expect(
      siteAddresses(['https://www.example.com/a', `${LOCAL}/b`], LOCAL),
    ).toEqual([`${LOCAL}/b`])
  })
  it('moves nothing to a site of files, nor an address that is not web', () => {
    expect(siteAddresses(['https://x.test/a'], 'file:///site')).toEqual([])
    expect(siteAddresses(['file:///etc/passwd'], LOCAL)).toEqual([])
    expect(siteAddresses(['https://x.test/a'], 'not a url')).toEqual([])
  })
})
