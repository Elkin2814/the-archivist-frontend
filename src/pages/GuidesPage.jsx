import { useState } from 'react'
import { Link } from 'react-router'
import { Handshake, Map as MapIcon, Sparkles, Swords, Target, Wand2, Zap } from 'lucide-react'
import { api } from '../api/client.js'
import { useReferenceData } from '../api/ReferenceDataContext.jsx'
import { useI18n } from '../i18n/I18nContext.jsx'
import LeaderAvatar from '../components/LeaderAvatar.jsx'
import ModeSelect from '../components/ModeSelect.jsx'
import { WinRateMeter } from '../components/stats.jsx'
import { hasData, pct, toneOf, useLeaderResolver } from '../components/statsFormat.js'
import { PowerIcon } from '../components/meta.jsx'
import { powerLabel } from '../components/metaFormat.js'
import { ApiErrorAlert, Card, Empty, Skeleton } from '../components/ui.jsx'

const MODES = [{ key: 'DEATHMATCH', code: 3 }, { key: 'DOMINATION', code: 4 }, { key: 'STRONGHOLDS', code: 5 }]
const SIZES = [1, 2, 3]

const best = (items, n) => (items ?? []).filter(hasData).filter((x) => x.winRate > 50).sort((a, b) => b.winRateLow - a.winRateLow).slice(0, n)
const worst = (items, n) => (items ?? []).filter(hasData).filter((x) => x.winRate < 50).sort((a, b) => a.winRateHigh - b.winRateHigh).slice(0, n)

/**
 * Guía de partida basada en datos: con el líder, modo, tamaño de equipo y mapa elegidos, junta su rendimiento en ese
 * contexto, aliados recomendados, rivales a temer o aprovechar y los poderes que más se usan cuando gana.
 */
