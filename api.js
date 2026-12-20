import express from 'express'
import { sql } from './db.js'

const app = express()
app.use(express.json())

// כל הלקוחות
app.get('/customers', async (req, res) => {
  const rows = await sql`SELECT * FROM customers ORDER BY id`
  res.json(rows)
})

// לקוח אחד
app.get('/customers/:id', async (req, res) => {
  const { id } = req.params
  const rows = await sql`
    SELECT * FROM customers WHERE id = ${id}`
  if (rows.length === 0)
    return res.status(404).json({ error: 'not found' })
  res.json(rows[0])
})

// לקוח חדש
app.post('/customers', async (req, res) => {
  const { name, email, city } = req.body
  if (!name || !email || !city) {
    return res.status(400).json({ error: 'missing data' })
  }
  const rows = await sql`
    INSERT INTO customers (name, email, city)
    VALUES (${name}, ${email}, ${city})
    RETURNING *`
  res.status(201).json(rows[0])
})

// עדכון לקוח
app.patch('/customers/:id', async (req, res) => {
  const { id } = req.params
  const { name, email, city } = req.body
  const rows = await sql`
    UPDATE customers SET
      name = COALESCE(${name}, name),
      email = COALESCE(${email}, email),
      city = COALESCE(${city}, city)
    WHERE id = ${id}
    RETURNING *`
  if (rows.length === 0)
    return res.status(404).json({ error: 'not found' })
  res.json(rows[0])
})

// מחיקת לקוח
app.delete('/customers/:id', async (req, res) => {
  const { id } = req.params
  const rows = await sql`
    DELETE FROM customers WHERE id = ${id} RETURNING *`
  if (rows.length === 0)
    return res.status(404).json({ error: 'not found' })
  res.json(rows[0])
})

// כל המוצרים
app.get('/products', async (req, res) => {
  const rows = await sql`SELECT * FROM products ORDER BY id`
  res.json(rows)
})

// כל ההזמנות, עם שמות
app.get('/orders', async (req, res) => {
  const rows = await sql`
    SELECT orders.id,
      customers.name AS customer,
      products.name AS product,
      orders.amount
    FROM orders
    JOIN customers ON customers.id = orders.customer_id
    JOIN products ON products.id = orders.product_id
    ORDER BY orders.id`
  res.json(rows)
})

// הזמנה חדשה
app.post('/orders', async (req, res) => {
  const { customer_id, product_id, amount } = req.body
  if (!(amount >= 1))
    return res.status(400).json({ error: 'הכמות לא תקינה' })

  const customers = await sql`
    SELECT * FROM customers WHERE id = ${customer_id}`
  if (customers.length === 0)
    return res.status(404).json({ error: 'אין לקוח כזה' })

  const products = await sql`
    UPDATE products SET stock = stock - ${amount}
    WHERE id = ${product_id} AND stock >= ${amount}
    RETURNING *`
  if (products.length === 0)
    return res.status(409).json({ error: 'אין מספיק במלאי' })

  const orders = await sql`
    INSERT INTO orders (customer_id, product_id, amount)
    VALUES (${customer_id}, ${product_id}, ${amount})
    RETURNING *`
  res.status(201).json({
    id: orders[0].id,
    stock: products[0].stock
  })
})

// מי קנה בהכי הרבה כסף
app.get('/reports/top-customers', async (req, res) => {
  const rows = await sql`
    SELECT customers.name,
      SUM(orders.amount * products.price)::int AS total
    FROM orders
    JOIN customers ON customers.id = orders.customer_id
    JOIN products ON products.id = orders.product_id
    GROUP BY customers.id
    ORDER BY total DESC`
  res.json(rows)
})

// כל שגיאה מהמסד מגיעה לכאן
app.use((err, req, res, next) => {
  console.error(err.message)
  if (err.code === '23503')
    return res.status(409).json({ error: 'has orders' })
  res.status(500).json({ error: 'database error' })
})

app.listen(4000, (error) => {
  if (error)
    return console.error('ה-API לא עלה:', error.message)
  console.log('ה-API רץ: http://localhost:4000/customers')
})
