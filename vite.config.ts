import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relative : fonctionne aussi sur GitHub Pages (https://<user>.github.io/<repo>/)
export default defineConfig({
  base: './',
  plugins: [react()],
})
