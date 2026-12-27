import { Link, useOutletContext } from 'react-router'
import { Handshake, Layers, Map as MapIcon, Shield, Trophy, TrendingUp, Users, Zap } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import FairEffect from '../../components/FairEffect.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import { SampleNote, VerdictBadge, WinRateMeter } from '../../components/stats.jsx'
import {
  bestAndWorst, gameModeKey, hasData, pct, shortMapId, toneOf, useLeaderResolver,
} from '../../components/statsFormat.js'
import { ApiErrorAlert, Card, Empty, Ring, SkeletonBlock, SkeletonRows } from '../../components/ui.jsx'
import { PowersTable } from '../stats/StatsPages.jsx'

/** Filas de un eje (tamaño de equipo, modo, mapa o rango): nombre, win rate con barra y partidas jugadas. */
function BreakdownRows({ stats, label, limit, loading }) {
  const { t, lang } = useI18n()
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')
  if (loading) {
    return <SkeletonRows rows={Math.min(limit ?? 4, 4)} />
  }
  if (!stats || stats.length === 0) {
    return <Empty title={t('common.noData')}>{t('leaders.overview.emptyHint')}</Empty>
  }
  return (
    <div className="rows">
      {stats.slice(0, limit ?? stats.length).map((s) => (
        <div key={s.key} className="row" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '6px 14px' }}>
          <span className="row__name">{label(s.key)}</span>
          <span className="faint" style={{ fontSize: 13 }}>{nf.format(s.matches)}</span>
          <div style={{ gridColumn: '1 / -1' }}><WinRateMeter stat={s} /></div>
        </div>
      ))}
    </div>
  )
}

/** El valor del eje con mejor win rate entre los que tienen muestra suficiente (por el extremo bajo del intervalo). */
function bestOf(stats) {
  return (stats ?? []).filter(hasData).reduce((best, s) => (!best || s.winRateLow > best.winRateLow ? s : best), null)
}

/** Mejor / peor rival: retrato, alias y el win rate contra él. */
function RivalKpi({ pair, resolve, loading }) {
  if (loading) {
    return (
      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }} aria-hidden="true">
        <SkeletonBlock width={34} height={34} circle />
        <span style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><SkeletonBlock width={90} height={12} /><SkeletonBlock width={44} height={12} /></span>
      </span>
    )
  }
  if (!pair) return <span className="kpi__value faint">—</span>
  const rival = resolve(pair.other)
  const tone = toneOf(pair.verdict)
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <LeaderAvatar leader={rival} size={34} />
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
        <span className="row__name">{rival.alias}</span>
        <span className={tone === 'win' ? 'win' : tone === 'loss' ? 'loss' : 'muted'} style={{ font: '600 15px var(--font-head)' }}>
          {pct(pair.winRate)}
        </span>
      </span>
    </span>
  )
}

/**
 * Vista principal del líder, con datos reales de la base permanente: win rate con su intervalo, popularidad,
 * mejor y peor rival, rendimiento por tamaño de equipo, modo de juego, mapa y rango.
 */
