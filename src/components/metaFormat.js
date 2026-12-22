/** Utilidades sin componentes para las pantallas del meta (filtros, formatos). */

/** Bandas de rango CSR para filtrar (designación al empezar la partida). */
export const RANK_BANDS = {
  all: {},
  low: { minDesignation: 1, maxDesignation: 3 },
  mid: { minDesignation: 4, maxDesignation: 5 },
  high: { minDesignation: 6, maxDesignation: 7 },
}

/** Filtros del backend a partir del tamaño de equipo y la banda de rango. */
export const metaFilters = (teamSize, band) => ({ teamSize, ...(RANK_BANDS[band] ?? {}) })

/** "17 min" o "1 h 05 min" (las partidas de Halo Wars 2 rara vez pasan de una hora). */
export function formatMinutes(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return '—'
  const total = Math.round(seconds / 60)
  if (total < 60) return `${total} min`
  return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')} min`
}

/** Fecha corta según idioma. */
export function shortDate(iso, lang) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short' }).format(new Date(iso))
}

/** "hace 3 h" / "3h ago" con Intl.RelativeTimeFormat. */
export function timeAgo(iso, lang) {
  if (!iso) return '—'
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(lang === 'en' ? 'en' : 'es', { numeric: 'auto' })
  const abs = Math.abs(diff)
  if (abs < 60) return rtf.format(Math.round(diff), 'second')
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 604800) return rtf.format(Math.round(diff / 86400), 'day')
  if (abs < 2629800) return rtf.format(Math.round(diff / 604800), 'week')
  return rtf.format(Math.round(diff / 2629800), 'month')
}

/** Formateador de números según idioma. */
export const numberFormat = (lang) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')

/** Nombre legible de un poder si la Metadata aún no lo tiene: "UnscHoloDecoy1_MP" → "Holo Decoy". */
export function powerLabel(power) {
  if (power.name) return power.name
  return power.powerKey
    .replace(/_?mp$/i, '')
    .replace(/\d+$/, '')
    .replace(/^(Unsc|Cov)(?=[A-Z])/, '')
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
}

/** Fecha con año (vencimientos, cuentas). */
export function longDate(iso, lang) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso))
}
