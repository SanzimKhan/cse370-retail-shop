import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // Any request to /api/... is forwarded to Flask on port 5000.
    // Because the browser thinks it is the same site, the login cookie just works.
    proxy: { '/api': 'http://localhost:5000' },
  },
})
