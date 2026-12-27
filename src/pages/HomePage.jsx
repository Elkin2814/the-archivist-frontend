import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Activity, Clock, Crown, Flame, Link2, Map as MapIcon, MessageCircleQuestionMark, Search, Sparkles, Swords, TrendingUp } from 'lucide-react'
import { api } from '../api/client.js'
import { useApi } from '../api/useApi.js'
import { useReferenceData } from '../api/ReferenceDataContext.jsx'
import { useI18n } from '../i18n/I18nContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import LeaderAvatar from '../components/LeaderAvatar.jsx'
import { hasData, pct, shortMapId, toneOf, useLeaderResolver } from '../components/statsFormat.js'
import { Columns, LeaderStack } from '../components/meta.jsx'
import { numberFormat, shortDate, timeAgo } from '../components/metaFormat.js'
import { AdSlot } from '../components/optionalParts.jsx'
import { Bar, Card, Empty, MoreLink, Skeleton } from '../components/ui.jsx'
import { GAMERTAG_RE, pushRecent, readRecent } from './players/recent.js'
import '../components/meta.css'

function Loading() {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}><Skeleton width="90%" /><Skeleton width="75%" /><Skeleton width="82%" /></div>
}

function MiniRow({ pos, children, bar, value, tone }) {
  return (
    <div className="mx-mini__row" style={bar == null ? { gridTemplateColumns: '18px minmax(0, 1fr) 60px' } : undefined}>
      <span className="mx-mini__pos">{pos}</span>
      <span style={{ minWidth: 0, overflow: 'hidden', display: 'flex' }}>{children}</span>
      {bar != null && <Bar value={bar} />}
      <span className={`mx-mini__val ${tone ?? ''}`}>{value}</span>
    </div>
  )
}

