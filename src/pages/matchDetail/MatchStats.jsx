import { Swords, Zap, Users } from 'lucide-react'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import PlayerName from './PlayerName.jsx'
import { Card } from '../../components/ui.jsx'
import GameIcon from './GameIcon.jsx'
import { formatClock, formatCompact, nameOf, powersByPlayer, sumStat } from './matchModel.js'

/** Estadísticas que se comparan de equipo a equipo, en dos bloques, con cómo se saca cada una de un jugador. */
const COMPARE_GROUPS = [
  {
    key: 'economy',
    rows: [
      { key: 'score', pick: (p) => p.personalScore },
      { key: 'supplyGathered', pick: (p) => p.stats.supplyGathered },
      { key: 'energyGathered', pick: (p) => p.stats.energyGathered },
      { key: 'unitsTrained', pick: (p) => p.stats.unitsTrained },
      { key: 'techsResearched', pick: (p) => p.stats.techsResearched },
      { key: 'powersCast', pick: (p) => p.stats.powersCast },
    ],
  },
  {
    key: 'combat',
    rows: [
      { key: 'kills', pick: (p) => p.stats.kills },
      { key: 'valueKilled', pick: (p) => p.stats.valueKilled },
      { key: 'buildingsDestroyed', pick: (p) => p.stats.buildingsDestroyed },
      { key: 'unitsLost', pick: (p) => p.stats.unitsLost },
      { key: 'valueLost', pick: (p) => p.stats.valueLost },
      { key: 'buildingsLost', pick: (p) => p.stats.buildingsLost },
    ],
  },
]

