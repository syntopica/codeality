import { setTimeout as wait } from 'node:timers/promises'
import { it } from 'vitest'

it('waits for real', () => wait(2100))
