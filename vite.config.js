import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/**
 * Al compilar genera, según las variables de entorno, los archivos que piden los buscadores y AdSense:
 *   VITE_SITE_URL=https://tu-dominio.com      -> robots.txt (con el sitemap) y sitemap.xml
 *   VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX -> ads.txt
 * Sin la variable correspondiente, ese archivo no se genera (y se avisa), para no publicar valores falsos.
 */
// Cada líder y pestaña tiene su página (el juego ya no recibe líderes nuevos, así que la lista no cambia).
const LEADER_KEYS = ['cutter', 'isabel', 'anders', 'forge', 'kinsano', 'johnson', 'jerome', 'serina',
  'decimus', 'atriox', 'shipmaster', 'colony', 'arbiter', 'yapyap', 'voridus', 'pavium']
const LEADER_PATHS = LEADER_KEYS.flatMap((key) => ['overview', 'matchups', 'builds', 'strategy'].map((tab) => `/leaders/${key}/${tab}`))

const PUBLIC_PATHS = ['/', '/leaders', ...LEADER_PATHS, '/players', '/rankings/top', '/rankings/distribution', '/rankings/records',
  '/stats/leaders', '/stats/maps', '/stats/powers', '/stats/modes', '/synergy', '/integrity', '/guides/plan', '/guides/ask', '/guides/meta', '/guides/model',
  '/legal/privacy', '/legal/terms', '/legal/cookies']

function seoFiles(env) {
  return {
    name: 'archivist-seo-files',
    generateBundle() {
      const site = (env.VITE_SITE_URL ?? '').replace(/\/+$/, '')
      if (site) {
        const today = new Date().toISOString().slice(0, 10)
        const urls = PUBLIC_PATHS.map((p) => `  <url><loc>${site}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod></url>`).join('\n')
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` })
        this.emitFile({ type: 'asset', fileName: 'robots.txt',
          // Google necesita leer estas rutas de consulta para ver las páginas con datos; el resto de la API queda cerrado.
          source: `User-agent: *\nAllow: /\nAllow: /api/leaders\nAllow: /api/metadata/\nAllow: /api/stats/\nDisallow: /account/\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n` })
      } else {
        this.warn('VITE_SITE_URL no está definido: no se generan robots.txt ni sitemap.xml.')
      }
      const client = env.VITE_ADSENSE_CLIENT ?? ''
      if (client) {
        // AdSense pide "pub-XXXX" (sin el prefijo "ca-"); f08c47fec0942fa0 es el identificador fijo de Google.
        this.emitFile({ type: 'asset', fileName: 'ads.txt', source: `google.com, ${client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n` })
      } else {
        this.warn('VITE_ADSENSE_CLIENT no está definido: no se genera ads.txt.')
      }
    },
  }
}

// En desarrollo, /api/* se reenvía al backend de Spring Boot (puerto 8080),
// así el navegador no necesita CORS y la URL del backend vive en un solo lugar.
export default defineConfig(({ mode }) => ({
  plugins: [react(), seoFiles(loadEnv(mode, process.cwd(), 'VITE_'))],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL ?? 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
}))
