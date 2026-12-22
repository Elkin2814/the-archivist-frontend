import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Activity, AlertTriangle, Info, ListChecks, Search, ShieldCheck } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { api } from '../api/client.js'
import { useApi } from '../api/useApi.js'
import { useReferenceData } from '../api/ReferenceDataContext.jsx'
import { ApiErrorAlert, Card, Empty, Ring, Skeleton } from '../components/ui.jsx'
import { LeaderCell } from '../components/stats.jsx'
import { useLeaderResolver } from '../components/statsFormat.js'
import { GroupCheck, SaveToWatchlist, Watchlist } from './IntegrityWatch.jsx'
import IntegrityMatch from './IntegrityMatch.jsx'
import Curves from './IntegrityCurves.jsx'
import { signalDetail } from './integrityDetail.js'
import { VERDICT_COLOR } from './integrityVerdict.js'
import { formatClock } from './matchDetail/matchModel.js'

const DETECTORS = ['OPENING_BANK', 'FAST_COMMAND_XP', 'EARLY_EXPENSIVE_POWER', 'RAPID_RECAST', 'RESOURCE_OUTLIER']

/** "Juego limpio": se busca un gamertag y se compara su apertura con la curva normal de su líder. */
export default function IntegrityPage() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const gamertag = params.get('gt') ?? ''
  const [text, setText] = useState(gamertag)

  const submit = (e) => {
    e.preventDefault()
    const value = text.trim()
    if (value) setParams({ gt: value })
  }

  return (
    <>
      <Overview />
      <Card eyebrow={t('integrity.searchEyebrow')} title={t('integrity.searchTitle')} icon={Search}>
        <form className="finder" role="search" onSubmit={submit}>
          <input
            className="finder__input"
            value={text}
            maxLength={16}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            placeholder={t('integrity.placeholder')}
            aria-label={t('integrity.placeholder')}
          />
          <button type="submit" className="finder__btn" aria-label={t('integrity.analyze')} title={t('integrity.analyze')}>
            <Search size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </form>
        <p className="faint" style={{ marginTop: 10, fontSize: 13 }}>{t('integrity.disclaimer')}</p>
      </Card>
      {gamertag ? <Report key={gamertag} gamertag={gamertag} /> : null}
      {/* Posición fija: al abrir un informe desde la lista, los resultados del grupo no se pierden. */}
      <div className="grid grid--2">
        <GroupCheck />
        <Watchlist />
      </div>
      {gamertag ? null : <HowItWorks />}
    </>
  )
}

function Overview() {
  const { t, lang } = useI18n()
  const { data } = useApi((o) => api.integrityOverview(o), [])
  if (!data) return null
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')
  const items = [
    [t('integrity.ov.ok'), data.eventsOk + data.eventsPartial],
    [t('integrity.ov.pending'), data.eventsPending],
    [t('integrity.ov.unavailable'), data.eventsUnavailable],
    [t('integrity.ov.flagged'), data.flaggedMatches],
    [t('integrity.ov.excluded'), data.excludedMatches],
  ]
  return (
    <div className="chips" style={{ flexWrap: 'wrap' }}>
      {items.map(([label, value]) => (
        <span key={label} className="chip">{label}: <strong style={{ marginLeft: 4 }}>{nf.format(value)}</strong></span>
      ))}
    </div>
  )
}

