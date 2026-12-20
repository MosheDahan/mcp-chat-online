import { sql } from './db.js'

// מוחקים את הטבלאות הישנות, אם יש
await sql`DROP TABLE IF EXISTS orders`
await sql`DROP TABLE IF EXISTS products`
await sql`DROP TABLE IF EXISTS customers`

// יוצרים טבלאות חדשות
await sql`CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT NOT NULL
)`
await sql`CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  stock INTEGER NOT NULL
)`
await sql`CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  amount INTEGER NOT NULL
)`

// מכניסים נתונים להתחלה
await sql`INSERT INTO customers (name, email, city) VALUES
  ('דנה', 'dana@example.com', 'חיפה'),
  ('נועם', 'noam@example.com', 'תל אביב'),
  ('מאיה', 'maya@example.com', 'חיפה')`
await sql`INSERT INTO products (name, price, stock) VALUES
  ('מקלדת', 120, 5),
  ('עכבר', 80, 0),
  ('מסך', 900, 2)`
await sql`INSERT INTO orders (customer_id, product_id, amount) VALUES
  (1, 1, 2),
  (3, 3, 1),
  (1, 2, 2),
  (2, 1, 1)`

console.log('מוכן: 3 לקוחות, 3 מוצרים, 4 הזמנות')
