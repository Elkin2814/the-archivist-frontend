import { useMemo } from 'react'
import { BrainCircuit } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { Card, SkeletonRows } from '../../components/ui.jsx'
import { roundK, whole } from '../guides/guideFormat.js'
import LineChart from './LineChart.jsx'
import '../guides/guides.css'

const SCALE = { max: 100, ticks: [0, 25, 50, 75, 100] }

/**
 * Análisis de la IA de una partida: probabilidad por minuto, momentos clave y cada jugador frente a quienes ganan con su
 * líder. Solo aparece en partidas archivadas; si no hay análisis, la tarjeta no se dibuja.
 */
export default function MatchStory({ matchId, view }) {
  const { t } = useI18n()
  const report = useApi((opts) => api.aiStory(matchId, opts), [matchId])
  const story = report.data
  const team = story && view.teams.find((x) => x.teamId === story.teamId)
  // Es un extra: si falla o no hay datos, la página sigue igual que siempre.
  if (report.error || (!report.loading && !team)) return null
  if (!story) return <Card eyebrow={t('story.eyebrow')} title={t('story.loading')} icon={BrainCircuit}><SkeletonRows rows={2} /></Card>
  return <Story story={story} team={team} view={view} />
}

function Story({ story, team, view }) {
  const { t } = useI18n()
  // El backend cuenta la historia desde el ganador. Si perdiste tú, la gráfica se da vuelta para mostrar tu lado.
  const flip = view.hasYou && !team.yours
  const shown = flip ? view.teams.find((x) => x !== team) ?? team : team
  const side = (p) => (flip ? 100 - p : p)
  const times = useMemo(() => [0, ...story.curve.map((_, i) => (i + 1) * 60)], [story])
  const values = [story.start, ...story.curve].map(side)
  const lowest = Math.min(...story.curve)

  const lines = [t('story.before', { team: shown.label, start: whole(side(story.start)) })]
  if (lowest < 25) lines.push(t('story.upset', { team: team.label, min: whole(lowest) }))
  else if (story.start < 40) lines.push(t('story.upsetStart', { team: team.label, start: whole(story.start) }))
  lines.push(story.decided != null && story.decided < story.curve.length ? t('story.decided', { n: story.decided }) : t('story.late'))

  return (
    <Card eyebrow={t('story.eyebrow')} title={t('story.title')} icon={BrainCircuit}>
      <p className="ai-lead">{lines.join(' ')}</p>
      <div className="ai-story">
        <section className="ai-block">
          <h4>{t('story.chart')}: {shown.label}</h4>
          <LineChart times={times} scale={SCALE} height={230} endLabel="value" format={(v) => whole(v)} ariaLabel={t('story.chart')}
            series={[{ id: 'p', label: shown.label, color: shown.color, values, strong: true }]} />
        </section>
        <section className="ai-block">
          <h4>{t('story.turns')}</h4>
          {story.turns.length === 0 ? <p className="note">{t('story.turns.none')}</p> : (
            <ul className="ai-turns">
              {story.turns.map((turn) => (
                <li key={`${turn.fromMinute}-${turn.toMinute}`} className={side(turn.to) > side(turn.from) ? 'is-up' : 'is-down'}>
                  <span className="faint">{t('story.turn', { from: turn.fromMinute, to: turn.toMinute })}</span>
                  <span>
                    {t('story.turnUp', { team: shown.label, a: whole(side(turn.from)), b: whole(side(turn.to)) })}
                    {turn.reasons.length > 0 && ` ${t('story.reason')} ${turn.reasons.map((r) => t(`reason.${r}`)).join(', ')}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <Checks story={story} view={view} />
    </Card>
  )
}

/** Lo más útil que se puede decir de un jugador en una frase, o null si no hay nada claro. */
function tip(player, checks, t) {
  const name = player.alias
  const late = (key) => checks.find((c, i) => c.minute >= 4 && c[key] < 0 && checks[i + 1]?.[key] < 0)
  const economy = late('economyGrade')
  if (economy) return t('story.tip.economy', { name, m: economy.minute })
  const army = late('armyGrade')
  if (army) return t('story.tip.army', { name, m: army.minute })
  if (checks.length >= 3 && checks.every((c) => c.economyGrade >= 0 && c.armyGrade >= 0)) return t('story.tip.good', { name })
  return null
}

function Checks({ story, view }) {
  const { t } = useI18n()
  const players = story.players
    .map((p) => ({ player: view.playerByIndex.get(p.playerIndex), checks: p.checks }))
    .filter((p) => p.player && p.checks.length > 0)
    .sort((a, b) => Number(b.player.you) - Number(a.player.you) || Number(b.player.yours) - Number(a.player.yours))
  if (players.length === 0) return null
  const minutes = [...new Set(players.flatMap((p) => p.checks.map((c) => c.minute)))].sort((a, b) => a - b)
  // Con un jugador buscado, el consejo es para él; nunca se señala por su nombre a los demás.
  const advice = players.filter((p) => p.player.you).map((p) => tip(p.player, p.checks, t)).filter(Boolean)
  const cell = (c, value, goal, grade) => (
    <td key={c.minute} className={`is-${grade}`} title={`${t('story.check', { m: c.minute, value: roundK(value), goal: roundK(goal) })}, ${t(`story.grade.${grade}`)}`}>
      {roundK(value)}
    </td>
  )
  return (
    <section className="ai-block">
      <h4>{t('story.players')}</h4>
      <p className="note">{t('story.players.body')}</p>
      {advice.map((a) => <p key={a} className="ai-insight"><BrainCircuit size={18} strokeWidth={1.5} aria-hidden="true" /><span>{a}</span></p>)}
      <div className="ai-check-tables">
        {[['economy', 'earned', 'earnedGoal', 'economyGrade'], ['army', 'population', 'populationGoal', 'armyGrade']].map(([key, value, goal, grade]) => (
          <div key={key} className="table-wrap">
            <table className="ai-checks">
              <thead><tr><th style={{ textAlign: 'left' }}>{t(`story.${key}`)}</th>{minutes.map((m) => <th key={m} scope="col">{m}′</th>)}</tr></thead>
              <tbody>
                {players.map(({ player, checks }) => (
                  <tr key={player.index}>
                    <th scope="row"><i className="md-key" style={{ background: player.color }} aria-hidden="true" /> {player.alias}</th>
                    {minutes.map((m) => {
                      const c = checks.find((x) => x.minute === m)
                      return c ? cell(c, c[value], c[goal], c[grade]) : <td key={m} aria-label="—" />
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  )
}