/** Tu equipo contra el rival, estadística por estadística: cada barra reparte el total entre los dos. */
export function HeadToHead({ view }) {
  const { t } = useI18n()
  if (view.teams.length !== 2) return null
  const [a, b] = view.teams
  return (
    <Card eyebrow={t('matchDetail.h2h.eyebrow')} title={t('matchDetail.h2h.title')} icon={Swords}>
      <div className="md-h2h">
        {COMPARE_GROUPS.map((group) => (
          <div className="md-h2h__group" key={group.key}>
            <div className="md-h2h__heads">
              <span className="md-h2h__team">
                <i className="md-key" style={{ background: a.color }} aria-hidden="true" />
                {a.label}
              </span>
              <span className="eyebrow">{t(`matchDetail.h2h.group.${group.key}`)}</span>
              <span className="md-h2h__team md-h2h__team--right">
                {b.label}
                <i className="md-key" style={{ background: b.color }} aria-hidden="true" />
              </span>
            </div>
            {group.rows.map(({ key, pick }) => {
              const left = sumStat(a, pick)
              const right = sumStat(b, pick)
              const total = left + right
              const name = t(`matchDetail.stat.${key}`)
              return (
                <div className="md-h2h__row" key={key}>
                  <strong className="md-h2h__value">{formatCompact(left)}</strong>
                  <span className="md-h2h__name">{name}</span>
                  <strong className="md-h2h__value md-h2h__value--right">{formatCompact(right)}</strong>
                  <div className="md-split" role="img" aria-label={`${name}: ${a.label} ${formatCompact(left)}, ${b.label} ${formatCompact(right)}`}>
                    {total > 0 && (
                      <>
                        <span style={{ width: `${(left / total) * 100}%`, background: a.color }} />
                        <span style={{ width: `${(right / total) * 100}%`, background: b.color }} />
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </Card>
  )
}

const dash = <span className="faint">—</span>

function pair(a, b) {
  return `${formatCompact(a)} / ${formatCompact(b)}`
}

/** Una tabla por equipo con todo lo que hizo cada jugador y una fila de totales. */
export function PlayersTable({ view }) {
  const { t } = useI18n()
  const { leaderByApiId } = useReferenceData()
  return (
    <Card eyebrow={t('matchDetail.players.eyebrow')} title={t('matchDetail.players.title')} icon={Users}>
      {view.teams.map((team) => (
        <div key={team.teamId} className="md-teamtable">
          <h4 className="md-teamchart__title">
            <i className="md-key" style={{ background: team.color }} aria-hidden="true" />
            {team.label}
            {team.outcome != null && (
              <span className={team.outcome === 1 ? 'win' : 'loss'}> · {t(team.outcome === 1 ? 'matchDetail.won' : 'matchDetail.lost')}</span>
            )}
          </h4>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('matchDetail.col.player')}</th>
                  <th title={t('matchDetail.col.scoreHint')}>{t('matchDetail.stat.score')}</th>
                  <th title={t('matchDetail.col.unitsHint')}>{t('matchDetail.col.units')}</th>
                  <th title={t('matchDetail.stat.kills')}>{t('matchDetail.stat.kills')}</th>
                  <th title={t('matchDetail.col.buildingsHint')}>{t('matchDetail.col.buildings')}</th>
                  <th title={t('matchDetail.stat.supplyGathered')}>{t('matchDetail.col.supply')}</th>
                  <th title={t('matchDetail.stat.energyGathered')}>{t('matchDetail.col.energy')}</th>
                  <th title={t('matchDetail.col.spentHint')}>{t('matchDetail.col.spent')}</th>
                  <th title={t('matchDetail.stat.powersCast')}>{t('matchDetail.col.powers')}</th>
                  <th title={t('matchDetail.stat.techsResearched')}>{t('matchDetail.col.techs')}</th>
                  <th title={t('matchDetail.col.tiersHint')}>{t('matchDetail.col.tiers')}</th>
                  <th>{t('matchDetail.col.peak')}</th>
                  <th>{t('matchDetail.col.exit')}</th>
                </tr>
              </thead>
              <tbody>
                {team.players.map((p) => {
                  const leader = leaderByApiId(p.leaderId)
                  const s = p.stats
                  return (
                    <tr key={p.index}>
                      <td>
                        <span className="md-player">
                          <LeaderAvatar leader={leader ?? { alias: p.alias }} size={28} />
                          <span className="md-player__text">
                            <PlayerName player={p} />
                            {p.name && <span className="faint md-player__leader">{p.leaderName}</span>}
                          </span>
                          {p.you && <span className="chip chip--best md-you">{t('matchDetail.you')}</span>}
                        </span>
                      </td>
                      <td>{p.personalScore != null ? formatCompact(p.personalScore) : dash}</td>
                      <td>{pair(s.unitsTrained, s.unitsLost)}</td>
                      <td>{formatCompact(s.kills)}</td>
                      <td>{`${s.buildingsBuilt} / ${s.buildingsDestroyed} / ${s.buildingsLost}`}</td>
                      <td>{formatCompact(s.supplyGathered)}</td>
                      <td>{formatCompact(s.energyGathered)}</td>
                      <td>{pair(s.supplySpent, s.energySpent)}</td>
                      <td>{s.powersCast}</td>
                      <td>{s.techsResearched}</td>
                      <td className="muted">
                        {s.tech2AtSeconds != null ? formatClock(s.tech2AtSeconds) : '—'} / {s.tech3AtSeconds != null ? formatClock(s.tech3AtSeconds) : '—'}
                      </td>
                      <td>{s.peakPopulation}</td>
                      <td className="muted">{exitText(p, t)}</td>
                    </tr>
                  )
                })}
              </tbody>
              {team.players.length > 1 && (
                <tfoot>
                  <tr>
                    <td className="muted">{t('matchDetail.total')}</td>
                    <td>{formatCompact(sumStat(team, (p) => p.personalScore))}</td>
                    <td>{pair(sumStat(team, (p) => p.stats.unitsTrained), sumStat(team, (p) => p.stats.unitsLost))}</td>
                    <td>{formatCompact(sumStat(team, (p) => p.stats.kills))}</td>
                    <td>
                      {`${sumStat(team, (p) => p.stats.buildingsBuilt)} / ${sumStat(team, (p) => p.stats.buildingsDestroyed)} / ${sumStat(team, (p) => p.stats.buildingsLost)}`}
                    </td>
                    <td>{formatCompact(sumStat(team, (p) => p.stats.supplyGathered))}</td>
                    <td>{formatCompact(sumStat(team, (p) => p.stats.energyGathered))}</td>
                    <td>{pair(sumStat(team, (p) => p.stats.supplySpent), sumStat(team, (p) => p.stats.energySpent))}</td>
                    <td>{sumStat(team, (p) => p.stats.powersCast)}</td>
                    <td>{sumStat(team, (p) => p.stats.techsResearched)}</td>
                    <td />
                    <td />
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      ))}
      <p className="faint md-note">{t('matchDetail.players.note')}</p>
    </Card>
  )
}

function exitText(p, t) {
  if (p.eliminatedAtSeconds != null) return t('matchDetail.exit.eliminated', { time: formatClock(p.eliminatedAtSeconds) })
  if (p.leftAtSeconds != null) return t('matchDetail.exit.left', { time: formatClock(p.leftAtSeconds) })
  return '—'
}

/** Poderes de líder usados por cada jugador, con el nombre de la Metadata y cuántas veces. */
export function PowersUsed({ detail, view }) {
  const { t } = useI18n()
  const byPlayer = powersByPlayer(detail)
  return (
    <Card eyebrow={t('matchDetail.powers.eyebrow')} title={t('matchDetail.powers.title')} icon={Zap}>
      <div className="grid grid--2">
        {view.teams.map((team) => (
          <div key={team.teamId} className="md-powers">
            <h4 className="md-teamchart__title">
              <i className="md-key" style={{ background: team.color }} aria-hidden="true" />
              {team.label}
            </h4>
            {team.players.map((p) => {
              const used = byPlayer.get(p.index) ?? []
              return (
                <div className="md-powers__player" key={p.index}>
                  <span className="md-powers__who">
                    <i className="md-key" style={{ background: p.color }} aria-hidden="true" />
                    <PlayerName player={p} className="md-powers__name" />
                    {p.you && <span className="faint"> · {t('matchDetail.you')}</span>}
                  </span>
                  {used.length === 0 ? (
                    <span className="faint">{t('matchDetail.powers.none')}</span>
                  ) : (
                    <div className="chips">
                      {used.map((power) => (
                        <span
                          className="chip"
                          key={power.id}
                          title={t('matchDetail.powers.when', { times: power.times.map(formatClock).join(', ') })}
                        >
                          <GameIcon detail={detail} id={power.id} kind="power" size={22} />
                          {nameOf(detail, power.id)}
                          {power.count > 1 && <strong>×{power.count}</strong>}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </Card>
  )
}
