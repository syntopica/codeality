// What pub.dev's `GET /api/packages/<name>/versions/<version>` status says
// about a release. Anything but 200 or 404 (an outage, a rate limit) throws:
// guessing "unpublished" would make the release run fail late on a duplicate,
// and guessing "published" would skip a release that never shipped.
export function pubVersionState(status) {
  if (status === 200) return 'published'
  if (status === 404) return 'unpublished'
  throw new Error(
    `pub.dev answered HTTP ${status}; cannot tell whether the version is published`,
  )
}
