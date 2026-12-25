import type { Server } from 'node:http'

export type ServedSite = { server: Server; baseUrl: string }
