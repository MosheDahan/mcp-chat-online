// יש כאן 3 טעויות. בענן הן ישברו את הצ'אט, או יחשפו סוד
function checkCode(req, res, next) {
  if (req.get('x-chat-code') !== 'shop-5') {
    return res.status(401).json({ error: 'קוד הגישה לא נכון' })
  }
  next()
}

const app = express()
app.set('trust proxy', 1)
app.use(express.json({ limit: '10kb' }))
app.use(express.static('dist'))

app.post('/chat', limit, checkCode, async (req, res) => {
  // ... כמו בקובץ שלכם
})

app.listen(3000, () => console.log('הצ\'אט רץ'))