export default function LeaderOverview() {
  const { t, lang } = useI18n()
  const { leader } = useOutletContext()
  const { mapName, csrName } = useReferenceData()
  const resolve = useLeaderResolver()
  const apiId = leader.apiId

  const breakdown = useApi(
    (opts) => (apiId == null ? Promise.resolve(null) : api.leaderBreakdown(apiId, {}, opts)),
    [apiId],
  )
  const matchups = useApi(
    (opts) => (apiId == null ? Promise.resolve(null) : api.leaderMatchups(apiId, {}, opts)),
    [apiId],
  )

  const synergies = useApi(
    (opts) => (apiId == null ? Promise.resolve(null) : api.leaderSynergies(apiId, {}, opts)),
    [apiId],
  )

  const data = breakdown.data
  const overall = data?.overall
  const enough = hasData(overall)
  // El mirror (el líder contra sí mismo) siempre ronda el 50 % y no cuenta como mejor ni peor rival.
  const { best, worst } = bestAndWorst((matchups.data?.pairs ?? []).filter((p) => p.other.leaderId !== apiId))
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')
  // Mejores aliados: los de mayor extremo bajo del intervalo entre los que tienen muestra suficiente.
  const allies = (synergies.data?.pairs ?? [])
    .filter((p) => hasData(p) && p.verdict === 'ABOVE_AVERAGE')
    .sort((a, b) => b.winRateLow - a.winRateLow)
    .slice(0, 3)
  const bestSize = bestOf(data?.byTeamSize)
  const bestMode = bestOf(data?.byGameMode)

  if (apiId == null) {
    return <Empty center title={t('common.noData')}>{t('leaders.idPending')}</Empty>
  }

  return (
    <>
      <div className="grid grid--main">
        <Card eyebrow={leader.alias} title={t('leaders.overview.performance')} icon={TrendingUp}>
          {breakdown.error ? (
            <ApiErrorAlert error={breakdown.error} />
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                  <Ring value={enough ? overall.winRate : null} caption={t('common.winRate')} size={132} loading={breakdown.loading && !data} />
                  {overall && <VerdictBadge verdict={overall.verdict} />}
                </div>
                <div className="grid grid--kpi" style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <Users size={14} strokeWidth={1.5} aria-hidden="true" />{t('leaders.kpi.pickRate')}
                    </span>
                    {breakdown.loading ? <SkeletonBlock width={80} height={30} /> : <span className="kpi__value">{pct(overall?.pickRate)}</span>}
                    <span className="kpi__foot">{t('leaders.kpi.pickRateFoot')}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <TrendingUp size={14} strokeWidth={1.5} aria-hidden="true" />{t('leaders.kpi.bestVs')}
                    </span>
                    <RivalKpi pair={best} resolve={resolve} loading={matchups.loading} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <Shield size={14} strokeWidth={1.5} aria-hidden="true" />{t('leaders.kpi.worstVs')}
                    </span>
                    <RivalKpi pair={worst} resolve={resolve} loading={matchups.loading} />
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
                <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <Handshake size={14} strokeWidth={1.5} aria-hidden="true" />{t('leaders.overview.allies')}
                </span>
                {synergies.loading ? (
                  <div style={{ display: 'flex', gap: 8 }} aria-hidden="true">
                    <SkeletonBlock width={110} height={30} /><SkeletonBlock width={110} height={30} /><SkeletonBlock width={110} height={30} />
                  </div>
                ) : allies.length === 0 ? (
                  <span className="faint" style={{ fontSize: 13 }}>{t('leaders.overview.alliesEmpty')}</span>
                ) : (
                  <div className="chips">
                    {allies.map((ally) => {
                      const mate = resolve(ally.other)
                      return (
                        <span key={ally.other.leaderId} className="chip" title={t('stats.interval', {
                          low: pct(ally.winRateLow), high: pct(ally.winRateHigh), n: ally.matches,
                        })}>
                          <LeaderAvatar leader={mate} size={22} />
                          {mate.alias}
                          <span className="win" style={{ font: '600 14px var(--font-head)' }}>{pct(ally.winRate)}</span>
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>
              {overall && (
                <p className="note">
                  {enough
                    ? t('leaders.overview.interval', {
                      low: pct(overall.winRateLow), high: pct(overall.winRateHigh), n: nf.format(overall.matches),
                    })
                    : t('leaders.overview.fewGames', { n: nf.format(overall.matches), min: data.minMatches })}
                </p>
              )}
            </>
          )}
        </Card>

        <Card eyebrow={t('leaders.overview.modesEyebrow')} title={t('leaders.overview.modes')} icon={Layers}>
          {breakdown.error ? null : (
            <>
              {(bestSize || bestMode) && (
                <div className="chips">
                  {bestSize && (
                    <span className="chip chip--best">
                      <Trophy size={13} strokeWidth={1.8} aria-hidden="true" />
                      {t('leaders.overview.bestTeamSize', { size: `${bestSize.key}v${bestSize.key}` })}
                    </span>
                  )}
                  {bestMode && (
                    <span className="chip chip--best">
                      <Trophy size={13} strokeWidth={1.8} aria-hidden="true" />
                      {t('leaders.overview.bestMode', { mode: t(gameModeKey(bestMode.key)) })}
                    </span>
                  )}
                </div>
              )}
              <span className="eyebrow">{t('common.teamSize')}</span>
              <BreakdownRows
                stats={data?.byTeamSize}
                loading={breakdown.loading}
                label={(key) => `${key}v${key}`}
              />
              <span className="eyebrow">{t('leaders.overview.gameMode')}</span>
              <BreakdownRows
                stats={data?.byGameMode}
                loading={breakdown.loading}
                label={(key) => t(gameModeKey(key))}
              />
            </>
          )}
        </Card>
      </div>

      <FairEffect leader={leader} />

      <div className="grid grid--2">
        <Card eyebrow={t('leaders.overview.mapsEyebrow')} title={t('leaders.overview.maps')} icon={MapIcon}>
          {breakdown.error ? null : (
            <BreakdownRows
              stats={data?.byMap}
              loading={breakdown.loading}
              limit={8}
              label={(key) => mapName(key) ?? shortMapId(key)}
            />
          )}
        </Card>

        <Card eyebrow={t('leaders.overview.ranksEyebrow')} title={t('leaders.overview.ranks')} icon={Trophy}>
          {breakdown.error ? null : (
            <BreakdownRows
              stats={data?.byRank}
              loading={breakdown.loading}
              label={(key) => csrName(Number(key)) ?? `#${key}`}
            />
          )}
        </Card>
      </div>

      {data && <SampleNote sample={data.sample} minMatches={data.minMatches} />}

      <Card eyebrow={t('leaders.overview.powersEyebrow')} title={t('leaders.overview.powers')} icon={Zap}
        action={<Link to={`/leaders/${leader.key.toLowerCase()}/builds`} className="more" style={{ marginLeft: 'auto' }}>{t('common.seeMore')}</Link>}>
        <PowersTable leaderId={apiId} filters={{}} compact />
      </Card>
    </>
  )
}