function LeaderName({ stat }) {
  const resolve = useLeaderResolver()
  const leader = resolve(stat.leader)
  return (
    <Link to={`/leaders/${leader.key.toLowerCase()}/overview`} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
      <LeaderAvatar leader={leader} size={26} />
      <span className="row__name" style={{ fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{leader.alias}</span>
    </Link>
  )
}

/** Entrada directa a la IA: la pregunta viaja en el estado de la navegación, no en la dirección. */
function AskAi() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [question, setQuestion] = useState('')
  const ask = (text) => text.trim() && navigate('/guides/ask', { state: { question: text.trim() } })
  return (
    <Card eyebrow={t('home.ai.eyebrow')} title={t('home.ai.title')} icon={Sparkles}>
      <p className="muted" style={{ margin: 0 }}>{t('home.ai.body')}</p>
      <form onSubmit={(e) => { e.preventDefault(); ask(question) }} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <label htmlFor="home-ask" className="sr-only">{t('ask.title')}</label>
        <div className="search" style={{ flex: '1 1 280px' }}>
          <MessageCircleQuestionMark size={17} strokeWidth={1.5} aria-hidden="true" />
          <input id="home-ask" value={question} maxLength={300} autoComplete="off" placeholder={t('ask.placeholder')} onChange={(e) => setQuestion(e.target.value)} />
        </div>
        <button type="submit" className="btn btn--primary" disabled={!question.trim()}>{t('ask.submit')}</button>
      </form>
      <div className="chips">
        {[1, 4, 5].map((n) => <button key={n} type="button" className="chip" onClick={() => ask(t(`ask.ex.${n}`))}>{t(`ask.ex.${n}`)}</button>)}
        <Link to="/guides/plan" className="chip chip--best">{t('home.ai.plan')}</Link>
      </div>
    </Card>
  )
}

/** Inicio: búsqueda, cifras de la base y un vistazo a cada sección con datos reales. */
export default function HomePage() {
  const { t, tn, lang } = useI18n()
  const navigate = useNavigate()
  const { account } = useAuth()
  const { mapName } = useReferenceData()
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [recent] = useState(readRecent)
  const nf = numberFormat(lang)

  const overview = useApi((opts) => api.statsOverview(opts), [])
  const leaders = useApi((opts) => api.statsLeaders({}, opts), [])
  const synergy = useApi((opts) => api.statsSynergy({}, opts), [])
  const maps = useApi((opts) => api.statsMaps({}, opts), [])
  const top = useApi(async (opts) => {
    const lists = await api.rankingPlaylists(opts)
    if (!lists.length) return { playlist: null, players: [] }
    const page = await api.rankingOfficial(lists[0].playlistId, 5, 0, opts)
    return { playlist: lists[0], players: page.players }
  }, [])

  const go = (gamertag) => {
    const clean = gamertag.trim().replace(/\s+/g, ' ')
    if (!clean) return
    if (!GAMERTAG_RE.test(clean)) return setInvalid(true)
    pushRecent(clean)
    navigate(`/players/${encodeURIComponent(clean)}/overview`)
  }

  const o = overview.data
  const trend = o && o.previous7Days > 0 ? ((o.last7Days - o.previous7Days) / o.previous7Days) * 100 : null
  const byPick = [...(leaders.data?.leaders ?? [])].sort((a, b) => b.pickRate - a.pickRate).slice(0, 5)
  const maxPick = byPick[0]?.pickRate || 1
  const byWin = (leaders.data?.leaders ?? []).filter(hasData).sort((a, b) => b.winRate - a.winRate).slice(0, 5)
  const duos = (synergy.data?.duos ?? []).filter(hasData).slice(0, 4)
  const topMaps = (maps.data?.maps ?? []).slice(0, 5)
  const maxMap = topMaps[0]?.share || 1
  const activity = (o?.activity ?? []).map((d) => ({ key: d.day, label: shortDate(d.day, lang), value: d.matches }))
  const profile = account?.gamertag

  return (
    <>
      <section className="hero">
        <span className="eyebrow">{t('home.eyebrow')}</span>
        <h2>{t('home.title')}</h2>
        <p>{t('home.body')}</p>
        <form role="search" onSubmit={(e) => { e.preventDefault(); go(value) }}
          style={{ display: 'flex', gap: 12, flexWrap: 'wrap', maxWidth: 640 }}>
          <label htmlFor="home-search" className="sr-only">{t('players.search.label')}</label>
          <div className="search" style={{ flex: '1 1 280px' }}>
            <Search size={17} strokeWidth={1.5} aria-hidden="true" />
            <input id="home-search" value={value} maxLength={16} autoComplete="off" placeholder={t('players.search.placeholder')}
              aria-invalid={invalid} onChange={(e) => { setValue(e.target.value); setInvalid(false) }} />
          </div>
          <button type="submit" className="btn btn--primary">{t('players.search.submit')}</button>
        </form>
        {invalid && <p className="loss" style={{ margin: 0, fontSize: 14 }}>{t('players.search.invalid')}</p>}
        {(profile || recent.length > 0) && (
          <div className="chips">
            {profile && (
              <Link to={`/players/${encodeURIComponent(profile)}/overview`} className="chip chip--best">{t('home.myProfile', { gamertag: profile })}</Link>
            )}
            {recent.filter((g) => g.toLowerCase() !== profile?.toLowerCase()).slice(0, 5).map((g) => (
              <button key={g} type="button" className="chip" onClick={() => go(g)}><Clock size={12} aria-hidden="true" />{g}</button>
            ))}
          </div>
        )}
      </section>

      <AskAi />

      <div className="grid grid--kpi">
        <section className="card card--flat mx-kpi">
          <span className="eyebrow">{t('home.kpi.matches')}</span>
          <span className="kpi__value">{o ? nf.format(o.matches) : '—'}</span>
          <span className="kpi__foot">{t('home.kpi.matchesFoot')}</span>
        </section>
        <section className="card card--flat mx-kpi">
          <span className="eyebrow">{t('home.kpi.players')}</span>
          <span className="kpi__value">{o ? nf.format(o.trackedPlayers) : '—'}</span>
          <span className="kpi__foot">{t('home.kpi.playersFoot')}</span>
        </section>
        <section className="card card--flat mx-kpi">
          <span className="eyebrow">{t('home.kpi.week')}</span>
          <span className="kpi__value">{o ? nf.format(o.last7Days) : '—'}</span>
          <span className="kpi__foot">
            {trend == null ? t('home.kpi.weekFoot') : (
              <span className={`mx-trend ${trend >= 0 ? 'win' : 'loss'}`}>{t('home.kpi.weekTrend', { n: `${trend >= 0 ? '+' : ''}${trend.toFixed(0)}%` })}</span>
            )}
          </span>
        </section>
        <section className="card card--flat mx-kpi">
          <span className="eyebrow">{t('home.kpi.updated')}</span>
          <span className="kpi__value" style={{ fontSize: 26 }}>{o?.newest ? timeAgo(o.newest, lang) : '—'}</span>
          <span className="kpi__foot">{t('home.kpi.updatedFoot')}</span>
        </section>
      </div>

      <div className="grid grid--3">
        <Card eyebrow={t('home.mostPlayed.eyebrow')} title={t('home.mostPlayed.title')} icon={Flame}>
          {!leaders.data ? <Loading /> : byPick.length === 0 ? <Empty>{t('stats.sample.empty')}</Empty> : (
            <div className="mx-mini">
              {byPick.map((s, i) => (
                <MiniRow key={s.leader.leaderId} pos={i + 1} bar={(s.pickRate / maxPick) * 100} value={pct(s.pickRate)}><LeaderName stat={s} /></MiniRow>
              ))}
            </div>
          )}
          <div className="mx-card-foot"><MoreLink to="/stats/leaders">{t('common.seeMore')}</MoreLink></div>
        </Card>

        <Card eyebrow={t('home.topWinRate.eyebrow')} title={t('home.topWinRate.title')} icon={TrendingUp}>
          {!leaders.data ? <Loading /> : byWin.length === 0 ? <Empty>{t('stats.sample.empty')}</Empty> : (
            <div className="mx-mini">
              {byWin.map((s, i) => (
                <MiniRow key={s.leader.leaderId} pos={i + 1} value={pct(s.winRate)} tone={toneOf(s.verdict)}><LeaderName stat={s} /></MiniRow>
              ))}
            </div>
          )}
          <div className="mx-card-foot"><MoreLink to="/stats/leaders">{t('common.seeMore')}</MoreLink></div>
        </Card>

        <Card eyebrow={t('home.compositions.eyebrow')} title={t('home.compositions.title')} icon={Link2}>
          {!synergy.data ? <Loading /> : duos.length === 0 ? <Empty>{t('synergy.empty')}</Empty> : (
            <div className="mx-mini">
              {duos.map((d, i) => (
                <MiniRow key={d.leaders.join('-')} pos={i + 1} value={pct(d.rate.winRate)} tone={toneOf(d.rate.verdict)}>
                  <LeaderStack ids={d.leaders} size={26} names />
                </MiniRow>
              ))}
            </div>
          )}
          <div className="mx-card-foot"><MoreLink to="/synergy">{t('common.seeMore')}</MoreLink></div>
        </Card>

        <Card eyebrow={t('home.maps.eyebrow')} title={t('home.maps.title')} icon={MapIcon}>
          {!maps.data ? <Loading /> : topMaps.length === 0 ? <Empty>{t('stats.sample.empty')}</Empty> : (
            <div className="mx-mini">
              {topMaps.map((m, i) => (
                <MiniRow key={m.key} pos={i + 1} bar={(m.share / maxMap) * 100} value={pct(m.share)}>
                  <span className="row__name" style={{ fontSize: 15 }}>{mapName(m.key) ?? shortMapId(m.key)}</span>
                </MiniRow>
              ))}
            </div>
          )}
          <div className="mx-card-foot"><MoreLink to="/stats/maps">{t('common.seeMore')}</MoreLink></div>
        </Card>

        <Card eyebrow={top.data?.playlist?.name ?? t('home.topPlayers.eyebrow')} title={t('home.topPlayers.title')} icon={Crown}>
          {!top.data ? (top.error ? <Empty>{t('rankings.top.empty')}</Empty> : <Loading />) : top.data.players.length === 0 ? <Empty>{t('rankings.top.empty')}</Empty> : (
            <div className="mx-mini">
              {top.data.players.map((p) => (
                <MiniRow key={p.rank} pos={p.rank} value={p.csr ?? p.designationName ?? '—'}>
                  <Link className="mx-player" to={`/players/${encodeURIComponent(p.gamertag)}/overview`} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.gamertag}</Link>
                </MiniRow>
              ))}
            </div>
          )}
          <div className="mx-card-foot"><MoreLink to="/rankings/top">{t('common.seeMore')}</MoreLink></div>
        </Card>

        <Card eyebrow={t('home.activity.eyebrow')} title={t('home.activity.title')} icon={Activity}>
          {!o ? <Loading /> : activity.length === 0 ? <Empty>{t('stats.sample.empty')}</Empty> : (
            <Columns items={activity} height={120} label={tn('home.activity.label', o.last7Days)} format={(v) => tn('home.activity.matches', v, { n: nf.format(v) })} />
          )}
          <div className="mx-card-foot"><MoreLink to="/stats/modes">{t('common.seeMore')}</MoreLink></div>
        </Card>
      </div>

      <AdSlot placement="home-inline" />

      <Card className="card--flat" eyebrow={t('home.leaders.eyebrow')} title={t('home.leaders.title')} icon={Swords}>
        <p className="muted" style={{ margin: 0 }}>{t('home.leaders.body')}</p>
        <Link to="/leaders" className="btn" style={{ alignSelf: 'flex-start' }}>{t('home.leaders.cta')}</Link>
      </Card>
    </>
  )
}