function Report({ gamertag }) {
  const { t, lang } = useI18n()
  const resolve = useLeaderResolver()
  const { mapName } = useReferenceData()
  const [params, setParams] = useSearchParams()
  // La partida abierta vive en la URL (?m=): se puede compartir o recargar sin perderla. `at` es el segundo de una señal.
  const openMatch = params.get('m')
  const openAt = params.get('at')
  const openSignal = openMatch && openAt != null && !Number.isNaN(Number(openAt)) ? { around: Number(openAt) } : null
  const open = (matchId, at) => {
    const next = { gt: gamertag, m: matchId }
    if (at != null) next.at = String(at)
    setParams(next)
  }
  const closeMatch = () => setParams({ gt: gamertag })
  const { data, error, loading } = useApi((o) => api.integrityPlayer(gamertag, null, o), [gamertag])

  if (error) return <ApiErrorAlert error={error} />
  if (loading) {
    return (
      <Card title={t('integrity.analyzing', { gamertag })} icon={Activity}>
        <p className="faint" style={{ fontSize: 13 }}>{t('integrity.analyzingHint')}</p>
        <Skeleton /><Skeleton width="70%" />
      </Card>
    )
  }

  const color = VERDICT_COLOR[data.verdict] ?? VERDICT_COLOR.NO_DATA
  const leader = data.curveLeaderId != null ? resolve({ leaderId: data.curveLeaderId }) : null
  return (
    <>
      <div className="grid grid--2">
        <Card eyebrow={data.gamertag} title={t(`integrity.verdict.${data.verdict}`)} icon={ShieldCheck}>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            <Ring value={data.score} caption={t('integrity.score')} color={color} size={120} />
            <div style={{ display: 'grid', gap: 6, fontSize: 14 }}>
              <span>{t(`integrity.verdictHint.${data.verdict}`)}</span>
              <span className="faint">{t('integrity.counts', {
                analyzed: data.analyzedMatches, flagged: data.flaggedMatches,
                pending: data.pendingMatches, unavailable: data.unavailableMatches,
              })}</span>
            </div>
          </div>
          <SaveToWatchlist report={data} />
        </Card>
        <Card eyebrow={t('integrity.flagsEyebrow')} title={t('integrity.flagsTitle')} icon={AlertTriangle}>
          {data.flags.length === 0
            ? <Empty title={t('integrity.noFlags')}>{t('integrity.noFlagsHint')}</Empty>
            : (
              <div style={{ display: 'grid', gap: 10 }}>
                {data.flags.slice(0, 8).map((f, i) => (
                  <button key={i} type="button" className="row md-flagrow" style={{ gridTemplateColumns: '10px minmax(0,1fr)', gap: 10 }}
                    aria-label={t('integrity.flag.open', { time: formatClock(f.tMs / 1000) })}
                    onClick={() => open(f.matchId, Math.round(f.tMs / 1000))}>
                    <span style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5,
                      background: f.severity >= 3 ? VERDICT_COLOR.SUSPICIOUS : VERDICT_COLOR.REVIEW }} />
                    <div>
                      <div className="row__name">{t(`integrity.det.${f.detector}`)}</div>
                      <div className="faint" style={{ fontSize: 13 }}>
                        {signalDetail(t, f.detail)} · {t('integrity.flag.at', { time: formatClock(f.tMs / 1000) })}
                        {f.startDate ? ` · ${new Date(f.startDate).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-CO')}` : ''}
                      </div>
                      <div className="md-flagrow__go">{t('integrity.flag.see')}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
        </Card>
      </div>
      {data.curves.length > 0 && <Curves curves={data.curves} leader={leader} />}
      <Card eyebrow={t('integrity.matchesEyebrow')} title={t('integrity.matchesTitle')} icon={ListChecks}>
        <p className="faint md-hint">{t('integrity.match.hint')}</p>
        <div style={{ display: 'grid', gap: 6 }}>
          {data.matches.map((m) => {
            const l = m.leaderId != null ? resolve({ leaderId: m.leaderId }) : null
            const letter = { 1: 'W', 2: 'L', 3: 'D' }[m.outcome]
            const map = mapName(m.mapId) ?? t('history.unknownMap')
            const hasEvents = m.eventsStatus === 'OK' || m.eventsStatus === 'PARTIAL'
            const selected = m.matchId === openMatch
            return (
              <button
                key={m.matchId}
                type="button"
                className={`row md-matchrow${selected ? ' md-matchrow--open' : ''}`}
                aria-current={selected ? 'true' : undefined}
                aria-label={t('integrity.match.openLabel', { map })}
                onClick={() => open(m.matchId)}
              >
                <span className="md-matchrow__who">
                  {letter && <span className={`result result--${letter}`} title={t(`result.${letter}`)}>{letter}</span>}
                  {l && <LeaderCell leader={l} size={26} />}
                  <span className="muted md-matchrow__map">{map}</span>
                </span>
                <span className="faint md-matchrow__when">
                  {m.startDate ? new Date(m.startDate).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-CO') : ''} · {t(`integrity.status.${m.eventsStatus}`)}
                </span>
                <span className="md-matchrow__end">
                  {!hasEvents && <span className="faint md-matchrow__n">{t('integrity.match.noSignalsYet')}</span>}
                  <span style={{ width: 10, height: 10, borderRadius: 5, background: m.maxSeverity >= 3
                    ? VERDICT_COLOR.SUSPICIOUS : m.maxSeverity > 0 ? VERDICT_COLOR.REVIEW : 'var(--line, #2a332d)' }} />
                </span>
              </button>
            )
          })}
        </div>
      </Card>
      {openMatch && (
        <IntegrityMatch key={`${openMatch}-${openAt ?? ''}`} gamertag={data.gamertag} matchId={openMatch}
          focusSignal={openSignal} onClose={closeMatch} />
      )}
    </>
  )
}

function HowItWorks() {
  const { t } = useI18n()
  return (
    <Card eyebrow={t('integrity.howEyebrow')} title={t('integrity.howTitle')} icon={Info}>
      <p style={{ fontSize: 14, marginBottom: 12 }}>{t('integrity.howIntro')}</p>
      <div style={{ display: 'grid', gap: 10 }}>
        {DETECTORS.map((d) => (
          <div key={d}>
            <div className="row__name">{t(`integrity.det.${d}`)}</div>
            <div className="faint" style={{ fontSize: 13 }}>{t(`integrity.detHint.${d}`)}</div>
          </div>
        ))}
      </div>
    </Card>
  )
}
