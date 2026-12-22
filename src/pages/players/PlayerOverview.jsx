import { useOutletContext } from 'react-router'
import { Activity, Layers, Medal, Swords } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import { WinRateMeter } from '../../components/stats.jsx'
import { timeAgo } from '../../components/metaFormat.js'
import { Bar, Card, Empty, Ring, Skeleton } from '../../components/ui.jsx'

/** Menos partidas que esto con un líder o modo: el porcentaje se muestra atenuado (no dice mucho). */
const FEW = 5

/** Rango oficial, MMR, puesto en el leaderboard y win rate con intervalo en cada cola jugada. */
function Classification({ gamertag }) {
  const { t, lang } = useI18n()
  const report = useApi((opts) => api.playerClassification(gamertag, opts), [gamertag])
  const lines = (report.data?.playlists ?? []).filter((p) => p.matches > 0)
  if (report.error || (report.data && lines.length === 0)) return null
  return (
    <Card eyebrow={t('players.class.eyebrow')} title={t('players.class.title')} icon={Medal}>
      {!report.data ? <Skeleton width="80%" /> : (
        <div className="table-wrap">
          <table className="table mx-table">
            <thead>
              <tr>
                <th>{t('players.class.queue')}</th>
                <th>{t('rankings.col.rank')}</th>
                <th className="mx-num">MMR</th>
                <th className="mx-num">{t('players.class.percentile')}</th>
                <th className="mx-num">{t('players.class.leaderboard')}</th>
                <th style={{ width: '24%' }}>{t('common.winRate')}</th>
                <th className="mx-num">{t('common.games')}</th>
                <th>{t('rankings.col.last')}</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((p) => {
                const s = p.standing
                const verdict = p.matches < 10 ? 'INSUFFICIENT_DATA' : p.winRateLow > 50 ? 'ABOVE_AVERAGE' : p.winRateHigh < 50 ? 'BELOW_AVERAGE' : 'AVERAGE'
                return (
                  <tr key={p.playlistId}>
                    <td className="row__name">{p.playlistName ?? '—'}</td>
                    <td>
                      {s?.designationName ? (
                        <span className="mx-designation">
                          <span>{s.designationName}{s.tier ? ` ${s.tier}` : ''}</span>
                          <small>{s.csr ? t('rankings.csr', { csr: s.csr }) : p.provisional ? t('players.class.provisional') : ''}</small>
                        </span>
                      ) : <span className="faint">—</span>}
                    </td>
                    <td className="mx-num">{s?.mmr ? Math.round(s.mmr) : '—'}</td>
                    <td className="mx-num" title={s?.percentileSample ? t('players.class.percentileTitle', { n: s.percentileSample }) : undefined}>
                      {s?.mmrPercentile != null ? t('players.class.top', { n: Math.max(0.1, 100 - s.mmrPercentile).toFixed(1) }) : '—'}
                    </td>
                    <td className="mx-num">{p.leaderboardRank ? `#${p.leaderboardRank}` : '—'}</td>
                    <td><WinRateMeter stat={{ ...p, verdict }} /></td>
                    <td className="mx-num">{p.matches}</td>
                    <td className="faint">{timeAgo(p.lastMatch, lang)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="note">{t('players.class.note')}</p>
    </Card>
  )
}

export default function PlayerOverview() {
  const { t, tn } = useI18n()
  const { summary, refreshing, playlistId, gamertag } = useOutletContext()
  const { leaderByKey } = useReferenceData()
  const data = summary.data

  if (summary.loading && !data) {
    return (
      <Card>
        <Skeleton width="40%" /><Skeleton /><Skeleton width="70%" />
      </Card>
    )
  }
  if (!data) return null

  const o = data.overall
  if (o.matches === 0) {
    return playlistId ? (
      <Empty center title={t('players.overview.emptyModeTitle')}>{t('players.overview.emptyModeBody')}</Empty>
    ) : (
      <Empty center title={t('players.overview.emptyTitle')}>{t('players.overview.emptyBody')}</Empty>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, opacity: refreshing ? 0.5 : 1, transition: 'opacity .2s' }}>
      <div className="grid grid--main">
        <Card eyebrow={t('players.overview.matchmaking')} title={t('players.overview.record')} icon={Activity}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
            <Ring value={o.winRate} caption={t('common.winRate')} size={132} />
            <div className="grid" style={{ flex: 1, minWidth: 240, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              {[
                ['games', o.matches, ''],
                ['wins', o.wins, 'kpi__value--accent'],
                ['losses', o.losses, ''],
              ].map(([key, value, cls]) => (
                <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span className="eyebrow">{t(`common.${key}`)}</span>
                  <span className={`kpi__value ${cls}`}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card eyebrow={t('players.overview.formEyebrow', { n: data.recentForm.length })} title={t('players.overview.form')}>
          {data.recentForm.length === 0 ? (
            <Empty>{t('common.noData')}</Empty>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 26px))', gap: 6 }}>
                {data.recentForm.map((r, i) => (
                  <span key={i} className={`result result--${r}`} title={t(`result.${r}`)} style={{ width: '100%' }}>{r}</span>
                ))}
              </div>
              <span className="muted" style={{ fontSize: 13 }}>
                {t('players.overview.formSummary', {
                  w: data.recentForm.filter((r) => r === 'W').length,
                  l: data.recentForm.filter((r) => r === 'L').length,
                })}
              </span>
            </>
          )}
        </Card>
      </div>

      {!playlistId && <Classification gamertag={gamertag} />}

      <div className="grid grid--main">
        <Card eyebrow={t('players.overview.leadersEyebrow')} title={t('players.overview.leaders')} icon={Swords}>
          <div className="rows">
            {data.byLeader.map((line) => {
              const leader = leaderByKey(line.key) ?? { alias: line.name, faction: line.faction }
              return (
                <div key={line.leaderId} className="row" style={{ gridTemplateColumns: '40px minmax(0,1fr) minmax(90px,1.2fr) 56px' }}>
                  <LeaderAvatar leader={leader} size={38} />
                  <div style={{ minWidth: 0 }}>
                    <div className="row__name">{line.alias ?? line.name}</div>
                    <div className="faint" style={{ fontSize: 13 }}>
                      {tn('players.overview.gamesLine', line.matches, { games: line.matches, wins: line.wins, losses: line.losses })}
                    </div>
                  </div>
                  <Bar value={line.matches < FEW ? null : line.winRate} />
                  <span className={`row__value ${line.matches < FEW ? 'faint' : ''}`} title={line.matches < FEW ? t('stats.fewGames', { n: line.matches }) : undefined}>{line.winRate}%</span>
                </div>
              )
            })}
          </div>
        </Card>

        <Card eyebrow={t('players.overview.modesEyebrow')} title={t('players.overview.modes')} icon={Layers}>
          <div className="rows">
            {data.byGameMode.map((m) => (
              <div key={m.gameMode} className="row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                <div>
                  <div className="row__name">{t(`mode.${m.gameMode}`)}</div>
                  <div className="faint" style={{ fontSize: 13 }}>
                    {tn('players.overview.gamesLine', m.matches, { games: m.matches, wins: m.wins, losses: m.losses })}
                  </div>
                </div>
                <span className={`row__value ${m.matches < FEW ? 'faint' : ''}`}>{m.winRate}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
