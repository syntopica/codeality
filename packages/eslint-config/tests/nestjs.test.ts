import { expect, it } from 'vitest'

import { createBaseConfig } from '../src/base'
import { createNestjsConfig } from '../src/nestjs'
import { lintProject } from './lintProject'

const DTO = `export class CreateOrderDto {
  readonly customerId!: string
  readonly total!: number
}
`

const SERVICE = `import { CreateOrderDto } from './create-order.dto'

export class OrdersService {
  create(dto: CreateOrderDto) {
    return { id: 'o1', status: 'open', ...dto }
  }
}
`

const TEST = `import { OrdersService } from './orders.service'

export const order = new OrdersService().create({ customerId: 'c1', total: 10 })
`

const FILES = {
  'src/orders/create-order.dto.ts': DTO,
  'src/orders/orders.service.ts': SERVICE,
  'src/orders/orders.service.spec.ts': TEST,
}

it('passes an ordinary module whose DTO is used as plain data', async () => {
  const results = await lintProject(
    (tsconfigRootDir) => [
      ...createBaseConfig({ tsconfigRootDir }),
      ...createNestjsConfig(),
    ],
    FILES,
  )

  expect(results).toEqual({
    'src/orders/create-order.dto.ts': [],
    'src/orders/orders.service.ts': [],
    'src/orders/orders.service.spec.ts': [],
  })
})
