import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { ExternalLink, ListTree, X } from 'lucide-react'
import { api } from '../api/client.js'
import { useApi } from '../api/useApi.js'
import { useReferenceData } from '../api/ReferenceDataContext.jsx'
import { useI18n } from '../i18n/I18nContext.jsx'
import { ApiErrorAlert, Card, Empty, Skeleton } from '../components/ui.jsx'
import MatchEvents from './matchDetail/MatchEvents.jsx'
import MatchMatrix from './matchDetail/MatchMatrix.jsx'
import MatchSignals from './matchDetail/MatchSignals.jsx'
import { PowersUsed } from './matchDetail/MatchStats.jsx'
import { formatClock } from './matchDetail/matchModel.js'
import { useEventFocus, useMatchView } from './matchDetail/useMatchView.js'
import './matchDetail/matchDetail.css'

/**
 * Análisis de eventos de una partida dentro de "Juego limpio": qué señales saltaron y en qué momento exacto, quién
 * hizo qué (matriz jugadores × eventos), poderes con su imagen y la línea de eventos. Los eventos son de toda la
 * partida; las señales, solo del jugador que se está revisando. `focusSignal` (opcional) abre ya en el momento de
 * una señal concreta: { around: segundo }.
 */
export default function IntegrityMatch({ gamertag, matchId, focusSignal, onClose }) {
  const { t } = useI18n()
  const { mapName, playlistName } = useReferenceData()
  const detail = useApi((opts) => api.matchDetail(matchId, gamertag, opts), [matchId, gamertag])
  const data = detail.data
  const { view, timeline } = useMatchView(data)
  const [focus, pick] = useEventFocus()
  const top = useRef(null)
  useEffect(() => {
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [matchId])

  const close = (
    <button type="button" className="btn md-reset" onClick={onClose}>
      <X size={14} strokeWidth={1.8} aria-hidden="true" />
      {t('integrity.match.close')}
    </button>
  )

  let body
  if (detail.error) {
    body = <ApiErrorAlert error={detail.error} />
  } else if (!data) {
    body = (
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} />)}
          <p className="faint" style={{ fontSize: 13 }}>{t('integrity.match.loading')}</p>
        </div>
      </Card>
    )
  } else if (!data.eventsAvailable || !view || view.players.length === 0) {
    body = (
      <Card>
        <Empty center title={t('matchDetail.unavailableTitle')}>{t('matchDetail.unavailableBody')}</Empty>
      </Card>
    )
  } else {
    const yours = view.teams.find((team) => team.yours)
    const letter = view.hasYou ? { 1: 'W', 2: 'L' }[yours?.outcome] ?? '?' : null
    body = (
      <>
        <Card className="card--flat" style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          {letter && (
            <span className={`result result--${letter}`} title={t(`result.${letter}`)}>{letter}</span>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 220px' }}>
            <span className="eyebrow">{t('integrity.match.eyebrow')}</span>
            <h3 style={{ fontSize: 22, fontWeight: 600 }}>{mapName(data.mapId) ?? t('history.unknownMap')}</h3>
            <div className="chips">
              {playlistName(data.playlistId) && <span className="chip">{playlistName(data.playlistId)}</span>}
              {data.teamSize && <span className="chip">{`${data.teamSize}v${data.teamSize}`}</span>}
              <span className="chip">{t('matchDetail.duration', { time: formatClock(data.durationSeconds) })}</span>
            </div>
          </div>
          <Link className="btn" to={`/players/${encodeURIComponent(gamertag)}/matches/${matchId}`}>
            <ExternalLink size={14} strokeWidth={1.8} aria-hidden="true" />
            {t('integrity.match.full')}
          </Link>
          {close}
        </Card>
        <MatchSignals detail={data} view={view} onPick={pick} />
        <MatchMatrix detail={data} view={view} onPick={pick} />
        <PowersUsed detail={data} view={view} />
        <MatchEvents
          key={`${matchId}-${focus.key}`}
          detail={timeline}
          view={view}
          initial={focus.initial ?? focusSignal ?? null}
        />
      </>
    )
  }

  return (
    <section ref={top} className="md-integrity" aria-label={t('integrity.match.title')}>
      <h2 className="md-integrity__title">
        <ListTree size={18} strokeWidth={1.6} aria-hidden="true" />
        {t('integrity.match.title')}
      </h2>
      {body}
    </section>
  )
}
