import { useState } from 'react'
import { Link, Outlet } from 'react-router'
import { BarChart3, ChevronLeft, ChevronRight, Clock, Crown, Flame, Hourglass, Medal, Percent, Swords, Timer, TrendingUp, Zap } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import NeonTabs from '../../components/NeonTabs.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import { WinRateMeter } from '../../components/stats.jsx'
import { pct, shortMapId } from '../../components/statsFormat.js'
import { ChipGroup, LeaderStack } from '../../components/meta.jsx'
import { formatMinutes, numberFormat, shortDate, timeAgo } from '../../components/metaFormat.js'
import { ApiErrorAlert, Card, Empty, Skeleton } from '../../components/ui.jsx'
import '../../components/meta.css'

export default function RankingsLayout() {
  const { t } = useI18n()
  const tabs = [
    { to: '/rankings/top', label: t('rankings.tab.top'), icon: Crown },
    { to: '/rankings/distribution', label: t('rankings.tab.distribution'), icon: BarChart3 },
    { to: '/rankings/records', label: t('rankings.tab.records'), icon: Medal },
  ]
  return (
    <>
      <NeonTabs items={tabs} label={t('rankings.tabsLabel')} />
      <Outlet />
    </>
  )
}

function Loading({ rows = 5 }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{Array.from({ length: rows }, (_, i) => <Skeleton key={i} width={`${92 - i * 5}%`} />)}</div>
}

const playerLink = (gamertag) => `/players/${encodeURIComponent(gamertag)}/overview`

/** Colas con clasificación (las del leaderboard oficial). `withAll` agrega "Todas" al principio. */
function usePlaylists() {
  const list = useApi((opts) => api.rankingPlaylists(opts), [])
  return list
}

function PlaylistChips({ playlists, value, onChange, withAll = false }) {
  const { t } = useI18n()
  const options = [
    ...(withAll ? [{ value: null, label: t('rankings.allQueues') }] : []),
    ...playlists.map((p) => ({ value: p.playlistId, label: p.name })),
  ]
  if (options.length === 0) return null
  return <ChipGroup label={t('rankings.queue')} value={value} onChange={onChange} options={options} />
}

function Designation({ name, tier, csr }) {
  const { t } = useI18n()
  if (!name) return <span className="faint">—</span>
  return (
    <span className="mx-designation">
      <span>{name}{tier ? ` ${tier}` : ''}</span>
      {csr ? <small>{t('rankings.csr', { csr })}</small> : null}
    </span>
  )
}

// ------------------------------------------------------------------ Mejores

const PAGE = 50

