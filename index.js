import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'

const API = 'http://localhost:4000'

function answer(text) {
  return { content: [{ type: 'text', text: text }] }
}

function fail(text) {
  return { isError: true, content: [{ type: 'text', text: text }] }
}

function send(method, path, data) {
  return fetch(API + path, {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
}

function createServer() {
  const server = new McpServer({ name: 'customers', version: '1.0.0' })

  server.registerTool(
    'get_customers',
    { description: 'Returns the list of all customers' },
    async () => {
      const res = await fetch(API + '/customers')
      const customers = await res.json()
      return answer(JSON.stringify(customers))
    }
  )

  server.registerTool(
    'get_customer',
    {
      description: 'Returns one customer by id',
      inputSchema: z.object({ id: z.number() })
    },
    async ({ id }) => {
      const res = await fetch(API + '/customers/' + id)
      if (!res.ok) return fail('אין לקוח עם המספר ' + id)
      const customer = await res.json()
      return answer(JSON.stringify(customer))
    }
  )

  server.registerTool(
    'create_customer',
    {
      description:
        'Adds a new customer. The id is created automatically',
      inputSchema: z.object({
        name: z.string().min(1),
        email: z.email(),
        city: z.string().min(1)
      })
    },
    async ({ name, email, city }) => {
      const res = await send('POST', '/customers', { name, email, city })
      if (!res.ok) return fail('הלקוח לא נוסף')
      const customer = await res.json()
      return answer('נוסף לקוח מספר ' + customer.id + ': ' + customer.name)
    }
  )

  server.registerTool(
    'update_customer',
    {
      description:
        'Updates a customer. Send only the fields that change',
      inputSchema: z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        email: z.email().optional(),
        city: z.string().min(1).optional()
      })
    },
    async ({ id, name, email, city }) => {
      const res = await send('PATCH', '/customers/' + id, { name, email, city })
      if (!res.ok) return fail('אין לקוח עם המספר ' + id)
      const customer = await res.json()
      return answer('הלקוח עודכן: ' + JSON.stringify(customer))
    }
  )

  server.registerTool(
    'delete_customer',
    {
      description:
        'Deletes a customer forever. Ask the user to confirm first',
      inputSchema: z.object({ id: z.number() }),
      annotations: { destructiveHint: true }
    },
    async ({ id }) => {
      const res = await send('DELETE', '/customers/' + id)
      if (res.status === 409)
        return fail('ללקוח יש הזמנות, ולכן אי אפשר למחוק אותו')
      if (!res.ok) return fail('אין לקוח עם המספר ' + id)
      const customer = await res.json()
      return answer('נמחק הלקוח: ' + customer.name)
    }
  )

  server.registerTool(
    'get_products',
    {
      description: 'Returns all products with price and stock'
    },
    async () => {
      const res = await fetch(API + '/products')
      const products = await res.json()
      return answer(JSON.stringify(products))
    }
  )

  server.registerTool(
    'get_orders',
    {
      description:
        'Returns all orders with customer and product names'
    },
    async () => {
      const res = await fetch(API + '/orders')
      const orders = await res.json()
      return answer(JSON.stringify(orders))
    }
  )

  server.registerTool(
    'create_order',
    {
      description:
        'Creates an order and lowers the stock. Ask the user to confirm first',
      inputSchema: z.object({
        customer_id: z.number(),
        product_id: z.number(),
        amount: z.number().int().min(1)
      })
    },
    async ({ customer_id, product_id, amount }) => {
      const order = { customer_id, product_id, amount }
      const res = await send('POST', '/orders', order)
      const data = await res.json()
      if (!res.ok) return fail(data.error)
      return answer('נוספה הזמנה מספר ' + data.id +
        '. נשארו במלאי: ' + data.stock)
    }
  )

  server.registerTool(
    'top_customers',
    {
      description:
        'Returns how much money each customer spent, highest first'
    },
    async () => {
      const res = await fetch(API + '/reports/top-customers')
      const customers = await res.json()
      return answer(JSON.stringify(customers))
    }
  )

  return server
}

serveStdio(createServer)
console.error('השרת רץ...')
