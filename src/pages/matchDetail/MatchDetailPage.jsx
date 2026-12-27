import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, History, LayoutDashboard, ShieldCheck, TriangleAlert } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import NeonTabs from '../../components/NeonTabs.jsx'
import { ApiErrorAlert, Card, Empty, Skeleton } from '../../components/ui.jsx'
import { formatClock } from './matchModel.js'
import MatchCharts from './MatchCharts.jsx'
import MatchEvents from './MatchEvents.jsx'
import MatchMatrix from './MatchMatrix.jsx'
import MatchSignals from './MatchSignals.jsx'
import MatchStory from './MatchStory.jsx'
import { HeadToHead, PlayersTable, PowersUsed } from './MatchStats.jsx'
import { useEventFocus, useMatchView } from './useMatchView.js'
import './matchDetail.css'

/** Detalle de una partida: quién ganó, cómo se comparan los equipos, gráficas y línea de eventos. */
export default function MatchDetailPage() {
  const { t } = useI18n()
  const { gamertag, matchId } = useParams()
  const navigate = useNavigate()
  const { mapName, playlistName } = useReferenceData()
  const detail = useApi((opts) => api.matchDetail(matchId, gamertag, opts), [matchId, gamertag])

  // Sin gamertag (por ejemplo, desde los récords) no hay perfil al que volver: se vuelve a la página anterior.
  const base = gamertag ? `/players/${encodeURIComponent(gamertag)}` : null
  const tabs = base ? [
    { to: `${base}/overview`, label: t('players.tab.overview'), icon: LayoutDashboard },
    { to: `${base}/history`, label: t('players.tab.history'), icon: History },
  ] : []
  const back = base ? (
    <Link to={`${base}/history`} className="md-back">
      <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
      {t('matchDetail.back', { gamertag })}
    </Link>
  ) : (
    <button type="button" className="md-back" onClick={() => navigate(-1)} style={{ background: 'none', border: 0, padding: 0 }}>
      <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
      {t('matchDetail.backGeneric')}
    </button>
  )

  const { data, view, timeline } = useMatchView(detail.data)
  const [focus, pick] = useEventFocus()

  let body
  if (detail.error) {
    body = <ApiErrorAlert error={detail.error} />
  } else if (!data) {
    body = (
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} />)}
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
    body = (
      <>
        <Header data={data} view={view} gamertag={gamertag} mapLabel={mapName(data.mapId) ?? t('history.unknownMap')} modeLabel={playlistName(data.playlistId)} />
        <MatchSignals detail={data} view={view} onPick={pick} />
        <MatchStory matchId={data.matchId} view={view} />
        <HeadToHead view={view} />
        <MatchCharts detail={data} view={view} />
        <PlayersTable view={view} />
        <PowersUsed detail={data} view={view} />
        <MatchMatrix detail={data} view={view} onPick={pick} />
        <MatchEvents key={focus.key} detail={timeline} view={view} initial={focus.initial} />
      </>
    )
  }

  return (
    <>
      {tabs.length > 0 && <NeonTabs items={tabs} label={t('players.tabsLabel')} />}
      {back}
      {body}
    </>
  )
}

function Header({ data, view, gamertag, mapLabel, modeLabel }) {
  const { t } = useI18n()
  const yours = view.teams.find((team) => team.yours)
  const winner = view.teams.find((team) => team.outcome === 1)
  const letter = view.hasYou ? { 1: 'W', 2: 'L' }[yours?.outcome] ?? '?' : null
  return (
    <Card className="card--flat" style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
      {letter && (
        <span className={`result result--${letter} md-badge`} title={t(`result.${letter}`)} aria-label={t(`result.${letter}`)}>
          {letter}
        </span>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 240px' }}>
        <span className="eyebrow">{t('matchDetail.eyebrow')}</span>
        <h2 style={{ fontSize: 30, fontWeight: 600 }}>{mapLabel}</h2>
        {!view.hasYou && winner && <span className="muted">{t('matchDetail.winner', { team: winner.label })}</span>}
        <div className="chips" style={{ marginTop: 6 }}>
          {modeLabel && <span className="chip">{modeLabel}</span>}
          {data.teamSize && <span className="chip">{`${data.teamSize}v${data.teamSize}`}</span>}
          <span className="chip">{t('matchDetail.duration', { time: formatClock(data.durationSeconds) })}</span>
        </div>
      </div>
      {gamertag && (
        <Link className="btn" to={`/integrity?gt=${encodeURIComponent(gamertag)}&m=${data.matchId}`}>
          <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
          {t('matchDetail.fairPlay')}
        </Link>
      )}
      {!data.complete && (
        <p className="md-warn">
          <TriangleAlert size={16} strokeWidth={1.6} aria-hidden="true" />
          {t('matchDetail.incomplete')}
        </p>
      )}
    </Card>
  )
}
