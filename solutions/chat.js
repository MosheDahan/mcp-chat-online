import 'dotenv/config'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { GoogleGenAI } from '@google/genai'
import { tools, runTool } from './mcp.js'

// בלי הסודות האלה לא מדליקים את השרת
for (const name of ['GEMINI_API_KEY', 'CHAT_CODE']) {
  if (!process.env[name]) throw new Error('חסר ' + name)
}

const MODEL = 'gemini-3.5-flash-lite'
const RULES = `אתה עוזר של חנות מחשבים.
ענה בעברית, קצר וברור, בלי כוכביות.
מידע על לקוחות, מוצרים והזמנות: רק מהכלים. אל תמציא.
אתה רק קורא מידע. ביקשו לשנות משהו? אמור שאין לך הרשאה.`

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

// שואלים את Gemini. lastId מזכיר לו את השיחה עד עכשיו
function askAI(input, lastId) {
  return ai.interactions.create({
    model: MODEL,
    system_instruction: RULES,
    tools,
    input,
    previous_interaction_id: lastId
  })
}

// מפעילים את כל הכלים שה-AI ביקש
async function runCalls(calls, used) {
  const results = []
  for (const call of calls) {
    const text = await runTool(call.name, call.arguments)
    used.push(call.name)
    results.push({
      type: 'function_result',
      name: call.name,
      call_id: call.id,
      result: [{ type: 'text', text }]
    })
  }
  return results
}

// השומרים שעומדים בדלת
// 1. עד 10 שאלות בדקה מכל מחשב
const limit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  message: { error: 'יותר מדי שאלות. חכו דקה' }
})

// 2. רק מי שיודע את קוד הגישה
function checkCode(req, res, next) {
  if (req.get('x-chat-code') !== process.env.CHAT_CODE) {
    return res.status(401).json({ error: 'קוד הגישה לא נכון' })
  }
  next()
}

// כמה שאלות היום, לכל האתר ביחד
const MAX_PER_DAY = 200
let day = ''
let count = 0

const app = express()
app.set('trust proxy', 1)
app.use(express.json({ limit: '10kb' }))
app.use(express.static('client/dist'))

app.post('/chat', limit, checkCode, async (req, res) => {
  const { question, lastId } = req.body
  if (typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'חסרה שאלה' })
  }
  if (question.length > 300) {
    return res.status(400).json({ error: 'השאלה ארוכה מדי. עד 300 תווים' })
  }

  // יום חדש? מתחילים לספור מאפס
  const today = new Date().toDateString()
  if (today !== day) {
    day = today
    count = 0
  }
  if (count >= MAX_PER_DAY) {
    return res.status(429).json({ error: 'נגמרו השאלות להיום. נסו מחר' })
  }
  count++

  const used = []
  let reply = await askAI(question, lastId || undefined)

  // עד 5 סיבובים: ה-AI מבקש כלי, ואנחנו מחזירים תוצאה
  for (let i = 0; i < 5; i++) {
    const calls = reply.steps.filter(s => s.type === 'function_call')
    if (calls.length === 0) break
    const results = await runCalls(calls, used)
    reply = await askAI(results, reply.id)
  }

  // ללוג: מתי, ואילו כלים. בלי השאלה עצמה
  const time = new Date().toLocaleTimeString('he-IL')
  console.log(time, 'שאלה', count, 'כלים:', used.join(', ') || 'אין')

  const answer = reply.output_text || 'לא הצלחתי לענות. נסו לשאול אחרת'
  res.json({ answer, used, lastId: reply.id })
})

// בודקים שהשרת חי
app.get('/health', (req, res) => {
  res.json({ ok: true, tools: tools.length, today: count })
})

// כל שגיאה מגיעה לכאן
app.use((err, req, res, next) => {
  console.error(err.message)
  if (err.status === 429) {
    return res.status(429).json({ error: 'יותר מדי שאלות. חכו דקה' })
  }
  res.status(500).json({ error: 'משהו השתבש. נסו שוב' })
})

// ב-Railway הפורט מגיע מבחוץ. אצלנו במחשב: 3000
const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log('הצ\'אט רץ בפורט ' + PORT))
