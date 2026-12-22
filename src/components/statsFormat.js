import { useReferenceData } from '../api/ReferenceDataContext.jsx'

/** Porcentaje con un decimal (el backend ya lo entrega en 0–100); "—" si no hay dato. */
export const pct = (value) => (value == null ? '—' : `${value.toFixed(1)}%`)

/** True si la muestra alcanza el mínimo que fija el backend (si no, el veredicto es INSUFFICIENT_DATA). */
export const hasData = (stat) => Boolean(stat) && stat.verdict !== 'INSUFFICIENT_DATA'

/** Color del veredicto frente al 50 % esperado: por encima = win, por debajo = loss, el resto neutro. */
export function toneOf(verdict) {
  if (verdict === 'ABOVE_AVERAGE') return 'win'
  if (verdict === 'BELOW_AVERAGE') return 'loss'
  return 'even'
}

/** Código de GameMode de la Halo API → clave de i18n (mode.*). */
const GAME_MODE_KEYS = {
  0: 'UNKNOWN', 1: 'CAMPAIGN_SOLO', 2: 'CAMPAIGN_COOPERATIVE', 3: 'DEATHMATCH', 4: 'DOMINATION',
  5: 'STRONGHOLDS', 6: 'BLITZ', 7: 'FIREFIGHT', 8: 'NORMAL_TUTORIAL', 9: 'BLITZ_TUTORIAL',
}
export const gameModeKey = (code) => `mode.${GAME_MODE_KEYS[Number(code)] ?? 'UNKNOWN'}`

/** Último tramo de un id de mapa ("skirmish\design\MP_Fracture\MP_Fracture" → "MP_Fracture"), por si falta en la Metadata. */
export const shortMapId = (id) => String(id).split(/[\\/]/).filter(Boolean).pop() ?? String(id)

/**
 * Convierte la referencia de líder que entrega /stats ({ leaderId, displayName, alias, faction })
 * en el líder completo del catálogo (con imagen); si no lo conoce, arma uno mínimo para mostrarlo igual.
 */
export function useLeaderResolver() {
  const { leaderByApiId } = useReferenceData()
  return (ref) =>
    leaderByApiId(ref.leaderId) ?? {
      key: String(ref.leaderId),
      name: ref.displayName,
      alias: ref.alias ?? ref.displayName,
      faction: ref.faction ?? 'UNKNOWN',
    }
}

/**
 * Mejor y peor entre los que tienen muestra suficiente. Se compara con el extremo del intervalo que da menos
 * margen (el bajo para el mejor, el alto para el peor): un 62 % en 35 partidas no le gana a un 59 % en 500.
 */
export function bestAndWorst(pairs) {
  const enough = (pairs ?? []).filter(hasData)
  const best = enough.reduce((a, p) => (!a || p.winRateLow > a.winRateLow ? p : a), null)
  const worst = enough.reduce((a, p) => (!a || p.winRateHigh < a.winRateHigh ? p : a), null)
  return { best, worst: worst && worst !== best ? worst : null }
}

/** De mayor a menor win rate; quien no tiene muestra suficiente va al final. No modifica la lista original. */
export function sortByWinRate(items) {
  return [...items].sort((a, b) => {
    const diff = Number(!hasData(a)) - Number(!hasData(b))
    return diff !== 0 ? diff : b.winRate - a.winRate
  })
}
