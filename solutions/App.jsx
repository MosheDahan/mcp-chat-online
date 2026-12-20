import { useState } from 'react'

// בלי localhost: אותה כתובת שממנה נטען הדף
const CHAT = '/chat'

// מסך הכניסה: מבקש את קוד הגישה
function Login({ onLogin, error }) {
  const [value, setValue] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (value.trim()) onLogin(value.trim())
  }

  return (
    <form className="login" onSubmit={handleSubmit}>
      <p>הצ'אט פתוח רק למי שיש לו קוד גישה</p>
      <input
        type="password"
        value={value}
        onChange={e => setValue(e.target.value)}
        placeholder="קוד גישה"
      />
      <button>כניסה</button>
      {error && <p className="message error">{error}</p>}
    </form>
  )
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [lastId, setLastId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [code, setCode] = useState(localStorage.getItem('code') || '')
  const [loginError, setLoginError] = useState('')

  // שומרים את הקוד בדפדפן, כדי לא להקליד אותו בכל פעם
  function login(newCode) {
    localStorage.setItem('code', newCode)
    setCode(newCode)
    setLoginError('')
  }

  // יוצאים: מוחקים את הקוד, ומנקים את השיחה
  function logout(reason) {
    localStorage.removeItem('code')
    setCode('')
    setLoginError(reason)
    setMessages([])
    setLastId(null)
  }

  // מוסיפים הודעה אחת לסוף הרשימה
  function add(message) {
    setMessages(old => [...old, message])
  }

  // שולחים שאלה לשרת הצ'אט, יחד עם קוד הגישה
  async function ask(question) {
    add({ who: 'me', text: question })
    setLoading(true)
    try {
      const res = await fetch(CHAT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-chat-code': code },
        body: JSON.stringify({ question, lastId })
      })
      const data = await res.json()
      if (res.status === 401) return logout(data.error)
      if (!res.ok) throw new Error(data.error)
      add({ who: 'ai', text: data.answer, used: data.used })
      setLastId(data.lastId)
    } catch (err) {
      add({ who: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    const question = text.trim()
    if (!question || loading) return
    setText('')
    ask(question)
  }

  return (
    <main>
      <header>
        <h1>העוזר של החנות</h1>
        {code && <button onClick={() => logout('')}>יציאה</button>}
      </header>

      {!code && <Login onLogin={login} error={loginError} />}

      {code && (
        <>
          <section>
            {messages.map((m, i) => (
              <div key={i} className={'message ' + m.who}>
                <p>{m.text}</p>
                {m.used?.length > 0 && <small>🔧 {m.used.join(', ')}</small>}
              </div>
            ))}
            {loading && <div className="message ai">חושב...</div>}
          </section>

          <form onSubmit={handleSubmit}>
            <input
              value={text}
              onChange={e => setText(e.target.value)}
              maxLength={300}
              placeholder="שאלו על הלקוחות, המוצרים או ההזמנות"
            />
            <small className="count">{text.length}/300</small>
            <button disabled={loading || !text.trim()}>שליחה</button>
          </form>
        </>
      )}
    </main>
  )
}
