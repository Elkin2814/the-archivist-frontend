import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { BookmarkCheck, BookmarkPlus, Eye, RefreshCw, Trash2, Users, ListChecks } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { api } from '../api/client.js'
import { Card, Empty } from '../components/ui.jsx'
import { VERDICT_COLOR } from './integrityVerdict.js'
import { GROUP_MAX, WATCHLIST_MAX, parseGamertags, useWatchlist, watchlist } from './integrityWatchlist.js'

const reportLink = (gamertag) => `/integrity?gt=${encodeURIComponent(gamertag)}`

/** Revisa los gamertags de uno en uno (la Halo API tiene límite de velocidad y cada informe puede pedir eventos). */
async function checkSequentially(tags, signal, { onStart, onDone, onError }) {
  for (const gamertag of tags) {
    if (signal.aborted) return
    onStart?.(gamertag)
    try {
      const data = await api.integrityPlayer(gamertag, null, { signal })
      if (signal.aborted) return
      onDone(gamertag, data)
    } catch (err) {
      if (signal.aborted || err?.name === 'AbortError') return
      onError(gamertag, err)
    }
  }
}

function VerdictChip({ verdict, score }) {
  const { t } = useI18n()
  const color = VERDICT_COLOR[verdict] ?? VERDICT_COLOR.NO_DATA
  return (
    <span className="chip" style={{ color, borderColor: color }}>
      {t(`integrity.verdict.${verdict}`)}
      {score != null && verdict !== 'NO_DATA' && <strong>{score}</strong>}
    </span>
  )
}

/** Botón del informe de un jugador: lo guarda en la lista personal o lo quita. */
export function SaveToWatchlist({ report }) {
  const { t } = useI18n()
  const { has } = useWatchlist()
  const saved = has(report.gamertag)

  // Si ya estaba en la lista, su veredicto se renueva con este informe.
  useEffect(() => { watchlist.update(report.gamertag, report) }, [report])

  const Icon = saved ? BookmarkCheck : BookmarkPlus
  return (
    <button type="button" className="btn" style={{ marginTop: 14 }} aria-pressed={saved}
      onClick={() => (saved ? watchlist.remove(report.gamertag) : watchlist.add(report.gamertag, report))}>
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
      {saved ? t('integrity.watch.unsave') : t('integrity.watch.save')}
    </button>
  )
}

