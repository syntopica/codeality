/** Whether an address is served over http(s). */
export const isWebUrl = (url: URL): boolean => /^https?:$/.test(url.protocol)
