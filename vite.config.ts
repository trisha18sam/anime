import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    // This ensures the dev server handles client-side routing correctly
    // so refreshing /browse, /watch/123/1 etc. all load the app
    historyApiFallback: true,
  }
})
