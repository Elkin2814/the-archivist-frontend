import { useMemo, useState } from 'react'
import { ChartLine } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { Card } from '../../components/ui.jsx'
import LineChart from './LineChart.jsx'
import { METRIC_GROUPS, formatCompact, niceScale, playerSeries, teamSeries } from './matchModel.js'

/** Gráficas de la partida: por equipo (tu equipo contra el rival) o por jugador, para la métrica elegida. */
export default function MatchCharts({ detail, view }) {
  const { t } = useI18n()
  const [mode, setMode] = useState('teams')
  const [metric, setMetric] = useState('totalSupply')
  const times = detail.timeline.times

  const teamLines = useMemo(
    () =>
      view.teams.map((team) => ({
        id: `team${team.teamId}`,
        label: team.label,
        color: team.color,
        strong: team.yours,
        values: teamSeries(detail, team, metric),
      })),
    [detail, view, metric],
  )

  const playerGroups = useMemo(() => {
    const groups = view.teams.map((team) => ({
      team,
      lines: team.players.map((p) => ({
        id: `player${p.index}`,
        label: p.you ? `${p.alias} · ${t('matchDetail.you')}` : p.alias,
        short: p.alias,
        color: p.color,
        strong: p.you,
        values: playerSeries(detail, p.index, metric),
      })),
    }))
    // Los dos equipos comparten el eje vertical: así se ve de un vistazo quién va por delante.
    let max = 0
    for (const g of groups) for (const l of g.lines) for (const v of l.values ?? []) if (v > max) max = v
    return { groups, scale: niceScale(max) }
  }, [detail, view, metric, t])

  const metricName = t(`matchDetail.metric.${metric}`)

  return (
    <Card eyebrow={t('matchDetail.charts.eyebrow')} title={t('matchDetail.charts.title')} icon={ChartLine}>
      <div className="md-controls">
        <div className="md-seg" role="group" aria-label={t('matchDetail.charts.mode')}>
          {['teams', 'players'].map((key) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>
              {t(`matchDetail.charts.mode.${key}`)}
            </button>
          ))}
        </div>
        <div className="md-metrics">
          {METRIC_GROUPS.map((group) => (
            <div className="md-metrics__group" key={group.key}>
              <span className="eyebrow">{t(`matchDetail.metricGroup.${group.key}`)}</span>
              <div className="chips">
                {group.metrics.map((key) => (
                  <button key={key} type="button" className="chip" aria-pressed={metric === key} onClick={() => setMetric(key)}>
                    {t(`matchDetail.metric.${key}`)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="muted md-hint">
        <strong>{metricName}.</strong> {t(`matchDetail.metricHint.${metric}`)}
      </p>

      {mode === 'teams' ? (
        <LineChart
          key="teams"
          times={times}
          series={teamLines}
          endLabel="value"
          ariaLabel={`${metricName}: ${t('matchDetail.charts.mode.teams')}`}
        />
      ) : (
        <div className="grid grid--2">
          {playerGroups.groups.map(({ team, lines }) => (
            <div className="md-teamchart" key={team.teamId}>
              <h4 className="md-teamchart__title">
                <i className="md-key" style={{ background: team.color }} aria-hidden="true" />
                {team.label}
              </h4>
              <LineChart
                times={times}
                series={lines}
                scale={playerGroups.scale}
                endLabel="name"
                format={formatCompact}
                height={230}
                ariaLabel={`${metricName}: ${team.label}`}
              />
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