/** Pega los gamertags de tus aliados y mira su riesgo antes de jugar. Solo se muestra el veredicto. */
export function GroupCheck() {
  const { t } = useI18n()
  const { has } = useWatchlist()
  const [text, setText] = useState('')
  const [rows, setRows] = useState([])
  const [note, setNote] = useState(null)
  const running = useRef(null)

  useEffect(() => () => running.current?.abort(), [])

  const patch = (gamertag, change) =>
    setRows((current) => current.map((r) => (r.gamertag === gamertag ? { ...r, ...change } : r)))

  const submit = (e) => {
    e.preventDefault()
    const { tags, invalid, truncated } = parseGamertags(text, GROUP_MAX)
    setNote(invalid || truncated ? { invalid, truncated } : null)
    if (tags.length === 0) return
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller
    setRows(tags.map((gamertag) => ({ gamertag, status: 'wait' })))
    checkSequentially(tags, controller.signal, {
      onStart: (g) => patch(g, { status: 'loading' }),
      onDone: (g, data) => {
        patch(g, { status: 'done', data })
        watchlist.update(g, data)
      },
      onError: (g, err) => patch(g, { status: 'error', errorKind: err?.kind ?? 'unknown' }),
    })
  }

  const finished = rows.length > 0 && rows.every((r) => r.status === 'done' || r.status === 'error')
  const count = (verdict) => rows.filter((r) => r.data?.verdict === verdict).length

  return (
    <Card eyebrow={t('integrity.group.eyebrow')} title={t('integrity.group.title')} icon={Users}>
      <form onSubmit={submit} style={{ display: 'grid', gap: 10 }}>
        <textarea
          className="finder__input"
          style={{ height: 'auto', minHeight: 96, padding: 12, width: '100%', border: '1px solid var(--line-strong)', borderRadius: 2, resize: 'vertical' }}
          value={text}
          rows={4}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('integrity.group.placeholder', { max: GROUP_MAX })}
          aria-label={t('integrity.group.placeholder', { max: GROUP_MAX })}
        />
        <div>
          <button type="submit" className="btn btn--primary">{t('integrity.group.check')}</button>
        </div>
      </form>
      <p className="faint" style={{ marginTop: 10, fontSize: 13 }}>{t('integrity.group.hint')}</p>
      {note?.invalid > 0 && (
        <p className="faint" style={{ fontSize: 13 }}>{t('integrity.group.invalid', { count: note.invalid })}</p>
      )}
      {note?.truncated > 0 && (
        <p className="faint" style={{ fontSize: 13 }}>{t('integrity.group.truncated', { max: GROUP_MAX })}</p>
      )}

      {rows.length > 0 && (
        <div className="rows" style={{ marginTop: 14 }}>
          {rows.map((r) => (
            <div key={r.gamertag} className="row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto auto', gap: 10, alignItems: 'center' }}>
              <span className="row__name" style={{ overflowWrap: 'anywhere' }}>{r.gamertag}</span>
              <span style={{ fontSize: 13 }}>
                {r.status === 'wait' && <span className="faint">{t('integrity.group.waiting')}</span>}
                {r.status === 'loading' && <span className="faint">{t('integrity.group.loading')}</span>}
                {r.status === 'error' && <span className="loss">{t(`error.${r.errorKind}.title`)}</span>}
                {r.status === 'done' && <VerdictChip verdict={r.data.verdict} score={r.data.score} />}
              </span>
              <span style={{ display: 'flex', gap: 6 }}>
                <Link className="chip" to={reportLink(r.gamertag)} title={t('integrity.group.report')}
                  aria-label={`${t('integrity.group.report')}: ${r.gamertag}`}>
                  <Eye size={14} strokeWidth={1.75} aria-hidden="true" />
                </Link>
                <button type="button" className="chip" aria-pressed={has(r.gamertag)}
                  title={has(r.gamertag) ? t('integrity.watch.unsave') : t('integrity.watch.save')}
                  aria-label={`${has(r.gamertag) ? t('integrity.watch.unsave') : t('integrity.watch.save')}: ${r.gamertag}`}
                  onClick={() => (has(r.gamertag) ? watchlist.remove(r.gamertag) : watchlist.add(r.gamertag, r.data))}>
                  {has(r.gamertag) ? <BookmarkCheck size={14} strokeWidth={1.75} aria-hidden="true" />
                    : <BookmarkPlus size={14} strokeWidth={1.75} aria-hidden="true" />}
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      {finished && (
        <p style={{ marginTop: 12, fontSize: 14 }}>
          {t('integrity.group.summary', {
            clean: count('CLEAN'), review: count('REVIEW'), suspicious: count('SUSPICIOUS'), nodata: count('NO_DATA'),
          })}
          {count('SUSPICIOUS') > 0 && (
            <strong style={{ display: 'block', marginTop: 4, color: VERDICT_COLOR.SUSPICIOUS }}>
              {t('integrity.group.alert', { count: count('SUSPICIOUS') })}
            </strong>
          )}
        </p>
      )}
    </Card>
  )
}

/** Lista personal de gamertags que quieres tener a la vista. Solo existe en este navegador. */
export function Watchlist() {
  const { t } = useI18n()
  const { list, persistent } = useWatchlist()
  const [text, setText] = useState('')
  const [problem, setProblem] = useState(null)
  const [progress, setProgress] = useState(null)
  const running = useRef(null)

  useEffect(() => () => running.current?.abort(), [])

  const add = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    const result = watchlist.add(text)
    if (result === 'added') {
      setText('')
      setProblem(null)
    } else {
      setProblem(result)
    }
  }

  const checkAll = () => {
    const tags = list.map((entry) => entry.gamertag)
    if (tags.length === 0) return
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller
    let done = 0
    const advance = () => {
      done += 1
      setProgress(done >= tags.length ? null : { done, total: tags.length })
    }
    setProgress({ done: 0, total: tags.length })
    checkSequentially(tags, controller.signal, {
      onDone: (g, data) => {
        watchlist.update(g, data)
        advance()
      },
      onError: advance,
    })
  }

  return (
    <Card eyebrow={t('integrity.watch.eyebrow')} title={t('integrity.watch.title')} icon={ListChecks}>
      <form className="finder" role="search" onSubmit={add}>
        <input
          className="finder__input"
          value={text}
          maxLength={16}
          autoComplete="off"
          onChange={(e) => { setText(e.target.value); setProblem(null) }}
          placeholder={t('integrity.watch.placeholder')}
          aria-label={t('integrity.watch.placeholder')}
          aria-invalid={problem === 'invalid'}
        />
        <button type="submit" className="finder__btn" aria-label={t('integrity.watch.add')} title={t('integrity.watch.add')}>
          <BookmarkPlus size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </form>
      {problem && (
        <p className="loss" role="status" style={{ marginTop: 8, fontSize: 13 }}>
          {t(`integrity.watch.problem.${problem}`, { max: WATCHLIST_MAX })}
        </p>
      )}
      <p className="faint" style={{ marginTop: 10, fontSize: 13 }}>{t('integrity.watch.hint')}</p>
      {!persistent && <p className="loss" style={{ fontSize: 13 }}>{t('integrity.watch.noStorage')}</p>}

      {list.length === 0 ? (
        <div style={{ marginTop: 14 }}>
          <Empty title={t('integrity.watch.empty')}>{t('integrity.watch.emptyHint')}</Empty>
        </div>
      ) : (
        <>
          <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={checkAll} disabled={progress != null}>
              <RefreshCw size={16} strokeWidth={1.75} aria-hidden="true" />
              {progress ? t('integrity.watch.checking', progress) : t('integrity.watch.checkAll')}
            </button>
          </div>
          <div className="rows" style={{ marginTop: 6 }}>
            {list.map((entry) => (
              <div key={entry.gamertag} className="row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto auto', gap: 10, alignItems: 'center' }}>
                <span className="row__name" style={{ overflowWrap: 'anywhere' }}>{entry.gamertag}</span>
                <span style={{ display: 'grid', justifyItems: 'end', gap: 2, fontSize: 13 }}>
                  {entry.verdict
                    ? <VerdictChip verdict={entry.verdict} score={entry.score} />
                    : <span className="faint">{t('integrity.watch.neverChecked')}</span>}
                  {entry.checkedAt && (
                    <span className="faint" style={{ fontSize: 12 }}>
                      {t('integrity.watch.checkedAt', { date: new Date(entry.checkedAt).toLocaleDateString() })}
                    </span>
                  )}
                </span>
                <span style={{ display: 'flex', gap: 6 }}>
                  <Link className="chip" to={reportLink(entry.gamertag)} title={t('integrity.group.report')}
                    aria-label={`${t('integrity.group.report')}: ${entry.gamertag}`}>
                    <Eye size={14} strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                  <button type="button" className="chip" title={t('integrity.watch.remove')}
                    aria-label={`${t('integrity.watch.remove')}: ${entry.gamertag}`}
                    onClick={() => watchlist.remove(entry.gamertag)}>
                    <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  )
}
