import { useCallback, useMemo, useState } from 'react'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { buildView, withSignalEvents } from './matchModel.js'

/**
 * Equipos, colores y nombres de jugador de una partida ya cargada (null si no hay eventos), y los mismos eventos
 * con las señales de Juego limpio metidas en la línea de tiempo.
 */
export function useMatchView(data) {
  const { t } = useI18n()
  const { leaderByApiId } = useReferenceData()
  const view = useMemo(
    () => (data?.eventsAvailable
      ? buildView(data, (id) => leaderByApiId(id)?.alias, {
        unknownLeader: (id) => t('history.unknownLeader', { id }),
        yourTeam: t('matchDetail.yourTeam'),
        rivalTeam: t('matchDetail.rivalTeam'),
        teamN: (n) => t('matchDetail.teamN', { n }),
      })
      : null),
    [data, leaderByApiId, t],
  )
  const timeline = useMemo(() => (data?.eventsAvailable ? withSignalEvents(data) : data), [data])
  return { view, timeline }
}

/**
 * Qué filtros debe mostrar la línea de eventos. `pick` los cambia (desde la matriz o una señal) y `state.key`
 * cambia con cada uno: usado como `key` de la línea de eventos, la vuelve a montar con los filtros nuevos.
 */
export function useEventFocus() {
  const [state, setState] = useState({ initial: null, key: 0 })
  const pick = useCallback((next) => setState((s) => ({ initial: next, key: s.key + 1 })), [])
  return [state, pick]
}
