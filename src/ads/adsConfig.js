/**
 * Configuración de anuncios por variables de entorno de Vite (no son secretos: AdSense las muestra en el HTML).
 *   VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
 *   VITE_ADSENSE_SLOTS=home-inline:1234567890,page-bottom:2345678901,sidebar:3456789012
 *   VITE_ADS_PREVIEW=true   (muestra recuadros de muestra aunque no haya AdSense; por defecto solo en desarrollo)
 */
const env = import.meta.env

export const adClient = () => env.VITE_ADSENSE_CLIENT || null

const slots = Object.fromEntries(
  String(env.VITE_ADSENSE_SLOTS ?? '')
    .split(',')
    .map((pair) => pair.split(':').map((s) => s.trim()))
    .filter(([key, id]) => key && id),
)

export const adSlotId = (placement) => slots[placement] ?? null

export const adsPreview = () => env.VITE_ADS_PREVIEW === 'true' || (env.DEV && env.VITE_ADS_PREVIEW !== 'false')

let loaded = false

/** Carga el script de AdSense una sola vez y solo cuando hay un anuncio que mostrar. */
export function loadAdsScript(client) {
  if (loaded || typeof document === 'undefined') return
  loaded = true
  const script = document.createElement('script')
  script.async = true
  script.crossOrigin = 'anonymous'
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
  document.head.appendChild(script)
}
