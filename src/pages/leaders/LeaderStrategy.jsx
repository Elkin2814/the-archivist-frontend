import { Link, useOutletContext } from 'react-router'
import { BookOpen, Handshake, Map as MapIcon, Swords, ThumbsDown, ThumbsUp } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import { gameModeKey, hasData, pct, shortMapId, useLeaderResolver } from '../../components/statsFormat.js'
import { ApiErrorAlert, Card, Empty, SkeletonRows } from '../../components/ui.jsx'

/** Los dos extremos de una lista con muestra suficiente: mejores por el extremo bajo, peores por el alto. */
function extremes(items, n = 3) {
  const ok = (items ?? []).filter(hasData)
  const best = [...ok].sort((a, b) => b.winRateLow - a.winRateLow).filter((x) => x.winRate > 50).slice(0, n)
  const worst = [...ok].sort((a, b) => a.winRateHigh - b.winRateHigh).filter((x) => x.winRate < 50).slice(0, n)
  return { best, worst }
}

function Line({ icon, label, value, tone, sub }) {
  return (
    <div className="row" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {icon}
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span className="row__name">{label}</span>
          {sub && <span className="faint" style={{ fontSize: 12 }}>{sub}</span>}
        </span>
      </span>
      <span className={`row__value ${tone}`}>{value}</span>
    </div>
  )
}

function Loading() {
  return <SkeletonRows rows={3} bar={false} />
}

/**
 * Plan de juego construido con datos: dónde y cómo rinde mejor el líder, con quién conviene ir y a quién temer.
 * Cada recomendación sale de un intervalo de confianza que no toca el 50 %.
 */
export default function LeaderStrategy() {
  const { t, tn } = useI18n()
  const { leader } = useOutletContext()
  const { mapName } = useReferenceData()
  const resolve = useLeaderResolver()
  const apiId = leader.apiId
  const breakdown = useApi((opts) => (apiId == null ? Promise.resolve(null) : api.leaderBreakdown(apiId, {}, opts)), [apiId])
  const matchups = useApi((opts) => (apiId == null ? Promise.resolve(null) : api.leaderMatchups(apiId, {}, opts)), [apiId])
  const synergies = useApi((opts) => (apiId == null ? Promise.resolve(null) : api.leaderSynergies(apiId, {}, opts)), [apiId])

  if (apiId == null) return <Empty center title={t('common.noData')}>{t('leaders.idPending')}</Empty>
  const error = breakdown.error ?? matchups.error ?? synergies.error
  if (error) return <ApiErrorAlert error={error} />

  const maps = extremes(breakdown.data?.byMap)
  const modes = extremes([...(breakdown.data?.byGameMode ?? []), ...(breakdown.data?.byTeamSize ?? []).map((s) => ({ ...s, size: true }))], 4)
  const vs = extremes((matchups.data?.pairs ?? []).filter((p) => p.other.leaderId !== apiId))
  const allies = extremes(synergies.data?.pairs)

  const leaderLine = (p, tone) => {
    const other = resolve(p.other)
    return (
      <Line key={p.other.leaderId} tone={tone} value={pct(p.winRate)}
        icon={<Link to={`/leaders/${other.key.toLowerCase()}/overview`}><LeaderAvatar leader={other} size={30} /></Link>}
        label={other.alias} sub={tn('strategy.games', p.matches)} />
    )
  }

  const plan = []
  if (maps.best[0]) plan.push(t('strategy.tipMap', { map: mapName(maps.best[0].key) ?? shortMapId(maps.best[0].key), wr: pct(maps.best[0].winRate) }))
  if (allies.best[0]) plan.push(t('strategy.tipAlly', { ally: resolve(allies.best[0].other).alias, wr: pct(allies.best[0].winRate) }))
  if (vs.worst[0]) plan.push(t('strategy.tipThreat', { rival: resolve(vs.worst[0].other).alias, wr: pct(vs.worst[0].winRate) }))
  if (vs.best[0]) plan.push(t('strategy.tipPrey', { rival: resolve(vs.best[0].other).alias, wr: pct(vs.best[0].winRate) }))
  if (maps.worst[0]) plan.push(t('strategy.tipAvoid', { map: mapName(maps.worst[0].key) ?? shortMapId(maps.worst[0].key), wr: pct(maps.worst[0].winRate) }))

  const loading = !breakdown.data || !matchups.data || !synergies.data

  return (
    <>
      <Card eyebrow={t('strategy.gameplanEyebrow')} title={t('strategy.gameplan')} icon={BookOpen}>
        {loading ? <Loading /> : plan.length === 0 ? <Empty title={t('common.noData')}>{t('strategy.empty')}</Empty> : (
          <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {plan.map((tip) => <li key={tip} className="muted">{tip}</li>)}
          </ol>
        )}
        <p className="note">{t('strategy.note')}</p>
      </Card>

      <div className="grid grid--3">
        <Card eyebrow={t('strategy.mapsEyebrow')} title={t('strategy.maps')} icon={MapIcon}>
          {loading ? <Loading /> : maps.best.length + maps.worst.length === 0 ? <Empty>{t('strategy.empty')}</Empty> : (
            <div className="rows">
              {maps.best.map((m) => <Line key={m.key} icon={<ThumbsUp size={16} className="win" aria-hidden="true" />} label={mapName(m.key) ?? shortMapId(m.key)} sub={tn('strategy.games', m.matches)} value={pct(m.winRate)} tone="win" />)}
              {maps.worst.map((m) => <Line key={m.key} icon={<ThumbsDown size={16} className="loss" aria-hidden="true" />} label={mapName(m.key) ?? shortMapId(m.key)} sub={tn('strategy.games', m.matches)} value={pct(m.winRate)} tone="loss" />)}
            </div>
          )}
        </Card>

        <Card eyebrow={t('strategy.vsEyebrow')} title={t('strategy.vs')} icon={Swords}>
          {loading ? <Loading /> : vs.best.length + vs.worst.length === 0 ? <Empty>{t('strategy.empty')}</Empty> : (
            <div className="rows">
              {vs.best.map((p) => leaderLine(p, 'win'))}
              {vs.worst.map((p) => leaderLine(p, 'loss'))}
            </div>
          )}
        </Card>

        <Card eyebrow={t('strategy.alliesEyebrow')} title={t('strategy.allies')} icon={Handshake}>
          {loading ? <Loading /> : allies.best.length + allies.worst.length === 0 ? <Empty>{t('strategy.empty')}</Empty> : (
            <div className="rows">
              {allies.best.map((p) => leaderLine(p, 'win'))}
              {allies.worst.map((p) => leaderLine(p, 'loss'))}
            </div>
          )}
        </Card>
      </div>

      {!loading && modes.best.length + modes.worst.length > 0 && (
        <Card eyebrow={t('strategy.modesEyebrow')} title={t('strategy.modes')} icon={BookOpen}>
          <div className="rows">
            {[...modes.best, ...modes.worst].map((m) => (
              <Line key={`${m.size ? 's' : 'm'}${m.key}`} label={m.size ? `${m.key}v${m.key}` : t(gameModeKey(m.key))}
                sub={tn('strategy.games', m.matches)} value={pct(m.winRate)} tone={m.winRate > 50 ? 'win' : 'loss'} />
            ))}
          </div>
        </Card>
      )}
    </>
  )
}
