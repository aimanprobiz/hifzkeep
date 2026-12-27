import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** Runs api/quran.ts during local development, as Vercel does online. */
function quranApi(): Plugin {
  return {
    name: 'quran-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, 'QF_')
      server.middlewares.use('/api/quran', async (req, res) => {
        const { answer } = await server.ssrLoadModule('/api/quran.ts')
        const match = req.headers['if-none-match']
        const response: Response = await answer(
          new Request(new URL(req.originalUrl ?? '', 'http://localhost'), {
            headers: match ? { 'If-None-Match': match } : {},
          }),
          { clientId: env.QF_CLIENT_ID, clientSecret: env.QF_CLIENT_SECRET, environment: env.QF_ENV },
        )
        res.writeHead(response.status, Object.fromEntries(response.headers))
        res.end(Buffer.from(await response.arrayBuffer()))
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), quranApi()],
})
