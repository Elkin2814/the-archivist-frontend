import { useMemo, useState } from 'react'
import { Link, Outlet } from 'react-router'
import { Clock, Layers, Map as MapIcon, Shield, Swords, TrendingUp, Users, Zap } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import NeonTabs from '../../components/NeonTabs.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import { LeaderCell, SampleNote, VerdictBadge, WinRateMeter } from '../../components/stats.jsx'
import { gameModeKey, hasData, pct, shortMapId, toneOf, useLeaderResolver } from '../../components/statsFormat.js'
import { ChipGroup, Columns, FactionBar, MetaFilters, PowerIcon } from '../../components/meta.jsx'
import { formatMinutes, metaFilters, numberFormat, powerLabel } from '../../components/metaFormat.js'
import { powerType } from '../../components/gameNames.js'
import { ApiErrorAlert, Bar, Card, Empty, SkeletonRows } from '../../components/ui.jsx'

export default function StatsLayout() {
  const { t } = useI18n()
  const tabs = [
    { to: '/stats/leaders', label: t('stats.tab.leaders'), icon: Shield },
    { to: '/stats/maps', label: t('stats.tab.maps'), icon: MapIcon },
    { to: '/stats/powers', label: t('stats.tab.powers'), icon: Zap },
    { to: '/stats/modes', label: t('stats.tab.modes'), icon: Layers },
  ]
  return (
    <>
      <NeonTabs items={tabs} label={t('stats.tabsLabel')} />
      <Outlet />
    </>
  )
}

/** Estado común de los filtros del meta (tamaño de equipo y banda de rango). */
function useFilters(initialSize = null) {
  const [teamSize, setTeamSize] = useState(initialSize)
  const [band, setBand] = useState('all')
  return { teamSize, setTeamSize, band, setBand, filters: metaFilters(teamSize, band) }
}

function Loading({ rows = 4 }) {
  return <SkeletonRows rows={rows} avatar />
}

/** Atenúa el contenido mientras llega una respuesta nueva sin vaciar lo que ya se ve. */
const dimmed = (loading, shown) => ({ opacity: loading && shown ? 0.55 : 1, transition: 'opacity .15s' })

const daysAgoIso = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)

// ------------------------------------------------------------------ Líderes

