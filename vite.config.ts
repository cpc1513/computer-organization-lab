import path from 'path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import guide from './src/content/guide.json'

// Only ship section titles on the landing page. The reader loads the full text.
const catalog = guide.chapters.map((chapter) => ({
  ...chapter,
  sections: chapter.sections.map(({ id, title }) => ({ id, title })),
}))
export default defineConfig({
  base: '/',
  define: { __COURSE_CATALOG__: JSON.stringify(catalog) },
  plugins: [react()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
