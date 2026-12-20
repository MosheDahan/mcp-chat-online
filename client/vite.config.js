import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // בזמן פיתוח: כל בקשה ל-/chat עוברת לשרת הצ'אט
  server: {
    proxy: { '/chat': 'http://localhost:3000' }
  }
})
