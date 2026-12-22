import { useMemo, useState } from 'react'
import { Grid3x3, Link2, Map as MapIcon, ThumbsDown, Users } from 'lucide-react'
import { api } from '../api/client.js'
import { useApi } from '../api/useApi.js'
import { useReferenceData } from '../api/ReferenceDataContext.jsx'
import { useI18n } from '../i18n/I18nContext.jsx'
import LeaderAvatar from '../components/LeaderAvatar.jsx'
import { VerdictBadge, WinRateMeter } from '../components/stats.jsx'
import { hasData, pct, shortMapId } from '../components/statsFormat.js'
import { LeaderStack, MetaFilters } from '../components/meta.jsx'
import { metaFilters, numberFormat } from '../components/metaFormat.js'
import { ApiErrorAlert, Card, Empty, Skeleton } from '../components/ui.jsx'

/** Color de una celda: rojo por debajo del 50 %, gris en el medio y lima por encima (satura a ±12 puntos). */
function cellColor(winRate) {
  const t = Math.max(-1, Math.min(1, (winRate - 50) / 12))
  const mix = (a, b, k) => Math.round(a + (b - a) * k)
  const neutral = [58, 68, 61]
  const target = t >= 0 ? [181, 242, 61] : [255, 122, 107]
  const k = Math.abs(t)
  return `rgb(${mix(neutral[0], target[0], k)}, ${mix(neutral[1], target[1], k)}, ${mix(neutral[2], target[2], k)})`
}

const pairKey = (a, b) => (a <= b ? `${a}-${b}` : `${b}-${a}`)

function ComboRow({ combo, rank }) {
  const { t, lang } = useI18n()
  const nf = numberFormat(lang)
  return (
    <div className="row" style={{ gridTemplateColumns: '22px minmax(0, 1.7fr) minmax(110px, 1fr) 46px' }}>
      <span className="mx-mini__pos">{rank}</span>
      <LeaderStack ids={combo.leaders} size={30} names />
      <WinRateMeter stat={combo.rate} />
      <span className="faint" style={{ textAlign: 'right', fontSize: 13 }} title={t('synergy.games', { n: combo.rate.matches })}>{nf.format(combo.rate.matches)}</span>
    </div>
  )
}

function Loading() {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}><Skeleton width="90%" /><Skeleton width="80%" /><Skeleton width="70%" /></div>
}

