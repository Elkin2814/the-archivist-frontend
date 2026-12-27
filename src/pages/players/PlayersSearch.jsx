import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Clock, Search, Trophy, History, Swords } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { ACCOUNTS_ENABLED } from '../../config/features.js'
import { Card, MoreLink, Skeleton } from '../../components/ui.jsx'
import '../../components/meta.css'
import { GAMERTAG_RE as GAMERTAG, pushRecent, readRecent } from './recent.js'

export default function PlayersSearch() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [recent] = useState(readRecent)
  const { account } = useAuth()
  const searches = useApi((opts) => (account ? api.accountSearches(opts) : Promise.resolve([])), [account?.id])
  const saved = (searches.data ?? []).map((s) => s.gamertag)
  const top = useApi(async (opts) => {
    const lists = await api.rankingPlaylists(opts)
    if (!lists.length) return { playlist: null, players: [] }
    const page = await api.rankingOfficial(lists[0].playlistId, 8, 0, opts)
    return { playlist: lists[0], players: page.players }
  }, [])

  const go = (gamertag) => {
    const clean = gamertag.trim().replace(/\s+/g, ' ')
    if (!GAMERTAG.test(clean)) {
      setInvalid(true)
      return
    }
    pushRecent(clean)
    navigate(`/players/${encodeURIComponent(clean)}/overview`)
  }

  return (
    <>
      <section className="hero">
        <span className="eyebrow">{t('players.search.eyebrow')}</span>
        <h2>{t('players.search.title')}</h2>
        <p>{t('players.search.body')}</p>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            go(value)
          }}
          style={{ display: 'flex', gap: 12, flexWrap: 'wrap', maxWidth: 720 }}
        >
          <label htmlFor="gamertag" className="sr-only">{t('players.search.label')}</label>
          <div className="search search--lg" style={{ flex: '1 1 320px' }}>
            <Search size={20} strokeWidth={1.5} aria-hidden="true" />
            <input
              id="gamertag"
              value={value}
              maxLength={16}
              autoComplete="off"
              placeholder={t('players.search.placeholder')}
              aria-invalid={invalid}
              aria-describedby={invalid ? 'gamertag-error' : undefined}
              onChange={(e) => {
                setValue(e.target.value)
                setInvalid(false)
              }}
            />
          </div>
          <button type="submit" className="btn btn--primary" style={{ height: 56, padding: '0 28px' }}>
            {t('players.search.submit')}
          </button>
        </form>
        {invalid && <p id="gamertag-error" className="loss" style={{ margin: 0, fontSize: 14 }}>{t('players.search.invalid')}</p>}
        {recent.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="eyebrow" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <Clock size={13} strokeWidth={1.5} aria-hidden="true" />{t('players.search.recent')}
            </span>
            <div className="chips">
              {recent.map((g) => (
                <button key={g} type="button" className="chip" onClick={() => go(g)}>{g}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid--2">
        <Card eyebrow={top.data?.playlist?.name ?? t('rankings.top.eyebrow')} title={t('players.search.topNow')} icon={Trophy}>
          {!top.data ? <Skeleton width="80%" /> : top.data.players.length === 0 ? <p className="faint" style={{ margin: 0 }}>{t('rankings.top.empty')}</p> : (
            <div className="mx-mini">
              {top.data.players.map((p) => (
                <button key={p.rank} type="button" className="mx-mini__row" onClick={() => go(p.gamertag)}
                  style={{ background: 'none', border: 0, borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'inherit', width: '100%' }}>
                  <span className="mx-mini__pos">{p.rank}</span>
                  <span className="mx-player" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.gamertag}</span>
                  <span className="faint" style={{ fontSize: 13 }}>{p.designationName ?? ''}</span>
                  <span className="mx-mini__val">{p.csr ?? '—'}</span>
                </button>
              ))}
            </div>
          )}
          <div className="mx-card-foot"><MoreLink to="/rankings/top">{t('common.seeMore')}</MoreLink></div>
        </Card>

        <Card eyebrow={account ? t('players.search.accountEyebrow') : t('players.feature.eyebrow')} title={account ? t('players.search.yourSearches') : t('players.search.whatYouGet')} icon={account ? History : Swords}>
          {account ? (
            saved.length === 0 ? <p className="faint" style={{ margin: 0 }}>{t('players.search.noSaved')}</p> : (
              <div className="chips">
                {saved.map((g) => <button key={g} type="button" className="chip" onClick={() => go(g)}>{g}</button>)}
              </div>
            )
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }} className="muted">
              <li>{t('players.feature.summaryBody')}</li>
              <li>{t('players.feature.historyBody')}</li>
              <li>{t('players.feature.leadersBody')}</li>
            </ul>
          )}
          {account?.gamertag && (
            <Link to={`/players/${encodeURIComponent(account.gamertag)}/overview`} className="btn" style={{ alignSelf: 'flex-start' }}>
              {t('home.myProfile', { gamertag: account.gamertag })}
            </Link>
          )}
          {ACCOUNTS_ENABLED && !account && <Link to="/account/register" className="more">{t('players.search.signupHint')}</Link>}
        </Card>
      </div>
    </>
  )
}
