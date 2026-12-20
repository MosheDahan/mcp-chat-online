import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'

// באינטרנט: רק כלים שקוראים מידע. כל כלי אחר אסור
const ALLOWED = [
  'get_customers',
  'get_customer',
  'get_products',
  'get_orders',
  'top_customers'
]

// מדליקים את index.js ומתחברים אליו
const client = new Client({ name: 'my-chat', version: '1.0.0' })
const transport = new StdioClientTransport({
  command: 'node',
  args: ['index.js']
})
await client.connect(transport)

// מבקשים את הכלים, ומתרגמים אותם לצורה ש-Gemini מבין
const list = await client.listTools()
const allowed = list.tools.filter(tool => ALLOWED.includes(tool.name))
export const tools = allowed.map(tool => ({
  type: 'function',
  name: tool.name,
  description: tool.description,
  parameters: tool.inputSchema
}))

// מפעילים כלי אחד ומחזירים את הטקסט שלו
export async function runTool(name, args) {
  if (!ALLOWED.includes(name)) return 'הכלי הזה חסום'
  const result = await client.callTool({ name, arguments: args })
  return result.content[0].text
}