/** Matriz líder × líder: win rate de cada pareja jugando en el mismo equipo. */
function SynergyMatrix({ duos, minMatches }) {
  const { t, lang } = useI18n()
  const { leaders } = useReferenceData()
  const nf = numberFormat(lang)
  const order = leaders.filter((l) => l.apiId != null)
  const byPair = useMemo(() => new Map(duos.map((d) => [pairKey(d.leaders[0], d.leaders[1]), d])), [duos])
  const [focus, setFocus] = useState(null)
  const current = focus ? byPair.get(pairKey(focus[0], focus[1])) : null
  const leaderOf = (id) => order.find((l) => l.apiId === id)

  return (
    <>
      <div className="mx-detail" aria-live="polite">
        {focus ? (
          <>
            <LeaderStack ids={focus} size={32} names />
            {current ? (
              <>
                <span style={{ minWidth: 180, flex: '1 1 180px' }}><WinRateMeter stat={current.rate} /></span>
                <span className="faint" style={{ fontSize: 13 }}>
                  {t('synergy.cellDetail', { n: nf.format(current.rate.matches), low: pct(current.rate.winRateLow), high: pct(current.rate.winRateHigh) })}
                </span>
                <VerdictBadge verdict={current.rate.verdict} />
              </>
            ) : (
              <span className="faint">{t('synergy.cellEmpty', { min: minMatches })}</span>
            )}
          </>
        ) : (
          <span className="faint">{t('synergy.matrixHint')}</span>
        )}
      </div>
      <div className="mx-matrix-wrap">
        <table className="mx-matrix" onMouseLeave={() => setFocus(null)}>
          <thead>
            <tr>
              <th />
              {order.map((l) => (
                <th key={l.key} scope="col"><span className="mx-matrix__head" title={l.alias}><LeaderAvatar leader={l} size={28} /></span></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {order.map((row) => (
              <tr key={row.key}>
                <th scope="row"><span className="mx-matrix__head" title={row.alias}><LeaderAvatar leader={row} size={28} /></span></th>
                {order.map((col) => {
                  const d = byPair.get(pairKey(row.apiId, col.apiId))
                  const enough = d && hasData(d.rate)
                  const isFocus = focus && pairKey(focus[0], focus[1]) === pairKey(row.apiId, col.apiId)
                  const label = `${leaderOf(row.apiId)?.alias} + ${leaderOf(col.apiId)?.alias}: ${enough ? pct(d.rate.winRate) : t('stats.fewGamesShort')}`
                  return (
                    <td key={col.key}>
                      <button
                        type="button"
                        className={`mx-matrix__cell ${enough ? '' : 'mx-matrix__cell--empty'} ${isFocus ? 'is-cross' : ''}`}
                        style={enough ? { background: cellColor(d.rate.winRate) } : undefined}
                        onMouseEnter={() => setFocus([row.apiId, col.apiId])}
                        onFocus={() => setFocus([row.apiId, col.apiId])}
                        onClick={() => setFocus([row.apiId, col.apiId])}
                        aria-label={label}
                        title={label}
                      >
                        {enough ? Math.round(d.rate.winRate) : '·'}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mx-legend">
        <span>{t('synergy.legendLow')}</span>
        <span className="mx-legend__ramp" aria-hidden="true" />
        <span>{t('synergy.legendHigh')}</span>
        <span className="faint">· {t('synergy.legendEmpty', { min: minMatches })}</span>
      </div>
    </>
  )
}

/** Sinergias: qué líderes rinden mejor juntos (parejas, tríos y por mapa). */
export default function SynergyPage() {
  const { t } = useI18n()
  const { mapName } = useReferenceData()
  const [teamSize, setTeamSize] = useState(null)
  const [band, setBand] = useState('all')
  const filters = metaFilters(teamSize, band)
  const report = useApi((opts) => api.statsSynergy(filters, opts), [filters])
  const shown = report.data ?? report.previous
  const dim = { opacity: report.loading && shown ? 0.55 : 1, transition: 'opacity .15s' }

  const duos = shown?.duos ?? []
  const best = duos.filter((d) => hasData(d.rate)).slice(0, 10)
  const worst = duos.filter((d) => hasData(d.rate))
    .sort((a, b) => a.rate.winRateHigh - b.rate.winRateHigh)
    .filter((d) => d.rate.winRate < 50)
    .slice(0, 6)
  const trios = shown?.trios ?? []

  return (
    <>
      <MetaFilters teamSize={teamSize} onTeamSize={setTeamSize} band={band} onBand={setBand} sizes={[null, 2, 3]} />
      {report.error ? <ApiErrorAlert error={report.error} /> : (
        <>
          <Card eyebrow={t('synergy.matrixEyebrow')} title={t('synergy.matrix')} icon={Grid3x3} style={dim}>
            {!shown ? <Loading /> : <SynergyMatrix duos={duos} minMatches={shown.minMatches} />}
          </Card>

          <div className="grid grid--2" style={dim}>
            <Card eyebrow={teamSize ? `${teamSize}v${teamSize}` : t('synergy.duosEyebrow')} title={t('synergy.duos')} icon={Users}>
              {!shown ? <Loading /> : best.length === 0 ? <Empty title={t('common.noData')}>{t('synergy.empty')}</Empty> : (
                <div className="rows">{best.map((c, i) => <ComboRow key={c.leaders.join('-')} combo={c} rank={i + 1} />)}</div>
              )}
            </Card>
            <Card eyebrow={t('synergy.worstEyebrow')} title={t('synergy.worst')} icon={ThumbsDown}>
              {!shown ? <Loading /> : worst.length === 0 ? <Empty title={t('common.noData')}>{t('synergy.worstEmpty')}</Empty> : (
                <div className="rows">{worst.map((c, i) => <ComboRow key={c.leaders.join('-')} combo={c} rank={i + 1} />)}</div>
              )}
            </Card>
          </div>

          <div className="grid grid--2" style={dim}>
            <Card eyebrow="3v3" title={t('synergy.trios')} icon={Link2}>
              {!shown ? <Loading /> : teamSize === 2 ? <Empty>{t('synergy.triosOnly3')}</Empty> : trios.length === 0 ? <Empty title={t('common.noData')}>{t('synergy.empty')}</Empty> : (
                <div className="rows">{trios.slice(0, 10).map((c, i) => <ComboRow key={c.leaders.join('-')} combo={c} rank={i + 1} />)}</div>
              )}
              <p className="note">{t('synergy.triosNote')}</p>
            </Card>
            <Card eyebrow={t('synergy.mapsEyebrow')} title={t('synergy.maps')} icon={MapIcon}>
              {!shown ? <Loading /> : shown.byMap.length === 0 ? <Empty title={t('common.noData')}>{t('synergy.empty')}</Empty> : (
                <div className="rows">
                  {shown.byMap.map((m) => (
                    <div key={m.mapId} className="row" style={{ gridTemplateColumns: 'minmax(90px, 0.9fr) minmax(0, 1.4fr) 60px' }}>
                      <span className="row__name">{mapName(m.mapId) ?? shortMapId(m.mapId)}</span>
                      <LeaderStack ids={m.best.leaders} size={28} names />
                      <span className="row__value win" title={t('stats.interval', { low: pct(m.best.rate.winRateLow), high: pct(m.best.rate.winRateHigh), n: m.best.rate.matches })}>
                        {pct(m.best.rate.winRate)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
          <p className="note">{t('synergy.note')}</p>
        </>
      )}
    </>
  )
}
