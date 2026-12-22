import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { TrendingDown, TrendingUp, Target } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { LeaderCell, SampleNote, TeamSizeChips, VerdictBadge, WinRateMeter } from '../../components/stats.jsx'
import { bestAndWorst, hasData, pct, sortByWinRate, toneOf, useLeaderResolver } from '../../components/statsFormat.js'
import { ApiErrorAlert, Card, Empty, SkeletonRows } from '../../components/ui.jsx'

const toneClass = (verdict) => ({ win: 'win', loss: 'loss', even: 'muted' })[toneOf(verdict)]

/** Lista corta de rivales (fuerte contra / débil contra): retrato, alias, win rate y partidas. */
function RivalList({ pairs, resolve }) {
  const { t, lang } = useI18n()
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')
  if (pairs.length === 0) return <Empty title={t('common.noData')}>{t('matchups.emptyHint')}</Empty>
  return (
    <div className="rows">
      {pairs.map((pair) => (
        <div key={pair.other.leaderId} className="row" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto 48px' }}>
          <LeaderCell leader={resolve(pair.other)} size={30} />
          <span className={`row__value ${toneClass(pair.verdict)}`} title={t('stats.interval', {
            low: pct(pair.winRateLow), high: pct(pair.winRateHigh), n: pair.matches,
          })}>{pct(pair.winRate)}</span>
          <span className="faint" style={{ textAlign: 'right', fontSize: 13 }}>{nf.format(pair.matches)}</span>
        </div>
      ))}
    </div>
  )
}

/** Un rival destacado (mejor counter, peor matchup): la etiqueta arriba y debajo el líder con su win rate. */
function RivalLine({ label, pair, resolve }) {
  return (
    <div className="row" style={{ gridTemplateColumns: '1fr', gap: 8 }}>
      <span className="eyebrow">{label}</span>
      {pair ? (
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <LeaderCell leader={resolve(pair.other)} size={30} />
          <span className={`row__value ${toneClass(pair.verdict)}`}>{pct(pair.winRate)}</span>
        </span>
      ) : (
        <span className="faint">—</span>
      )}
    </div>
  )
}

/** Rendimiento del líder contra cada rival, filtrable por tamaño de equipo. */
export default function LeaderMatchups() {
  const { t, lang } = useI18n()
  const { leader } = useOutletContext()
  const { leaders } = useReferenceData()
  const resolve = useLeaderResolver()
  const [teamSize, setTeamSize] = useState(null)
  const apiId = leader.apiId

  const report = useApi(
    (opts) => (apiId == null ? Promise.resolve(null) : api.leaderMatchups(apiId, { teamSize }, opts)),
    [apiId, teamSize],
  )

  // Al cambiar de tamaño de equipo se mantiene la tabla anterior (atenuada) para que no parpadee,
  // pero nunca la de otro líder.
  const previous = report.previous?.leader?.leaderId === apiId ? report.previous : null
  const shown = report.data ?? previous
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')

  // El mirror (el líder contra sí mismo) siempre ronda el 50 % y no aporta: se deja fuera.
  const pairs = (shown?.pairs ?? []).filter((p) => p.other.leaderId !== apiId)
  const enough = pairs.filter(hasData)
  // Fuerte contra: ventaja con respaldo estadístico, de mayor a menor extremo bajo del intervalo.
  const strong = enough.filter((p) => p.verdict === 'ABOVE_AVERAGE').sort((a, b) => b.winRateLow - a.winRateLow).slice(0, 3)
  // Débil contra: desventaja con respaldo, de menor a mayor extremo alto.
  const weak = enough.filter((p) => p.verdict === 'BELOW_AVERAGE').sort((a, b) => a.winRateHigh - b.winRateHigh).slice(0, 3)
  const { best, worst } = bestAndWorst(pairs)

  // Los 15 rivales siempre aparecen: primero los que tienen muestra (de mayor a menor win rate), luego el resto.
  const rows = sortByWinRate(pairs).map((pair) => ({ leader: resolve(pair.other), pair }))
  const seen = new Set(pairs.map((p) => p.other.leaderId))
  for (const l of leaders) {
    if (l.key !== leader.key && !seen.has(l.apiId)) rows.push({ leader: l, pair: null })
  }

  if (apiId == null) return <Empty center title={t('common.noData')}>{t('leaders.idPending')}</Empty>

  return (
    <>
      <TeamSizeChips value={teamSize} onChange={setTeamSize} />

      {report.error ? (
        <ApiErrorAlert error={report.error} />
      ) : (
        <>
          <div className="grid grid--3" style={{ opacity: report.loading && shown ? 0.55 : 1, transition: 'opacity .15s' }}>
            <Card eyebrow={t('matchups.strongEyebrow')} title={t('matchups.strong')} icon={TrendingUp}>
              {!shown ? <SkeletonRows rows={3} avatar bar={false} /> : <RivalList pairs={strong} resolve={resolve} />}
            </Card>
            <Card eyebrow={t('matchups.weakEyebrow')} title={t('matchups.weak')} icon={TrendingDown}>
              {!shown ? <SkeletonRows rows={3} avatar bar={false} /> : <RivalList pairs={weak} resolve={resolve} />}
            </Card>
            <Card eyebrow={t('matchups.countersEyebrow')} title={t('matchups.counters')} icon={Target}>
              <div className="rows">
                <RivalLine label={t('matchups.bestCounter')} pair={best} resolve={resolve} />
                <RivalLine label={t('matchups.worstMatchup')} pair={worst} resolve={resolve} />
              </div>
            </Card>
          </div>

          <Card
            eyebrow={teamSize == null ? t('common.allModes') : `${teamSize}v${teamSize}`}
            title={t('matchups.vsEach')}
            style={{ opacity: report.loading && shown ? 0.55 : 1, transition: 'opacity .15s' }}
          >
            {!shown ? <SkeletonRows rows={8} avatar /> : <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('matchups.col.rival')}</th>
                    <th>{t('matchups.col.games')}</th>
                    <th style={{ width: '40%' }}>{t('common.winRate')}</th>
                    <th>{t('matchups.col.verdict')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ leader: rival, pair }) => (
                    <tr key={rival.key}>
                      <td><LeaderCell leader={rival} /></td>
                      <td className={pair ? '' : 'faint'}>{pair ? nf.format(pair.matches) : '—'}</td>
                      <td>{pair ? <WinRateMeter stat={pair} /> : <span className="faint">—</span>}</td>
                      <td>{pair ? <VerdictBadge verdict={pair.verdict} /> : <span className="faint">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
          </Card>

          {shown && <SampleNote sample={shown.sample} minMatches={shown.minMatches} />}
        </>
      )}
    </>
  )
}