export default function GuidesPage() {
  const { t, tn } = useI18n()
  const { leaders, leadersLoading, leadersError, maps, mapName } = useReferenceData()
  const resolve = useLeaderResolver()
  const [form, setForm] = useState({ leader: '', mode: 3, size: 1, map: '' })
  const [guide, setGuide] = useState(null)
  const [state, setState] = useState({ loading: false, error: null })
  const chosen = leaders.find((l) => l.key === form.leader)

  const generate = async (event) => {
    event.preventDefault()
    if (!chosen?.apiId) return
    setState({ loading: true, error: null })
    const filters = { teamSize: form.size, gameMode: form.mode }
    try {
      const [breakdown, matchups, synergies, powers] = await Promise.all([
        api.leaderBreakdown(chosen.apiId, filters),
        api.leaderMatchups(chosen.apiId, filters),
        form.size > 1 ? api.leaderSynergies(chosen.apiId, filters) : Promise.resolve(null),
        api.statsPowers({ ...filters, leaderId: chosen.apiId }),
      ])
      setGuide({ leader: chosen, form: { ...form }, breakdown, matchups, synergies, powers })
      setState({ loading: false, error: null })
    } catch (error) {
      setState({ loading: false, error })
    }
  }

  const g = guide
  const mapLine = g && g.form.map ? (g.breakdown.byMap ?? []).find((m) => m.key === g.form.map) : null
  const ownPowers = (g?.powers?.powers ?? []).filter((p) => p.leaderId === g.leader.apiId)
  const powerPick = [...ownPowers].filter((p) => hasData(p.whenUsed)).sort((a, b) => b.delta - a.delta).slice(0, 3)

  return (
    <div className="grid grid--main" style={{ alignItems: 'start' }}>
      <Card eyebrow={t('guides.eyebrow')} title={t('guides.title')} icon={Wand2}>
        <p className="muted" style={{ margin: 0 }}>{t('guides.body')}</p>
        {leadersError && <ApiErrorAlert error={leadersError} />}
        <form onSubmit={generate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <ModeSelect
              field
              label={t('guides.leader')}
              allLabel={leadersLoading ? t('guides.leadersLoading') : leadersError ? t('guides.leadersError') : t('guides.choose')}
              disabled={leadersLoading || Boolean(leadersError)}
              options={leaders.filter((l) => l.apiId != null).map((l) => ({ id: l.key, name: l.alias, leading: <LeaderAvatar leader={l} size={26} /> }))}
              value={form.leader || null}
              onChange={(id) => setForm((f) => ({ ...f, leader: id ?? '' }))}
            />
            <ModeSelect
              field
              label={t('guides.mode')}
              options={MODES.map((m) => ({ id: m.code, name: t(`mode.${m.key}`) }))}
              value={form.mode}
              onChange={(id) => setForm((f) => ({ ...f, mode: id }))}
            />
            <ModeSelect
              field
              label={t('common.teamSize')}
              options={SIZES.map((n) => ({ id: n, name: `${n}v${n}` }))}
              value={form.size}
              onChange={(id) => setForm((f) => ({ ...f, size: id }))}
            />
            <ModeSelect
              field
              label={t('guides.map')}
              allLabel={t('guides.anyMap')}
              options={maps.map((m) => ({ id: m.id, name: m.name }))}
              value={form.map || null}
              onChange={(id) => setForm((f) => ({ ...f, map: id ?? '' }))}
            />
          </div>
          <button type="submit" className="btn btn--primary" disabled={!chosen || state.loading} style={{ alignSelf: 'flex-start' }}>
            <Sparkles size={16} strokeWidth={1.5} aria-hidden="true" />{state.loading ? t('guides.generating') : t('guides.generate')}
          </button>
        </form>
        <p className="note">{t('guides.note')}</p>
      </Card>

      <Card eyebrow={t('guides.previewEyebrow')} title={g ? g.leader.alias : t('guides.preview')}
        icon={Target} action={g ? <LeaderAvatar leader={g.leader} size={40} /> : null}>
        {state.error ? <ApiErrorAlert error={state.error} /> : state.loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}><Skeleton width="80%" /><Skeleton width="65%" /><Skeleton width="72%" /></div>
        ) : !g ? (
          <Empty center title={t('guides.emptyTitle')}>{t('guides.previewHint')}</Empty>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <span className="eyebrow">{t('guides.context', { mode: t(`mode.${MODES.find((m) => m.code === g.form.mode)?.key}`), size: `${g.form.size}v${g.form.size}` })}</span>
              <WinRateMeter stat={g.breakdown.overall} />
              <span className="faint" style={{ fontSize: 13 }}>{tn('strategy.games', g.breakdown.overall.matches)}</span>
            </div>

            {g.form.map && (
              <section>
                <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><MapIcon size={13} aria-hidden="true" />{mapName(g.form.map)}</span>
                {mapLine && hasData(mapLine) ? (
                  <p className="muted" style={{ margin: '6px 0 0' }}>
                    {t(mapLine.winRate >= 50 ? 'guides.mapGood' : 'guides.mapBad', { wr: pct(mapLine.winRate), n: mapLine.matches })}
                  </p>
                ) : <p className="faint" style={{ margin: '6px 0 0' }}>{t('guides.mapFew')}</p>}
              </section>
            )}

            {g.synergies && (
              <section>
                <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Handshake size={13} aria-hidden="true" />{t('guides.allies')}</span>
                <GuideLeaders items={best(g.synergies.pairs, 3)} resolve={resolve} empty={t('guides.fewAllies')} />
              </section>
            )}

            <section>
              <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Swords size={13} aria-hidden="true" />{t('guides.threats')}</span>
              <GuideLeaders items={worst((g.matchups.pairs ?? []).filter((p) => p.other.leaderId !== g.leader.apiId), 3)} resolve={resolve} empty={t('guides.fewRivals')} />
            </section>
            <section>
              <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Target size={13} aria-hidden="true" />{t('guides.prey')}</span>
              <GuideLeaders items={best((g.matchups.pairs ?? []).filter((p) => p.other.leaderId !== g.leader.apiId), 3)} resolve={resolve} empty={t('guides.fewRivals')} />
            </section>

            <section>
              <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Zap size={13} aria-hidden="true" />{t('guides.powers')}</span>
              {powerPick.length === 0 ? <p className="faint" style={{ margin: '6px 0 0' }}>{t('guides.fewPowers')}</p> : (
                <div className="rows">
                  {powerPick.map((p) => (
                    <div key={p.powerKey} className="row" style={{ gridTemplateColumns: '34px minmax(0, 1fr) auto' }}>
                      <PowerIcon url={p.imageUrl} size={30} />
                      <span className="row__name" style={{ fontSize: 15 }}>{powerLabel(p)}</span>
                      <span className={`row__value ${p.delta > 0 ? 'win' : 'muted'}`}>{p.delta > 0 ? '+' : ''}{p.delta.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <Link to={`/leaders/${g.leader.key.toLowerCase()}/strategy`} className="more">{t('guides.fullStrategy')}</Link>
          </div>
        )}
      </Card>
    </div>
  )
}

function GuideLeaders({ items, resolve, empty }) {
  if (items.length === 0) return <p className="faint" style={{ margin: '6px 0 0' }}>{empty}</p>
  return (
    <div className="chips" style={{ marginTop: 8 }}>
      {items.map((p) => {
        const leader = resolve(p.other)
        return (
          <Link key={p.other.leaderId} to={`/leaders/${leader.key.toLowerCase()}/overview`} className="chip" style={{ gap: 8 }}>
            <LeaderAvatar leader={leader} size={22} />{leader.alias}
            <span className={toneOf(p.verdict)}>{pct(p.winRate)}</span>
          </Link>
        )
      })}
    </div>
  )
}