/** Tier list, popularidad, mejores por banda de rango y tendencia de los últimos 30 días. */
export function StatsLeaders() {
  const { t, lang } = useI18n()
  const resolve = useLeaderResolver()
  const f = useFilters()
  const report = useApi((opts) => api.statsLeaders(f.filters, opts), [f.filters])
  const recent = useApi((opts) => api.statsLeaders({ ...f.filters, from: daysAgoIso(30) }, opts), [f.filters])
  const bands = useApi(
    (opts) => Promise.all(['low', 'mid', 'high'].map((b) => api.statsLeaders(metaFilters(f.teamSize, b), opts))),
    [f.teamSize],
  )
  const shown = report.data ?? report.previous
  const nf = numberFormat(lang)

  const leaders = useMemo(() => shown?.leaders ?? [], [shown])
  let position = 0
  const tier = leaders.map((s) => ({ stat: s, position: hasData(s) ? ++position : null }))
  const byPick = [...leaders].sort((a, b) => b.pickRate - a.pickRate)
  const maxPick = byPick[0]?.pickRate || 1

  // Tendencia: diferencia del win rate de los últimos 30 días frente al total, solo con muestra suficiente en ambos.
  const trend = useMemo(() => {
    const now = new Map((recent.data?.leaders ?? []).filter(hasData).map((s) => [s.leader.leaderId, s]))
    return leaders
      .filter(hasData)
      .filter((s) => now.has(s.leader.leaderId))
      .map((s) => ({ stat: s, recent: now.get(s.leader.leaderId), delta: now.get(s.leader.leaderId).winRate - s.winRate }))
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 6)
  }, [recent.data, leaders])

  return (
    <>
      <MetaFilters teamSize={f.teamSize} onTeamSize={f.setTeamSize} band={f.band} onBand={f.setBand} />

      {report.error ? (
        <ApiErrorAlert error={report.error} />
      ) : (
        <>
          <Card eyebrow={t('stats.leaders.eyebrow')} title={t('stats.leaders.tierList')} icon={Shield} style={dimmed(report.loading, shown)}>
            {!shown ? <Loading rows={6} /> : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}>#</th>
                      <th>{t('stats.col.leader')}</th>
                      <th style={{ width: '30%' }}>{t('common.winRate')}</th>
                      <th>{t('stats.col.interval')}</th>
                      <th>{t('leaders.kpi.pickRate')}</th>
                      <th>{t('common.games')}</th>
                      <th>{t('matchups.col.verdict')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tier.map(({ stat, position: place }) => {
                      const leader = resolve(stat.leader)
                      return (
                        <tr key={stat.leader.leaderId}>
                          <td className={place ? 'row__value' : 'faint'} style={{ textAlign: 'left' }}>{place ?? '—'}</td>
                          <td>
                            <Link to={`/leaders/${leader.key.toLowerCase()}/overview`} style={{ color: 'inherit' }}>
                              <LeaderCell leader={leader} />
                            </Link>
                          </td>
                          <td><WinRateMeter stat={stat} /></td>
                          <td className="faint">{hasData(stat) ? `${pct(stat.winRateLow)} – ${pct(stat.winRateHigh)}` : '—'}</td>
                          <td>{pct(stat.pickRate)}</td>
                          <td className={stat.matches ? '' : 'faint'}>{nf.format(stat.matches)}</td>
                          <td><VerdictBadge verdict={stat.verdict} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="note">{t('stats.leaders.tierNote')} {t('fair.callout')} <Link to={`/guides/meta${f.teamSize ? `?size=${f.teamSize}` : ''}`} style={{ color: 'var(--lime)' }}>{t('fair.link')}</Link></p>
          </Card>

          <div className="grid grid--2">
            <Card eyebrow={t('stats.leaders.eyebrow')} title={t('stats.leaders.pickRate')} icon={Users} style={dimmed(report.loading, shown)}>
              {!shown ? <Loading /> : (
                <div className="rows">
                  {byPick.map((s) => (
                    <div key={s.leader.leaderId} className="row" style={{ gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1.4fr) 56px' }}>
                      <LeaderCell leader={resolve(s.leader)} size={28} />
                      <Bar value={(s.pickRate / maxPick) * 100} />
                      <span className="row__value">{pct(s.pickRate)}</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="note">{t('stats.leaders.pickRateNote')}</p>
            </Card>

            <div className="grid" style={{ alignContent: 'start' }}>
              <Card eyebrow={t('stats.leaders.eyebrow')} title={t('stats.leaders.byRank')} icon={TrendingUp}>
                {!bands.data ? (bands.error ? <ApiErrorAlert error={bands.error} /> : <Loading rows={3} />) : (
                  <div className="rows">
                    {['low', 'mid', 'high'].map((b, i) => {
                      const best = (bands.data[i]?.leaders ?? []).filter(hasData).slice(0, 3)
                      return (
                        <div key={b} className="row" style={{ gridTemplateColumns: 'minmax(110px, 0.8fr) minmax(0, 2fr)' }}>
                          <span className="row__name">{t(`meta.band.${b}`)}</span>
                          {best.length === 0 ? <span className="faint">{t('stats.fewGamesShort')}</span> : (
                            <span className="mx-leaders" style={{ flexWrap: 'wrap', gap: 12 }}>
                              {best.map((s) => (
                                <Link key={s.leader.leaderId} to={`/leaders/${resolve(s.leader).key.toLowerCase()}/overview`}
                                  className="mx-leaders__item" title={`${resolve(s.leader).alias} · ${pct(s.winRate)}`}>
                                  <LeaderAvatar leader={resolve(s.leader)} size={26} />
                                  <span className={toneOf(s.verdict)}>{pct(s.winRate)}</span>
                                </Link>
                              ))}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
                <p className="note">{t('stats.leaders.byRankNote')}</p>
              </Card>

              <Card eyebrow={t('stats.leaders.trendEyebrow')} title={t('stats.leaders.trend')} icon={TrendingUp}>
                {!recent.data ? (recent.error ? <ApiErrorAlert error={recent.error} /> : <Loading rows={3} />) : trend.length === 0 ? (
                  <Empty title={t('common.noData')}>{t('stats.leaders.trendEmpty')}</Empty>
                ) : (
                  <div className="rows">
                    {trend.map(({ stat, recent: r, delta }) => (
                      <div key={stat.leader.leaderId} className="row" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto auto' }}>
                        <LeaderCell leader={resolve(stat.leader)} size={28} />
                        <span className="faint" style={{ fontSize: 13 }}>{pct(stat.winRate)} → {pct(r.winRate)}</span>
                        <span className={`row__value ${delta > 0 ? 'win' : 'loss'}`} style={{ minWidth: 58 }}>
                          {delta > 0 ? '+' : ''}{delta.toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="note">{t('stats.leaders.trendNote')}</p>
              </Card>
            </div>
          </div>

          {shown && <SampleNote sample={shown.sample} minMatches={shown.minMatches} />}
        </>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Mapas

function MapName({ id }) {
  const { mapName, mapImage } = useReferenceData()
  const img = mapImage(id)
  return (
    <span className="mx-mapname">
      {img && <span className="mx-mapname__thumb" aria-hidden="true"><img src={img} alt="" loading="lazy" /></span>}
      <span className="row__name">{mapName(id) ?? shortMapId(id)}</span>
    </span>
  )
}

function TopLeaders({ items }) {
  const resolve = useLeaderResolver()
  const { t } = useI18n()
  if (!items?.length) return <span className="faint" style={{ fontSize: 13 }}>{t('stats.fewGamesShort')}</span>
  return (
    <span className="mx-leaders">
      {items.map(({ leaderId, rate }) => {
        const leader = resolve({ leaderId })
        return (
          <span key={leaderId} className="mx-leaders__item" title={`${leader.alias} · ${pct(rate.winRate)} · ${rate.matches}`}>
            <LeaderAvatar leader={leader} size={26} />
            <span className={toneOf(rate.verdict)}>{pct(rate.winRate)}</span>
          </span>
        )
      })}
    </span>
  )
}

/** Mapas: cuánto se juega cada uno, cuánto dura, qué facción gana y qué líderes rinden mejor. */
export function StatsMaps() {
  const { t, lang } = useI18n()
  const f = useFilters()
  const report = useApi((opts) => api.statsMaps(f.filters, opts), [f.filters])
  const shown = report.data ?? report.previous
  const nf = numberFormat(lang)
  const maxShare = Math.max(1, ...(shown?.maps ?? []).map((m) => m.share))

  return (
    <>
      <MetaFilters teamSize={f.teamSize} onTeamSize={f.setTeamSize} band={f.band} onBand={f.setBand} />
      {report.error ? <ApiErrorAlert error={report.error} /> : (
        <>
          <div className="grid grid--kpi" style={dimmed(report.loading, shown)}>
            <section className="card card--flat mx-kpi">
              <span className="eyebrow">{t('stats.maps.kpiMaps')}</span>
              <span className="kpi__value">{shown ? shown.maps.length : '—'}</span>
              <span className="kpi__foot">{shown ? t('stats.maps.kpiMatches', { n: nf.format(shown.matches) }) : ' '}</span>
            </section>
            <section className="card card--flat mx-kpi">
              <span className="eyebrow">{t('stats.maps.kpiFaction')}</span>
              <FactionBar rate={shown?.unscVsBanished} />
              <span className="kpi__foot">{t('stats.maps.kpiFactionFoot')}</span>
            </section>
            <section className="card card--flat mx-kpi">
              <span className="eyebrow">{t('stats.maps.kpiLongest')}</span>
              {(() => {
                const m = [...(shown?.maps ?? [])].sort((a, b) => b.medianSeconds - a.medianSeconds)[0]
                return m ? <><MapName id={m.key} /><span className="kpi__foot">{t('stats.maps.median', { time: formatMinutes(m.medianSeconds) })}</span></> : <span className="kpi__value">—</span>
              })()}
            </section>
          </div>

          <Card eyebrow={t('stats.maps.eyebrow')} title={t('stats.maps.pool')} icon={MapIcon} style={dimmed(report.loading, shown)}>
            {!shown ? <Loading rows={6} /> : shown.maps.length === 0 ? (
              <Empty title={t('common.noData')}>{t('stats.sample.empty')}</Empty>
            ) : (
              <div className="table-wrap">
                <table className="table mx-table">
                  <thead>
                    <tr>
                      <th>{t('stats.maps.col.map')}</th>
                      <th>{t('stats.maps.col.share')}</th>
                      <th className="mx-num">{t('common.games')}</th>
                      <th className="mx-num">{t('stats.maps.col.duration')}</th>
                      <th>{t('stats.maps.col.faction')}</th>
                      <th>{t('stats.maps.col.best')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.maps.map((m) => (
                      <tr key={m.key}>
                        <td><MapName id={m.key} /></td>
                        <td>
                          <span className="mx-share"><Bar value={(m.share / maxShare) * 100} /><span className="mx-num">{pct(m.share)}</span></span>
                        </td>
                        <td className="mx-num">{nf.format(m.matches)}</td>
                        <td className="mx-num" title={t('stats.maps.avg', { time: formatMinutes(m.avgSeconds) })}>{formatMinutes(m.medianSeconds)}</td>
                        <td><FactionBar rate={m.unscVsBanished} compact /></td>
                        <td><TopLeaders items={m.bestLeaders} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="note">{t('stats.maps.note')}</p>
          </Card>
        </>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Poderes

/** Poderes de un líder: con qué frecuencia se usan y cómo le va al jugador en las partidas en que los lanza. */
export function PowersTable({ leaderId, filters, compact = false }) {
  const { t, lang } = useI18n()
  const report = useApi((opts) => (leaderId == null ? Promise.resolve(null) : api.statsPowers({ ...filters, leaderId }, opts)), [leaderId, filters])
  const shown = report.data ?? report.previous
  if (report.error) return <ApiErrorAlert error={report.error} />
  if (!shown) return <Loading rows={compact ? 3 : 5} />
  const powers = (shown.powers ?? []).filter((p) => p.leaderId === leaderId)
  if (powers.length === 0) return <Empty title={t('common.noData')}>{t('stats.powers.empty')}</Empty>
  const list = compact ? powers.slice(0, 5) : powers
  const maxUsage = Math.max(1, ...list.map((p) => p.usage))
  return (
    <div className="rows" style={dimmed(report.loading, shown)}>
      {list.map((p) => {
        const enough = hasData(p.whenUsed)
        const name = powerLabel(p, lang)
        return (
          <div key={p.powerKey} className={`row ${compact ? 'mx-power-row--compact' : 'mx-power-row'}`}>
            <PowerIcon powerKey={p.powerKey} size={compact ? 32 : 38} title={t(`power.type.${powerType(p.powerKey)}`)} />
            <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span className="row__name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
              <span className="faint" style={{ fontSize: 12 }}>{t('stats.powers.castsPer', { n: p.castsPerMatch })}</span>
            </span>
            {!compact && <span className="mx-share mx-hide-sm" title={t('stats.powers.usageTitle')}><Bar value={(p.usage / maxUsage) * 100} /><span className="mx-num">{pct(p.usage)}</span></span>}
            {compact && <span className="mx-num" title={t('stats.powers.usageTitle')}>{pct(p.usage)}</span>}
            <span className={`row__value ${enough ? toneOf(p.whenUsed.verdict) : 'faint'}`} title={t('stats.powers.wrTitle', { low: pct(p.whenUsed.winRateLow), high: pct(p.whenUsed.winRateHigh), n: p.users })}>
              {enough ? pct(p.whenUsed.winRate) : '—'}
            </span>
            {!compact && (
              <span className={`row__value ${!enough ? 'faint' : p.delta >= 2 ? 'win' : p.delta <= -2 ? 'loss' : 'muted'}`} title={t('stats.powers.deltaTitle', { base: pct(p.leaderWinRate) })}>
                {enough ? `${p.delta > 0 ? '+' : ''}${p.delta.toFixed(1)}` : '—'}
              </span>
            )}
            {!compact && <span className="mx-num faint mx-hide-sm">{p.users}</span>}
          </div>
        )
      })}
    </div>
  )
}

export function PowersHeader() {
  const { t } = useI18n()
  return (
    <div className="row mx-power-row" style={{ paddingTop: 0 }} aria-hidden="true">
      <span />
      <span className="eyebrow">{t('stats.powers.col.power')}</span>
      <span className="eyebrow mx-hide-sm">{t('stats.powers.col.usage')}</span>
      <span className="eyebrow" style={{ textAlign: 'right' }}>{t('common.winRate')}</span>
      <span className="eyebrow" style={{ textAlign: 'right' }}>{t('stats.powers.col.delta')}</span>
      <span className="eyebrow mx-hide-sm" style={{ textAlign: 'right' }}>{t('common.games')}</span>
    </div>
  )
}

export function StatsPowers() {
  const { t } = useI18n()
  const { leaders } = useReferenceData()
  const f = useFilters()
  const withId = leaders.filter((l) => l.apiId != null)
  const [picked, setPicked] = useState(null)
  const leader = withId.find((l) => l.apiId === picked) ?? withId[0]

  return (
    <>
      <MetaFilters teamSize={f.teamSize} onTeamSize={f.setTeamSize} band={f.band} onBand={f.setBand} />
      <div className="leader-strip__ghosts" role="group" aria-label={t('leaders.pickerTitle')} style={{ flexWrap: 'wrap' }}>
        {withId.map((l) => (
          <button key={l.key} type="button" className="leader-strip__item" aria-pressed={leader?.key === l.key}
            aria-current={leader?.key === l.key} title={l.alias} onClick={() => setPicked(l.apiId)}
            style={{ background: 'none', border: 0, padding: 0 }}>
            <LeaderAvatar leader={l} size={40} selected={leader?.key === l.key} />
          </button>
        ))}
      </div>
      {leader && (
        <Card eyebrow={leader.alias} title={t('stats.powers.title')} icon={Zap}
          action={<Link to={`/leaders/${leader.key.toLowerCase()}/overview`} className="more" style={{ marginLeft: 'auto' }}>{t('stats.powers.leaderLink')}</Link>}>
          <PowersHeader />
          <PowersTable leaderId={leader.apiId} filters={f.filters} />
          <p className="note">{t('stats.powers.note')}</p>
        </Card>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Modos

function GroupRows({ lines, labelOf, showFaction = true }) {
  const { t, lang } = useI18n()
  const nf = numberFormat(lang)
  if (!lines?.length) return <Empty title={t('common.noData')}>{t('stats.sample.empty')}</Empty>
  const max = Math.max(1, ...lines.map((l) => l.share))
  return (
    <div className="table-wrap">
      <table className="table mx-table">
        <thead>
          <tr>
            <th />
            <th>{t('stats.maps.col.share')}</th>
            <th className="mx-num">{t('common.games')}</th>
            <th className="mx-num">{t('stats.maps.col.duration')}</th>
            {showFaction && <th>{t('stats.maps.col.faction')}</th>}
            <th>{t('stats.maps.col.best')}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.key}>
              <td className="row__name">{labelOf(l.key)}</td>
              <td><span className="mx-share"><Bar value={(l.share / max) * 100} /><span className="mx-num">{pct(l.share)}</span></span></td>
              <td className="mx-num">{nf.format(l.matches)}</td>
              <td className="mx-num">{formatMinutes(l.medianSeconds)}</td>
              {showFaction && <td><FactionBar rate={l.unscVsBanished} compact /></td>}
              <td><TopLeaders items={l.bestLeaders} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Modos de juego, tamaños de equipo, colas y cuánto duran las partidas. */
export function StatsModes() {
  const { t, lang } = useI18n()
  const { playlistName } = useReferenceData()
  const [band, setBand] = useState('all')
  const filters = metaFilters(null, band)
  const report = useApi((opts) => api.statsModes(filters, opts), [filters])
  const shown = report.data ?? report.previous
  const nf = numberFormat(lang)

  const durations = (shown?.durations ?? []).map((d) => ({
    key: d.fromSeconds,
    label: `${Math.round(d.fromSeconds / 60)}′`,
    hint: t('stats.modes.durationBucket', { from: Math.round(d.fromSeconds / 60), to: Math.round(d.toSeconds / 60) }),
    value: d.matches,
  }))

  return (
    <>
      <ChipGroup label={t('meta.band.label')} value={band} onChange={setBand}
        options={['all', 'low', 'mid', 'high'].map((b) => ({ value: b, label: t(`meta.band.${b}`) }))} />
      {report.error ? <ApiErrorAlert error={report.error} /> : (
        <>
          <div className="grid grid--2" style={dimmed(report.loading, shown)}>
            <Card eyebrow={t('stats.modes.eyebrow')} title={t('stats.modes.popularity')} icon={Layers}>
              {!shown ? <Loading /> : <GroupRows lines={shown.gameModes} labelOf={(k) => t(gameModeKey(k))} />}
            </Card>
            <Card eyebrow={t('stats.modes.eyebrow')} title={t('stats.modes.teamSize')} icon={Users}>
              {!shown ? <Loading /> : <GroupRows lines={shown.teamSizes} labelOf={(k) => `${k}v${k}`} />}
            </Card>
          </div>
          <div className="grid grid--2" style={dimmed(report.loading, shown)}>
            <Card eyebrow={t('stats.modes.eyebrow')} title={t('stats.modes.playlists')} icon={Swords}>
              {!shown ? <Loading /> : <GroupRows lines={shown.playlists} labelOf={(k) => playlistName(k) ?? t('history.unknownMode')} showFaction={false} />}
            </Card>
            <Card eyebrow={t('stats.modes.eyebrow')} title={t('stats.modes.duration')} icon={Clock}>
              {!shown ? <Loading /> : durations.length === 0 ? <Empty title={t('common.noData')}>{t('stats.sample.empty')}</Empty> : (
                <Columns items={durations} label={t('stats.modes.durationLabel', { n: nf.format(shown.matches) })} format={(v) => nf.format(v)} height={180} />
              )}
              <p className="note">{t('stats.modes.durationNote')}</p>
            </Card>
          </div>
        </>
      )}
    </>
  )
}