export function RankingsTop() {
  const { t, lang } = useI18n()
  const { leaderByApiId } = useReferenceData()
  const playlists = usePlaylists()
  const [picked, setPicked] = useState(null)
  const [source, setSource] = useState('official')
  const [page, setPage] = useState(0)
  const list = playlists.data ?? []
  const playlistId = picked ?? list[0]?.playlistId ?? null
  const nf = numberFormat(lang)

  const rows = useApi(
    (opts) => {
      if (!playlistId) return Promise.resolve(null)
      return source === 'official'
        ? api.rankingOfficial(playlistId, PAGE, page * PAGE, opts)
        : api.rankingTracked(playlistId, PAGE, page * PAGE, opts)
    },
    [playlistId, source, page],
  )
  const shown = rows.data ?? rows.previous
  const total = shown?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE))

  const change = (fn) => (value) => {
    fn(value)
    setPage(0)
  }

  return (
    <>
      <div className="mx-filters">
        <PlaylistChips playlists={list} value={playlistId} onChange={change(setPicked)} />
        <span className="mx-filters__sep" aria-hidden="true" />
        <ChipGroup label={t('rankings.source')} value={source} onChange={change(setSource)}
          options={[{ value: 'official', label: t('rankings.source.official') }, { value: 'tracked', label: t('rankings.source.tracked') }]} />
      </div>

      {playlists.error ? <ApiErrorAlert error={playlists.error} /> : rows.error ? <ApiErrorAlert error={rows.error} /> : (
        <Card
          eyebrow={source === 'official' ? t('rankings.top.eyebrow') : t('rankings.tracked.eyebrow')}
          title={list.find((p) => p.playlistId === playlistId)?.name ?? t('rankings.top.title')}
          icon={Crown}
          style={{ opacity: rows.loading && shown ? 0.55 : 1, transition: 'opacity .15s' }}
        >
          {playlists.data && list.length === 0 ? (
            <Empty title={t('common.noData')}>{t('rankings.top.empty')}</Empty>
          ) : !shown ? <Loading rows={8} /> : shown.players.length === 0 ? (
            <Empty title={t('common.noData')}>{source === 'official' ? t('rankings.top.empty') : t('rankings.tracked.empty')}</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table mx-table">
                <thead>
                  {source === 'official' ? (
                    <tr>
                      <th style={{ width: 52 }}>#</th>
                      <th>{t('rankings.col.player')}</th>
                      <th>{t('rankings.col.rank')}</th>
                      <th style={{ width: '24%' }}>{t('rankings.col.winRate')}</th>
                      <th className="mx-num">{t('rankings.col.games')}</th>
                      <th>{t('rankings.col.leader')}</th>
                    </tr>
                  ) : (
                    <tr>
                      <th style={{ width: 52 }}>#</th>
                      <th>{t('rankings.col.player')}</th>
                      <th>{t('rankings.col.rank')}</th>
                      <th className="mx-num">MMR</th>
                      <th style={{ width: '24%' }}>{t('rankings.col.winRate')}</th>
                      <th className="mx-num">{t('rankings.col.games')}</th>
                      <th>{t('rankings.col.last')}</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {source === 'official'
                    ? shown.players.map((p) => {
                      const leader = p.mainLeaderId != null ? leaderByApiId(p.mainLeaderId) : null
                      const stat = p.matches > 0 ? {
                        matches: p.matches, winRate: (p.wins / p.matches) * 100,
                        verdict: p.matches >= 10 ? (p.wins / p.matches > 0.5 ? 'ABOVE_AVERAGE' : 'BELOW_AVERAGE') : 'INSUFFICIENT_DATA',
                        winRateLow: null, winRateHigh: null,
                      } : null
                      return (
                        <tr key={`${p.rank}-${p.gamertag}`}>
                          <td><span className={`mx-rankpos ${p.rank <= 3 ? 'mx-rankpos--top' : ''}`}>{p.rank}</span></td>
                          <td><Link className="mx-player" to={playerLink(p.gamertag)}>{p.gamertag}</Link></td>
                          <td><Designation name={p.designationName} tier={p.csrTier} csr={p.csr} /></td>
                          <td>{stat ? <OfficialRate stat={stat} /> : <span className="faint">—</span>}</td>
                          <td className="mx-num">{p.matches ? nf.format(p.matches) : <span className="faint">—</span>}</td>
                          <td>{leader ? <span className="mx-leaders__item"><LeaderAvatar leader={leader} size={26} />{leader.alias}</span> : <span className="faint">—</span>}</td>
                        </tr>
                      )
                    })
                    : shown.players.map((p) => (
                      <tr key={`${p.position}-${p.gamertag}`}>
                        <td><span className={`mx-rankpos ${p.position <= 3 ? 'mx-rankpos--top' : ''}`}>{p.position}</span></td>
                        <td><Link className="mx-player" to={playerLink(p.gamertag)}>{p.gamertag}</Link></td>
                        <td><Designation name={p.designationName} tier={p.csrTier} csr={p.csr} /></td>
                        <td className="mx-num">{p.mmr ? Math.round(p.mmr) : '—'}</td>
                        <td><WinRateMeter stat={{ ...p, verdict: p.matches >= 30 ? (p.winRateLow > 50 ? 'ABOVE_AVERAGE' : p.winRateHigh < 50 ? 'BELOW_AVERAGE' : 'AVERAGE') : 'INSUFFICIENT_DATA' }} /></td>
                        <td className="mx-num">{nf.format(p.matches)}</td>
                        <td className="faint">{timeAgo(p.lastMatch, lang)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {shown && total > PAGE && (
            <div className="mx-pager">
              <span className="faint" style={{ fontSize: 13 }}>{t('rankings.pageOf', { page: page + 1, pages, total: nf.format(total) })}</span>
              <div className="chips">
                <button type="button" className="chip" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft size={14} aria-hidden="true" />{t('rankings.prev')}
                </button>
                <button type="button" className="chip" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>
                  {t('rankings.next')}<ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
          <p className="note">{source === 'official' ? t('rankings.top.note') : t('rankings.tracked.note')}</p>
        </Card>
      )}
    </>
  )
}

/** Win rate de un jugador del leaderboard con sus partidas guardadas (sin intervalo: pocas filas por jugador). */
function OfficialRate({ stat }) {
  const { t } = useI18n()
  const enough = stat.verdict !== 'INSUFFICIENT_DATA'
  return (
    <span className="meter" title={enough ? undefined : t('stats.fewGames', { n: stat.matches })}>
      <span className="bar"><span style={{ width: `${stat.winRate}%`, background: enough ? undefined : 'var(--faint)' }} /></span>
      <span className={`meter__value ${enough ? '' : 'faint'}`}>{pct(stat.winRate)}</span>
    </span>
  )
}

// ------------------------------------------------------------------ Distribución

const DESIGNATION_TONES = ['#66716a', '#b0855f', '#aab4bd', '#e2c15b', '#7ed7d0', '#9ab8ff', '#c79bff', '#b5f23d']

export function RankingsDistribution() {
  const { t, lang } = useI18n()
  const { csrName } = useReferenceData()
  const playlists = usePlaylists()
  const [playlistId, setPlaylistId] = useState(null)
  const [days, setDays] = useState(30)
  const report = useApi((opts) => api.rankingDistribution(playlistId, days, opts), [playlistId, days])
  const shown = report.data ?? report.previous
  const nf = numberFormat(lang)
  const lines = shown?.designations ?? []
  const max = Math.max(1, ...lines.map((d) => d.share))
  const [hover, setHover] = useState(null)

  return (
    <>
      <div className="mx-filters">
        <PlaylistChips playlists={playlists.data ?? []} value={playlistId} onChange={setPlaylistId} withAll />
        <span className="mx-filters__sep" aria-hidden="true" />
        <ChipGroup label={t('rankings.period')} value={days} onChange={setDays}
          options={[30, 90, 365].map((d) => ({ value: d, label: t('rankings.days', { n: d }) }))} />
      </div>
      {report.error ? <ApiErrorAlert error={report.error} /> : (
        <Card eyebrow={t('rankings.distribution.eyebrow')} title={t('rankings.distribution.title')} icon={BarChart3}
          style={{ opacity: report.loading && shown ? 0.55 : 1, transition: 'opacity .15s' }}>
          {!shown ? <Loading rows={8} /> : lines.length === 0 ? <Empty title={t('common.noData')}>{t('rankings.distribution.none')}</Empty> : (
            <>
              <div className="mx-detail" aria-live="polite">
                {hover ? (
                  <span><strong>{hover.label}</strong> · {t('rankings.distribution.slots', { n: nf.format(hover.slots), share: pct(hover.share) })}</span>
                ) : (
                  <span className="faint">{t('rankings.distribution.hint', { n: nf.format(shown.slots) })}</span>
                )}
              </div>
              <div className="mx-ranks" onMouseLeave={() => setHover(null)}>
                {lines.map((d) => {
                  const name = csrName(d.designation) ?? `#${d.designation}`
                  const tone = DESIGNATION_TONES[d.designation] ?? 'var(--lime)'
                  const segments = d.tiers.length > 0 ? d.tiers : [{ tier: null, slots: d.slots }]
                  return (
                    <div key={d.designation} className="mx-rank">
                      <span className="mx-rank__name"><span className="mx-rank__dot" style={{ background: tone }} aria-hidden="true" />{name}</span>
                      <span className="mx-rank__track" style={{ width: `${(d.share / max) * 100}%`, minWidth: 6 }}>
                        {segments.map((s) => {
                          const label = s.tier ? `${name} ${s.tier}` : name
                          const share = shown.slots ? (s.slots / shown.slots) * 100 : 0
                          return (
                            <span key={s.tier ?? 'all'} className="mx-rank__seg" tabIndex={0}
                              style={{ width: `${(s.slots / d.slots) * 100}%`, background: tone, opacity: s.tier ? 0.45 + (s.tier / 6) * 0.55 : 1 }}
                              onMouseEnter={() => setHover({ label, slots: s.slots, share })}
                              onFocus={() => setHover({ label, slots: s.slots, share })}
                              aria-label={`${label}: ${pct(share)}`} />
                          )
                        })}
                      </span>
                      <span className="mx-rank__value">{pct(d.share)}</span>
                    </div>
                  )
                })}
              </div>
            </>
          )}
          <p className="note">{t('rankings.distribution.note')}</p>
        </Card>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Récords

const PLAYER_ICONS = { WIN_STREAK: Flame, MOST_GAMES: Swords, BEST_WIN_RATE: Percent, MOST_LEADERS: Crown }
const MATCH_ICONS = { LONGEST: Hourglass, FASTEST_WIN: Timer, MOST_POWERS: Zap, UPSET: TrendingUp }

function recordValue(kind, value, t) {
  switch (kind) {
    case 'LONGEST':
      return { value: formatMinutes(value), unit: '' }
    case 'FASTEST_WIN':
      return { value: `${Math.floor(value / 60)}:${String(Math.round(value % 60)).padStart(2, '0')}`, unit: t('rankings.records.unit.minutes') }
    case 'BEST_WIN_RATE':
      return { value: pct(value), unit: t('rankings.records.unit.wilson') }
    case 'UPSET':
      return { value: `+${Math.round(value)}`, unit: t('rankings.records.unit.mmr') }
    default:
      return { value: Math.round(value), unit: t(`rankings.records.unit.${kind}`) }
  }
}

function PlayerRecordCard({ group }) {
  const { t, lang } = useI18n()
  const { leaderByApiId } = useReferenceData()
  const [first, ...rest] = group.entries
  const Icon = PLAYER_ICONS[group.kind] ?? Medal
  const nf = numberFormat(lang)
  return (
    <Card eyebrow={t('rankings.records.players')} title={t(`rankings.records.${group.kind}`)} icon={Icon}>
      {!first ? <Empty>{t('common.noData')}</Empty> : (
        <>
          <div className="mx-record__hero">
            {first.mainLeaderId != null && leaderByApiId(first.mainLeaderId) && <LeaderAvatar leader={leaderByApiId(first.mainLeaderId)} size={48} />}
            <div className="mx-record__who">
              <Link to={playerLink(first.gamertag)}>{first.gamertag}</Link>
              <span className="faint" style={{ fontSize: 13 }}>{t('rankings.records.games', { n: nf.format(first.matches) })}</span>
            </div>
            <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
              <div className="mx-record__value">{recordValue(group.kind, first.value, t).value}</div>
              <div className="mx-record__unit">{recordValue(group.kind, first.value, t).unit}</div>
            </div>
          </div>
          {rest.length > 0 && (
            <ol className="mx-record__list">
              {rest.map((e, i) => (
                <li key={e.gamertag}>
                  <span className="mx-mini__pos">{i + 2}</span>
                  <Link to={playerLink(e.gamertag)} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.gamertag}</Link>
                  <span className="mx-num">{recordValue(group.kind, e.value, t).value}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Card>
  )
}

function MatchRecordCard({ group }) {
  const { t, lang } = useI18n()
  const { mapName } = useReferenceData()
  const [first, ...rest] = group.entries
  const Icon = MATCH_ICONS[group.kind] ?? Clock
  const matchLink = (e) => `/matches/${e.matchId}`
  return (
    <Card eyebrow={t('rankings.records.matches')} title={t(`rankings.records.${group.kind}`)} icon={Icon}>
      {!first ? <Empty>{t('common.noData')}</Empty> : (
        <>
          <div className="mx-record__hero">
            <div className="mx-record__who">
              <strong>{mapName(first.mapId) ?? shortMapId(first.mapId)}</strong>
              <span className="faint" style={{ fontSize: 13 }}>
                {first.teamSize ? `${first.teamSize}v${first.teamSize} · ` : ''}{shortDate(first.startDate, lang)} · {formatMinutes(first.seconds)}
              </span>
            </div>
            <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
              <div className="mx-record__value">{recordValue(group.kind, first.value, t).value}</div>
              <div className="mx-record__unit">{recordValue(group.kind, first.value, t).unit}</div>
            </div>
          </div>
          <div className="mx-vs">
            <LeaderStack ids={first.winners} size={28} />
            <span>{t('rankings.records.beat')}</span>
            <LeaderStack ids={first.losers} size={28} />
            <Link to={matchLink(first)} className="more" style={{ marginLeft: 'auto' }}>{t('rankings.records.viewMatch')}</Link>
          </div>
          {rest.length > 0 && (
            <ol className="mx-record__list">
              {rest.map((e, i) => (
                <li key={e.matchId}>
                  <span className="mx-mini__pos">{i + 2}</span>
                  <Link to={matchLink(e)} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {mapName(e.mapId) ?? shortMapId(e.mapId)} · {shortDate(e.startDate, lang)}
                  </Link>
                  <span className="mx-num">{recordValue(group.kind, e.value, t).value}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Card>
  )
}

export function RankingsRecords() {
  const { t } = useI18n()
  const playlists = usePlaylists()
  const [playlistId, setPlaylistId] = useState(null)
  const [days, setDays] = useState(90)
  const report = useApi((opts) => api.rankingRecords(playlistId, days, opts), [playlistId, days])
  const shown = report.data ?? report.previous

  return (
    <>
      <div className="mx-filters">
        <PlaylistChips playlists={playlists.data ?? []} value={playlistId} onChange={setPlaylistId} withAll />
        <span className="mx-filters__sep" aria-hidden="true" />
        <ChipGroup label={t('rankings.period')} value={days} onChange={setDays}
          options={[30, 90, 365].map((d) => ({ value: d, label: t('rankings.days', { n: d }) }))} />
      </div>
      {report.error ? <ApiErrorAlert error={report.error} /> : !shown ? (
        <div className="grid grid--2">{[0, 1, 2, 3].map((i) => <Card key={i}><Loading rows={3} /></Card>)}</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: report.loading ? 0.55 : 1, transition: 'opacity .15s' }}>
          <div className="grid grid--2">{shown.players.map((g) => <PlayerRecordCard key={g.kind} group={g} />)}</div>
          <div className="grid grid--2">{shown.matches.map((g) => <MatchRecordCard key={g.kind} group={g} />)}</div>
          <p className="note">{t('rankings.records.note')}</p>
        </div>
      )}
    </>
  )
}
