import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ExternalLink, Grid3x3 } from 'lucide-react'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import { Card } from '../../components/ui.jsx'
import GameIcon from './GameIcon.jsx'
import {
  EVENT_GROUPS, EVENT_KINDS, EVENT_PRESETS, formatClock, kindMatrix, minuteMatrix, nameOf, powerMatrix, signalList,
} from './matchModel.js'

const GROUP_ORDER = ['power', 'tech', 'unit', 'combat', 'build', 'map', 'match']
const MINUTE_PRESETS = ['all', 'powers', 'combat', 'build', 'tech', 'units']
const MAX_HEAT = 42 // % de color de equipo en la celda más alta: el texto sigue leyéndose encima

/**
 * Matriz «quién hizo qué»: una fila por jugador (con el total de su equipo) y una columna por tipo de evento, por
 * poder usado o por minuto. Cada número abre en la línea de eventos justo esos eventos (onPick).
 */
export default function MatchMatrix({ detail, view, onPick }) {
  const { t } = useI18n()
  const [mode, setMode] = useState('kinds')
  const [preset, setPreset] = useState('all')

  const kinds = useMemo(() => kindMatrix(detail), [detail])
  const powers = useMemo(() => powerMatrix(detail), [detail])
  const presetKinds = useMemo(() => new Set(EVENT_PRESETS[preset]), [preset])
  const minutes = useMemo(() => minuteMatrix(detail, presetKinds), [detail, presetKinds])
  const signals = useMemo(() => signalList(detail), [detail])

  const kindColumns = useMemo(() => {
    const present = new Set()
    for (const row of kinds.values()) for (const kind of Object.keys(row)) present.add(kind)
    return GROUP_ORDER.flatMap((group) => EVENT_KINDS.filter((k) => EVENT_GROUPS[k] === group && present.has(k)))
  }, [kinds])

  if (kindColumns.length === 0) return null

  const columns =
    mode === 'kinds' ? kindColumns : mode === 'powers' ? powers.columns : Array.from({ length: minutes.minutes }, (_, i) => i)

  /** Valor de una celda: número de eventos y, en poderes, los instantes en que se lanzó. */
  const cell = (player, column) => {
    if (mode === 'kinds') return { n: kinds.get(player)?.[column] ?? 0 }
    if (mode === 'powers') {
      const times = powers.rows.get(player)?.[column] ?? []
      return { n: times.length, times }
    }
    return { n: minutes.rows.get(player)?.[column] ?? 0 }
  }

  const pickFor = (players, column) => {
    if (mode === 'kinds') return onPick({ kinds: [column], players })
    if (mode === 'powers') return onPick({ kinds: ['POWER_CAST'], players, query: nameOf(detail, column) })
    return onPick({ kinds: [...presetKinds], players, range: [column * 60, column * 60 + 60] })
  }

  const pickPlayers = (players) => onPick({ kinds: [...EVENT_KINDS], players })

  const columnMax = (column) => {
    let max = 0
    for (const p of view.players) max = Math.max(max, cell(p.index, column).n)
    return max
  }
  // En «por minuto» la intensidad se mide contra la celda más alta de toda la tabla; en las otras, por columna.
  const tableMax = mode === 'minutes' ? Math.max(1, ...columns.map(columnMax)) : null
  const heat = (n, column) => {
    const max = tableMax ?? columnMax(column)
    return max > 0 ? Math.round((n / max) * MAX_HEAT) : 0
  }

  const columnLabel = (column) =>
    mode === 'kinds' ? t(`matchDetail.kind.${column}`) : mode === 'powers' ? nameOf(detail, column) : `${column + 1}′`

  const signalMinutes = new Set(signals.map((s) => Math.floor(s.t / 60)))

  return (
    <Card eyebrow={t('matchDetail.matrix.eyebrow')} title={t('matchDetail.matrix.title')} icon={Grid3x3}>
      <div className="md-controls">
        <div className="md-seg" role="group" aria-label={t('matchDetail.matrix.mode')}>
          {['kinds', 'powers', 'minutes'].map((key) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>
              {t(`matchDetail.matrix.mode.${key}`)}
            </button>
          ))}
        </div>
        {mode === 'minutes' && (
          <div className="md-filters__row" role="group" aria-label={t('matchDetail.matrix.counting')}>
            <span className="eyebrow">{t('matchDetail.matrix.counting')}</span>
            <div className="chips">
              {MINUTE_PRESETS.map((key) => (
                <button key={key} type="button" className="chip" aria-pressed={preset === key} onClick={() => setPreset(key)}>
                  {t(`matchDetail.preset.${key}`)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="muted md-hint">{t(`matchDetail.matrix.hint.${mode}`)}</p>

      {mode === 'powers' && powers.columns.length === 0 ? (
        <p className="faint md-hint">{t('matchDetail.matrix.noPowers')}</p>
      ) : (
        <div className="table-wrap md-matrix">
          <table className="table">
            <thead>
              <tr>
                <th className="md-matrix__who">{t('matchDetail.col.player')}</th>
                {columns.map((column) => (
                  <th key={column} className={`md-matrix__col md-matrix__col--${mode}`} title={columnLabel(column)}>
                    <button type="button" className="md-matrix__head" onClick={() => pickFor(null, column)}
                      aria-label={t('matchDetail.matrix.pickColumn', { name: columnLabel(column) })}>
                      {mode === 'powers' && <GameIcon detail={detail} id={column} kind="power" size={30} />}
                      <span>{columnLabel(column)}</span>
                    </button>
                  </th>
                ))}
                <th className="md-matrix__sum">{t('matchDetail.total')}</th>
              </tr>
            </thead>
            {view.teams.map((team) => (
              <tbody key={team.teamId}>
                <tr className="md-matrix__team">
                  <th colSpan={columns.length + 2} scope="colgroup">
                    <i className="md-key" style={{ background: team.color }} aria-hidden="true" />
                    {team.label}
                  </th>
                </tr>
                {team.players.map((p) => (
                  <MatrixRow key={p.index} player={p} columns={columns} cell={cell} heat={heat} mode={mode}
                    columnLabel={columnLabel} pickFor={pickFor} pickPlayers={pickPlayers}
                    signalMinutes={p.you ? signalMinutes : null} />
                ))}
                {team.players.length > 1 && (
                  <TotalRow team={team} columns={columns} cell={cell} columnLabel={columnLabel} pickFor={pickFor} />
                )}
              </tbody>
            ))}
          </table>
        </div>
      )}
      {signals.length > 0 && mode === 'minutes' && <p className="faint md-note">{t('matchDetail.matrix.signalNote')}</p>}
    </Card>
  )
}

function MatrixRow({ player, columns, cell, heat, mode, columnLabel, pickFor, pickPlayers, signalMinutes }) {
  const { t } = useI18n()
  const { leaderByApiId } = useReferenceData()
  const leader = leaderByApiId(player.leaderId)
  const cells = columns.map((column) => cell(player.index, column))
  const total = cells.reduce((sum, c) => sum + c.n, 0)
  return (
    <tr>
      <th scope="row" className="md-matrix__who">
        <button type="button" className="md-matrix__player" onClick={() => pickPlayers([player.index])}
          title={t('matchDetail.matrix.pickPlayer', { name: player.alias })}>
          <LeaderAvatar leader={leader ?? { alias: player.alias }} size={24} />
          <span className="row__name">{player.alias}</span>
          {player.you && <span className="chip chip--best md-you">{t('matchDetail.you')}</span>}
        </button>
        {player.name && (
          <Link to={`/players/${encodeURIComponent(player.name)}/overview`} className="md-matrix__profile"
            title={t('matchDetail.openProfile', { name: player.name })}
            aria-label={t('matchDetail.openProfile', { name: player.name })}>
            <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        )}
      </th>
      {columns.map((column, i) => {
        const { n, times } = cells[i]
        const flagged = signalMinutes != null && mode === 'minutes' && signalMinutes.has(column)
        return (
          <td key={column} className={`md-matrix__cell${flagged ? ' md-matrix__cell--signal' : ''}`}>
            {n > 0 ? (
              <button
                type="button"
                className="md-matrix__n"
                style={{ '--heat': player.color, '--level': heat(n, column) }}
                title={
                  mode === 'powers'
                    ? t('matchDetail.matrix.powerTimes', { n, times: times.map(formatClock).join(', ') })
                    : flagged ? t('matchDetail.matrix.signalHere') : undefined
                }
                aria-label={`${player.alias} · ${columnLabel(column)}: ${n}`}
                onClick={() => pickFor([player.index], column)}
              >
                {n}
              </button>
            ) : (
              <span className="faint" aria-label="0">·</span>
            )}
          </td>
        )
      })}
      <td className="md-matrix__sum"><strong>{total}</strong></td>
    </tr>
  )
}

function TotalRow({ team, columns, cell, columnLabel, pickFor }) {
  const { t } = useI18n()
  const indexes = team.players.map((p) => p.index)
  const sums = columns.map((column) => indexes.reduce((sum, index) => sum + cell(index, column).n, 0))
  const grand = sums.reduce((sum, n) => sum + n, 0)
  return (
    <tr className="md-matrix__totalrow">
      <th scope="row" className="md-matrix__who">{t('matchDetail.matrix.teamTotal')}</th>
      {columns.map((column, i) => {
        const n = sums[i]
        return (
          <td key={column} className="md-matrix__cell">
            {n > 0 ? (
              <button type="button" className="md-matrix__n md-matrix__n--plain" onClick={() => pickFor(indexes, column)}
                aria-label={`${team.label} · ${columnLabel(column)}: ${n}`}>
                {n}
              </button>
            ) : <span className="faint">·</span>}
          </td>
        )
      })}
      <td className="md-matrix__sum"><strong>{grand}</strong></td>
    </tr>
  )
}
