import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRightLeft, Ban, CheckCheck, ChevronsUp, FlaskConical, Flag, Hammer, ListFilter, LogOut, Medal,
  Maximize2, Recycle, Search, ShieldAlert, Skull, Trophy, Unlock, UserPlus, Wrench, X, Zap, ZoomIn, ZoomOut,
} from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { signalDetail } from '../integrityDetail.js'
import { Card, Empty } from '../../components/ui.jsx'
import GameIcon from './GameIcon.jsx'
import { useElementWidth } from './useElementWidth.js'
import {
  EVENT_GROUPS, EVENT_KINDS, EVENT_PRESETS, EVENT_SHAPES, NEUTRAL_COLOR, countByKind, filterEvents, formatClock,
  clampWindow, iconKindOf, imageOf, nameOf, sameSet, signalColor, signalEvent, staggerOffsets, windowTicks, zoomWindow,
} from './matchModel.js'

const ICONS = {
  SIGNAL: ShieldAlert,
  POWER_CAST: Zap,
  POWER_UNLOCKED: Unlock,
  TECH_RESEARCHED: FlaskConical,
  TECH_LEVEL: ChevronsUp,
  UNIT_TRAINED: UserPlus,
  UNIT_PROMOTED: Medal,
  UNIT_DEATH: Skull,
  BUILDING_DEATH: Skull,
  UNIT_CONTROL: ArrowRightLeft,
  BUILDING_STARTED: Hammer,
  BUILDING_DONE: CheckCheck,
  BUILDING_UPGRADED: Wrench,
  BUILDING_RECYCLED: Recycle,
  POINT_CAPTURED: Flag,
  PLAYER_LEFT: LogOut,
  PLAYER_ELIMINATED: Ban,
  MATCH_END: Trophy,
}

const GROUP_ORDER = ['signal', 'power', 'tech', 'unit', 'combat', 'build', 'map', 'match']
const PAGE = 80

/**
 * Línea de tiempo de la partida: filtros por tipo, jugador, texto y tramo de tiempo; carriles por jugador y lista.
 * `initial` (opcional) deja los filtros ya puestos al abrirla, p. ej. desde una celda de la matriz o una señal:
 * { kinds, players, query, range: [desde, hasta] en segundos, around: segundo central, signal: clave de una señal }.
 * Para cambiarlos desde fuera, quien la usa la vuelve a montar con otra `key`.
 */
export default function MatchEvents({ detail, view, initial = null }) {
  const { t } = useI18n()
  const [kinds, setKinds] = useState(() => new Set(initial?.kinds ?? EVENT_PRESETS.key))
  const [selected, setSelected] = useState(() => (initial?.players ? new Set(initial.players) : null)) // null = todos
  const [query, setQuery] = useState(initial?.query ?? '')
  const [range, setRange] = useState(() =>
    initial?.range ?? (initial?.around != null ? [Math.max(0, initial.around - 30), initial.around + 30] : null))
  const [limit, setLimit] = useState(PAGE)
  const anchor = useRef(null)
  const jumped = Boolean(initial)
  useEffect(() => {
    if (jumped) anchor.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [jumped])

  const counts = useMemo(() => countByKind(detail), [detail])
  // Jugadores que pueden aparecer: los de la partida y, si hay eventos suyos, los neutrales del mapa.
  const neutrals = useMemo(() => {
    const humans = new Set(view.players.map((p) => p.index))
    return [...new Set(detail.events.map((e) => e.player).filter((i) => i != null && !humans.has(i)))].sort((a, b) => a - b)
  }, [detail, view])
  const everyone = useMemo(() => [...view.players.map((p) => p.index), ...neutrals], [view, neutrals])
  const chosen = selected ?? new Set(everyone)

  const events = useMemo(
    () => filterEvents(detail, { kinds, players: selected, query, range }),
    [detail, kinds, selected, query, range],
  )

  // Eventos del juego a los que apunta una señal (p. ej. el lanzamiento que fue demasiado rápido).
  const flagged = useMemo(() => {
    const out = new Set()
    for (const mark of detail.events) {
      if (mark.kind !== 'SIGNAL') continue
      const hit = signalEvent(detail, { detector: mark.detector, t: mark.t })
      if (hit) out.add(hit)
    }
    return out
  }, [detail])

  const labelOf = (index) => view.playerByIndex.get(index)?.alias ?? t('matchDetail.neutral')
  const colorOf = (index) => view.playerByIndex.get(index)?.color ?? NEUTRAL_COLOR

  const changeKinds = (next) => {
    setKinds(next)
    setLimit(PAGE)
  }
  const toggleKind = (kind) => {
    const next = new Set(kinds)
    if (next.has(kind)) next.delete(kind)
    else next.add(kind)
    changeKinds(next)
  }
  const choosePlayers = (indexes) => {
    setSelected(indexes.length === everyone.length ? null : new Set(indexes))
    setLimit(PAGE)
  }
  const togglePlayer = (index) => {
    const next = new Set(chosen)
    if (next.has(index)) next.delete(index)
    else next.add(index)
    choosePlayers([...next])
  }
  const yourTeam = view.players.filter((p) => p.yours).map((p) => p.index)
  const rivalTeam = view.players.filter((p) => !p.yours).map((p) => p.index)
  const isDefault = selected == null && query === '' && range == null && sameSet(kinds, new Set(EVENT_PRESETS.key))

  if (detail.events.length === 0) return null

  return (
    <div ref={anchor} className="md-anchor">
    <Card eyebrow={t('matchDetail.events.eyebrow')} title={t('matchDetail.events.title')} icon={ListFilter}>
      <div className="md-filters">
        <div className="md-filters__row" role="group" aria-label={t('matchDetail.events.presets')}>
          <span className="eyebrow">{t('matchDetail.events.show')}</span>
          <div className="chips">
            {Object.entries(EVENT_PRESETS).map(([key, list]) => (
              <button key={key} type="button" className="chip" aria-pressed={sameSet(kinds, new Set(list))} onClick={() => changeKinds(new Set(list))}>
                {t(`matchDetail.preset.${key}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="md-filters__row" role="group" aria-label={t('matchDetail.events.kinds')}>
          <span className="eyebrow">{t('matchDetail.events.kinds')}</span>
          <div className="md-kinds">
            {GROUP_ORDER.map((group) => {
              const list = EVENT_KINDS.filter((k) => EVENT_GROUPS[k] === group && counts[k])
              if (list.length === 0) return null
              return (
                <div className="chips" key={group}>
                  {list.map((kind) => {
                    const Icon = ICONS[kind]
                    return (
                      <button key={kind} type="button" className="chip" aria-pressed={kinds.has(kind)} onClick={() => toggleKind(kind)}>
                        <Icon size={14} strokeWidth={1.6} aria-hidden="true" />
                        {t(`matchDetail.kind.${kind}`)}
                        <span className="faint">{counts[kind]}</span>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>

        <div className="md-filters__row" role="group" aria-label={t('matchDetail.events.players')}>
          <span className="eyebrow">{t('matchDetail.events.players')}</span>
          <div className="chips">
            {view.hasYou && (
              <>
                <button type="button" className="chip" aria-pressed={selected == null} onClick={() => choosePlayers(everyone)}>
                  {t('matchDetail.events.everyone')}
                </button>
                <button type="button" className="chip" aria-pressed={selected != null && sameSet(chosen, new Set(yourTeam))} onClick={() => choosePlayers(yourTeam)}>
                  {t('matchDetail.yourTeam')}
                </button>
                <button type="button" className="chip" aria-pressed={selected != null && sameSet(chosen, new Set(rivalTeam))} onClick={() => choosePlayers(rivalTeam)}>
                  {t('matchDetail.rivalTeam')}
                </button>
              </>
            )}
            {view.teams.flatMap((team) => team.players).map((p) => (
              <button key={p.index} type="button" className="chip" aria-pressed={chosen.has(p.index)} onClick={() => togglePlayer(p.index)}>
                <i className="md-key" style={{ background: p.color }} aria-hidden="true" />
                {p.alias}
              </button>
            ))}
            {neutrals.length > 0 && (
              <button type="button" className="chip" aria-pressed={neutrals.some((i) => chosen.has(i))} onClick={() => {
                const anyOn = neutrals.some((i) => chosen.has(i))
                choosePlayers(anyOn ? [...chosen].filter((i) => !neutrals.includes(i)) : [...chosen, ...neutrals])
              }}>
                <i className="md-key" style={{ background: NEUTRAL_COLOR }} aria-hidden="true" />
                {t('matchDetail.neutral')}
              </button>
            )}
          </div>
        </div>

        <div className="md-filters__row md-filters__row--search">
          <label className="md-search">
            <Search size={16} strokeWidth={1.6} aria-hidden="true" />
            <input
              type="search"
              value={query}
              placeholder={t('matchDetail.events.search')}
              aria-label={t('matchDetail.events.search')}
              onChange={(e) => { setQuery(e.target.value); setLimit(PAGE) }}
            />
            {query && (
              <button type="button" aria-label={t('matchDetail.events.clearSearch')} onClick={() => setQuery('')}>
                <X size={14} strokeWidth={1.8} aria-hidden="true" />
              </button>
            )}
          </label>
          {range && (
            <button type="button" className="chip md-range" onClick={() => { setRange(null); setLimit(PAGE) }}
              aria-label={t('matchDetail.events.clearRange')}>
              {t('matchDetail.events.range', { from: formatClock(range[0]), to: formatClock(range[1]) })}
              <X size={13} strokeWidth={1.8} aria-hidden="true" />
            </button>
          )}
          <span className="muted md-count" aria-live="polite">
            {t('matchDetail.events.count', { shown: events.length, total: detail.events.length })}
          </span>
          {!isDefault && (
            <button type="button" className="btn md-reset" onClick={() => { changeKinds(new Set(EVENT_PRESETS.key)); setSelected(null); setQuery(''); setRange(null) }}>
              {t('matchDetail.events.reset')}
            </button>
          )}
        </div>
      </div>

      {events.length === 0 ? (
        <Empty center title={t('matchDetail.events.emptyTitle')}>{t('matchDetail.events.emptyBody')}</Empty>
      ) : (
        <>
          <Swimlanes detail={detail} view={view} events={events} neutrals={neutrals} labelOf={labelOf} colorOf={colorOf} range={range} />
          <EventList detail={detail} view={view} events={events.slice(0, limit)} labelOf={labelOf} colorOf={colorOf} flagged={flagged} />
          {events.length > limit && (
            <button type="button" className="btn md-more" onClick={() => setLimit((n) => n + PAGE)}>
              {t('matchDetail.events.more', { n: Math.min(PAGE, events.length - limit) })}
            </button>
          )}
        </>
      )}
    </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------- texto de cada evento

function useDescribe(detail, view, labelOf) {
  const { t } = useI18n()
  return (e) => {
    const name = nameOf(detail, e.id)
    switch (e.kind) {
      case 'SIGNAL':
        return `${t(`integrity.det.${e.detector}`)} · ${signalDetail(t, e.text)}`
      case 'POWER_UNLOCKED':
        return e.n != null ? `${name} · ${t('matchDetail.ev.cost', { n: e.n })}` : name
      case 'TECH_LEVEL':
        return t('matchDetail.ev.techLevel', { n: e.n })
      case 'UNIT_DEATH':
      case 'BUILDING_DEATH': {
        const by = (e.by ?? []).slice(0, 3).map(labelOf)
        const extra = (e.by?.length ?? 0) - by.length
        if (by.length === 0) return name
        return t('matchDetail.ev.killedBy', { name, by: by.join(', ') + (extra > 0 ? ` +${extra}` : '') })
      }
      case 'UNIT_CONTROL':
        return e.target != null ? t('matchDetail.ev.control', { name, from: labelOf(e.target) }) : name
      case 'POINT_CAPTURED': {
        const team = view.teams.find((x) => x.teamId === e.n)
        return team ? `${name} · ${t('matchDetail.ev.capturedBy', { team: team.label })}` : name
      }
      case 'BUILDING_RECYCLED':
        return e.n ? `${name} · ${t('matchDetail.ev.recycled', { n: e.n })}` : name
      case 'PLAYER_LEFT':
      case 'PLAYER_ELIMINATED':
      case 'MATCH_END':
        return ''
      default:
        return name
    }
  }
}

function EventList({ detail, view, events, labelOf, colorOf, flagged }) {
  const { t } = useI18n()
  const describe = useDescribe(detail, view, labelOf)
  return (
    <div className="table-wrap md-events">
      <table className="table">
        <thead>
          <tr>
            <th>{t('matchDetail.ev.time')}</th>
            <th>{t('matchDetail.col.player')}</th>
            <th>{t('matchDetail.ev.kind')}</th>
            <th>{t('matchDetail.ev.detail')}</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e, i) => {
            const Icon = ICONS[e.kind]
            const signal = e.kind === 'SIGNAL'
            const marked = flagged.has(e)
            return (
              <tr
                key={`${e.t}-${e.kind}-${e.player}-${e.id}-${i}`}
                className={signal ? `md-ev--signal md-ev--sev${e.severity >= 3 ? 3 : 2}` : marked ? 'md-ev--marked' : undefined}
              >
                <td className="muted md-ev__time">{formatClock(e.t)}</td>
                <td className="md-ev__player">
                  {e.player != null ? (
                    <span className="md-player">
                      <i className="md-key" style={{ background: colorOf(e.player) }} aria-hidden="true" />
                      {labelOf(e.player)}
                    </span>
                  ) : <span className="faint">—</span>}
                </td>
                <td className="md-ev__kind">
                  <span className="md-kind">
                    <Icon size={15} strokeWidth={1.6} aria-hidden="true" />
                    {t(`matchDetail.kind.${e.kind}`)}
                  </span>
                </td>
                <td className="md-ev__detail">
                  {e.id && imageOf(detail, e.id) && (
                    <GameIcon detail={detail} id={e.id} kind={iconKindOf(e.kind)} size={24} />
                  )}
                  <span>{describe(e)}</span>
                  {marked && <span className="chip md-flagchip">{t('matchDetail.events.signalHere')}</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------- carriles

function Marker({ shape, x, y, color }) {
  const ring = { stroke: 'var(--bg-raised)', strokeWidth: 2 }
  switch (shape) {
    case 'circle': return <circle cx={x} cy={y} r={5} fill={color} {...ring} />
    case 'ring': return <circle cx={x} cy={y} r={4} fill="none" stroke={color} strokeWidth={2} />
    case 'dot': return <circle cx={x} cy={y} r={2.4} fill={color} opacity={0.85} />
    case 'diamond': return <polygon points={`${x},${y - 6} ${x + 6},${y} ${x},${y + 6} ${x - 6},${y}`} fill={color} {...ring} />
    case 'triangle': return <polygon points={`${x},${y - 5.5} ${x + 5.5},${y + 4.5} ${x - 5.5},${y + 4.5}`} fill={color} {...ring} />
    case 'square': return <rect x={x - 4} y={y - 4} width={8} height={8} rx={1.5} fill={color} {...ring} />
    case 'flag': return <path d={`M${x - 3},${y + 7} V${y - 7} L${x + 6},${y - 3.5} L${x - 3},${y} Z`} fill={color} {...ring} />
    case 'alert': return (
      <g>
        <polygon points={`${x},${y - 8} ${x + 8},${y + 6} ${x - 8},${y + 6}`} fill={color} {...ring} />
        <rect x={x - 0.9} y={y - 3} width={1.8} height={5} rx={0.6} fill="#0b0f0a" />
        <circle cx={x} cy={y + 3.6} r={1} fill="#0b0f0a" />
      </g>
    )
    default: return <rect x={x - 1.5} y={y - 9} width={3} height={18} rx={1} fill={color} />
  }
}

/** Ventanas de zoom: la mínima muestra 20 s de partida. */
const MIN_SPAN = 20
const ZOOM_STEP = 1.6

/**
 * Carriles por jugador con zoom tipo editor de video: Ctrl (o ⌘) + rueda acerca o aleja donde está el cursor, la
 * rueda con Shift o el gesto horizontal del trackpad desplaza, y se puede arrastrar el carril o la ventana de la
 * mini barra de abajo. En táctil: pellizcar para acercar y arrastrar con un dedo para moverse.
 * Los marcadores que caen casi en el mismo punto se separan en vertical para que no se tapen.
 */
function Swimlanes({ detail, view, events, neutrals, labelOf, colorOf, range }) {
  const { t } = useI18n()
  const describe = useDescribe(detail, view, labelOf)
  const [wrapRef, width] = useElementWidth()
  const plotRef = useRef(null)
  const miniRef = useRef(null)
  const [hover, setHover] = useState(null)

  const lanes = [...view.teams.flatMap((team) => team.players.map((p) => p.index))]
  if (neutrals.some((i) => events.some((e) => e.player === i))) lanes.push(...neutrals.filter((i) => events.some((e) => e.player === i)))
  const rowH = 30
  const margin = { top: 6, right: 16, bottom: 26, left: width < 560 ? 92 : 140 }
  const innerW = Math.max(60, width - margin.left - margin.right)
  const height = margin.top + lanes.length * rowH + margin.bottom
  const total = Math.max(detail.durationSeconds, ...events.map((e) => e.t), 1)
  const rowOf = new Map(lanes.map((index, i) => [index, i]))
  const maxLabel = width < 560 ? 10 : 17

  // La ventana visible se reinicia sola cuando cambia el tramo filtrado (o la partida): si hay tramo, se ajusta a él.
  const rangeKey = range ? `${range[0]}-${range[1]}` : 'all'
  const fitWindow = range ? clampWindow([range[0] - 5, range[1] + 5], total, MIN_SPAN) : [0, total]
  const [state, setState] = useState({ key: rangeKey, win: fitWindow })
  const win = state.key === rangeKey ? state.win : fitWindow
  const setWin = (next) => setState({ key: rangeKey, win: typeof next === 'function' ? next(win) : next })
  const [from, to] = win
  const span = to - from
  const zoom = total / span
  const xOf = (time) => margin.left + ((time - from) / span) * innerW
  const timeAt = (clientX) => {
    const rect = plotRef.current?.getBoundingClientRect()
    if (!rect) return from + span / 2
    const x = Math.min(Math.max(clientX - rect.left - margin.left, 0), innerW)
    return from + (x / innerW) * span
  }

  // La rueda se escucha a mano (passive: false) para poder frenar el zoom del navegador con Ctrl + rueda.
  const winRef = useRef(win)
  useLayoutEffect(() => {
    winRef.current = win
  })
  useEffect(() => {
    const el = plotRef.current
    if (!el) return undefined
    const onWheel = (event) => {
      const [f, tt] = winRef.current
      const s = tt - f
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault()
        const rect = el.getBoundingClientRect()
        const x = Math.min(Math.max(event.clientX - rect.left - margin.left, 0), innerW)
        const anchor = f + (x / innerW) * s
        const factor = Math.exp(Math.max(-0.6, Math.min(0.6, event.deltaY / 300)))
        setState({ key: rangeKey, win: zoomWindow([f, tt], factor, anchor, total, MIN_SPAN) })
      } else if ((event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) && s < total) {
        event.preventDefault()
        const delta = (event.shiftKey ? event.deltaY || event.deltaX : event.deltaX) / innerW * s
        setState({ key: rangeKey, win: clampWindow([f + delta, tt + delta], total, MIN_SPAN) })
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [innerW, margin.left, total, rangeKey])

  // Arrastrar para desplazar (ratón o un dedo) y pellizcar para acercar (dos dedos).
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const onPointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return
    pointers.current.set(event.pointerId, event.clientX)
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const xs = [...pointers.current.values()]
    gesture.current = xs.length >= 2
      ? { type: 'pinch', dist: Math.abs(xs[0] - xs[1]), win, anchor: timeAt((xs[0] + xs[1]) / 2) }
      : { type: 'pan', x: event.clientX, win, moved: false }
  }
  const onPointerMove = (event) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return
    pointers.current.set(event.pointerId, event.clientX)
    const g = gesture.current
    if (g.type === 'pan') {
      const dx = event.clientX - g.x
      if (Math.abs(dx) > 3) g.moved = true
      if (g.moved && zoom > 1) {
        setHover(null)
        const shift = (-dx / innerW) * (g.win[1] - g.win[0])
        setWin(clampWindow([g.win[0] + shift, g.win[1] + shift], total, MIN_SPAN))
      }
    } else {
      const xs = [...pointers.current.values()]
      const dist = Math.max(10, Math.abs(xs[0] - xs[1]))
      setWin(zoomWindow(g.win, g.dist / dist, g.anchor, total, MIN_SPAN))
    }
  }
  const onPointerUp = (event) => {
    pointers.current.delete(event.pointerId)
    gesture.current = pointers.current.size ? { type: 'pan', x: [...pointers.current.values()][0], win, moved: false } : null
  }

  const zoomBy = (factor) => setWin(zoomWindow(win, factor, from + span / 2, total, MIN_SPAN))
  const onKeyDown = (event) => {
    if (event.key === '+' || event.key === '=') zoomBy(1 / ZOOM_STEP)
    else if (event.key === '-' || event.key === '_') zoomBy(ZOOM_STEP)
    else if (event.key === '0') setWin([0, total])
    else if (event.key === 'ArrowLeft') setWin(clampWindow([from - span * 0.2, to - span * 0.2], total, MIN_SPAN))
    else if (event.key === 'ArrowRight') setWin(clampWindow([from + span * 0.2, to + span * 0.2], total, MIN_SPAN))
    else return
    event.preventDefault()
  }

  // Mini barra (toda la partida): arrastrar la ventana la mueve; un clic fuera la centra ahí.
  const miniDrag = useRef(null)
  const miniTime = (clientX) => {
    const rect = miniRef.current.getBoundingClientRect()
    return (Math.min(Math.max(clientX - rect.left, 0), rect.width) / rect.width) * total
  }
  const onMiniDown = (event) => {
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const at = miniTime(event.clientX)
    if (at < from || at > to) {
      const centered = clampWindow([at - span / 2, at + span / 2], total, MIN_SPAN)
      setWin(centered)
      miniDrag.current = { at, win: centered }
    } else {
      miniDrag.current = { at, win }
    }
  }
  const onMiniMove = (event) => {
    if (!miniDrag.current) return
    const d = miniTime(event.clientX) - miniDrag.current.at
    setWin(clampWindow([miniDrag.current.win[0] + d, miniDrag.current.win[1] + d], total, MIN_SPAN))
  }

  const visible = events.filter((e) => e.player != null && rowOf.has(e.player) && e.t >= from - span * 0.01 && e.t <= to + span * 0.01)
  const offsets = staggerOffsets(visible.map((e) => ({ lane: rowOf.get(e.player), x: xOf(e.t) })))
  const ticks = windowTicks(from, to, Math.floor(innerW / 70))
  const plotBottom = margin.top + lanes.length * rowH
  const clipId = `lanes-clip-${detail.matchId ?? 'm'}`
  const inWindow = (time) => time >= from && time <= to

  return (
    <div className="md-lanes" ref={wrapRef}>
      <div className="md-zoom" role="toolbar" aria-label={t('matchDetail.zoom.label')}>
        <button type="button" className="md-zoom__btn" onClick={() => zoomBy(ZOOM_STEP)} disabled={zoom <= 1.001}
          aria-label={t('matchDetail.zoom.out')} title={t('matchDetail.zoom.out')}><ZoomOut size={15} strokeWidth={1.8} aria-hidden="true" /></button>
        <input type="range" className="md-zoom__slider" min={0} max={100} step={1}
          value={Math.round((Math.log(zoom) / Math.log(Math.max(1.0001, total / MIN_SPAN))) * 100)}
          onChange={(e) => {
            const target = Math.exp((Number(e.target.value) / 100) * Math.log(Math.max(1.0001, total / MIN_SPAN)))
            setWin(zoomWindow(win, zoom / target, from + span / 2, total, MIN_SPAN))
          }}
          aria-label={t('matchDetail.zoom.level')} />
        <button type="button" className="md-zoom__btn" onClick={() => zoomBy(1 / ZOOM_STEP)} disabled={span <= MIN_SPAN + 0.5}
          aria-label={t('matchDetail.zoom.in')} title={t('matchDetail.zoom.in')}><ZoomIn size={15} strokeWidth={1.8} aria-hidden="true" /></button>
        <span className="md-zoom__level">×{zoom < 10 ? zoom.toFixed(1) : Math.round(zoom)}</span>
        <span className="md-zoom__window">{formatClock(from)} – {formatClock(to)}</span>
        {zoom > 1.001 && (
          <button type="button" className="chip" onClick={() => setWin([0, total])}>
            <Maximize2 size={13} strokeWidth={1.8} aria-hidden="true" />{t('matchDetail.zoom.fit')}
          </button>
        )}
        <span className="md-zoom__hint">{t('matchDetail.zoom.hint')}</span>
      </div>

      <div
        ref={plotRef}
        className={`md-lanes__plot ${zoom > 1.001 ? 'is-zoomed' : ''}`}
        tabIndex={0}
        role="group"
        aria-label={t('matchDetail.zoom.plotLabel')}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => setWin(zoomWindow(win, 1 / (ZOOM_STEP * ZOOM_STEP), timeAt(e.clientX), total, MIN_SPAN))}
      >
        <svg width={width} height={height} role="img" aria-label={t('matchDetail.events.lanesLabel')}>
          <defs>
            <clipPath id={clipId}><rect x={margin.left - 12} y={0} width={innerW + 24} height={height} /></clipPath>
          </defs>
          {lanes.map((index, i) => {
            const cy = margin.top + i * rowH + rowH / 2
            const label = labelOf(index)
            return (
              <g key={index}>
                <line className="md-chart__grid" x1={margin.left} x2={margin.left + innerW} y1={cy + rowH / 2} y2={cy + rowH / 2} />
                <circle cx={10} cy={cy} r={4} fill={colorOf(index)} />
                <text className="md-lanes__label" x={22} y={cy} dominantBaseline="middle">
                  {label.length > maxLabel ? `${label.slice(0, maxLabel - 1)}…` : label}
                </text>
              </g>
            )
          })}
          {ticks.map((time) => (
            <g key={time}>
              <line className="md-lanes__tick" x1={xOf(time)} x2={xOf(time)} y1={margin.top} y2={plotBottom} />
              <text className="md-chart__tick" x={xOf(time)} y={height - 8} textAnchor="middle">{formatClock(time)}</text>
            </g>
          ))}
          <g clipPath={`url(#${clipId})`}>
            {events.filter((e) => e.kind === 'MATCH_END' && inWindow(e.t)).map((e) => (
              <line key="end" className="md-lanes__end" x1={xOf(e.t)} x2={xOf(e.t)} y1={margin.top} y2={plotBottom} />
            ))}
            {events.filter((e) => e.kind === 'SIGNAL' && inWindow(e.t)).map((e, i) => (
              <line key={`signal-${i}`} className="md-lanes__signal" stroke={signalColor(e.severity)} x1={xOf(e.t)} x2={xOf(e.t)}
                y1={margin.top} y2={plotBottom} />
            ))}
            {visible.map((e, i) => {
              const cy = margin.top + rowOf.get(e.player) * rowH + rowH / 2 + offsets[i]
              const cx = xOf(e.t)
              return (
                <g key={`${e.t}-${e.kind}-${e.player}-${i}`}>
                  <Marker shape={EVENT_SHAPES[e.kind]} x={cx} y={cy} color={e.kind === 'SIGNAL' ? signalColor(e.severity) : colorOf(e.player)} />
                  <circle cx={cx} cy={cy} r={zoom > 3 ? 9 : 6} fill="transparent"
                    onPointerEnter={() => !gesture.current?.moved && setHover({ e, cx, cy: cy + (plotRef.current?.offsetTop ?? 0) })}
                    onPointerLeave={() => setHover(null)} />
                </g>
              )
            })}
          </g>
        </svg>
      </div>

      <div className="md-mini" style={{ marginLeft: margin.left, marginRight: margin.right }}>
        <div ref={miniRef} className="md-mini__track" onPointerDown={onMiniDown} onPointerMove={onMiniMove}
          onPointerUp={() => { miniDrag.current = null }} onPointerCancel={() => { miniDrag.current = null }}
          role="slider" tabIndex={-1} aria-label={t('matchDetail.zoom.mini')} aria-valuemin={0} aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(from)} aria-valuetext={`${formatClock(from)} – ${formatClock(to)}`}>
          {events.filter((e) => e.player != null).map((e, i) => (
            <span key={i} className="md-mini__tick" style={{ left: `${(e.t / total) * 100}%`, background: e.kind === 'SIGNAL' ? signalColor(e.severity) : colorOf(e.player) }} />
          ))}
          <span className="md-mini__window" style={{ left: `${(from / total) * 100}%`, width: `${(span / total) * 100}%` }} />
        </div>
      </div>

      {hover && (
        <div
          className="md-tip"
          style={{
            left: hover.cx,
            top: hover.cy - 12,
            transform: `translate(${hover.cx > width * 0.7 ? 'calc(-100% - 8px)' : '8px'}, -100%)`,
          }}
        >
          <span className="md-tip__time">{formatClock(hover.e.t)} · {labelOf(hover.e.player)}</span>
          <span className="md-tip__row">
            {hover.e.id && imageOf(detail, hover.e.id) && (
              <GameIcon detail={detail} id={hover.e.id} kind={iconKindOf(hover.e.kind)} size={32} />
            )}
            <strong>{t(`matchDetail.kind.${hover.e.kind}`)}</strong>
          </span>
          {describe(hover.e) && <span className="md-tip__row"><span>{describe(hover.e)}</span></span>}
        </div>
      )}
      <ul className="md-shapes" aria-hidden="true">
        {['circle', 'ring', 'diamond', 'dot', 'square', 'triangle', 'flag', 'bar', ...(events.some((e) => e.kind === 'SIGNAL') ? ['alert'] : [])].map((shape) => (
          <li key={shape}>
            <svg width="16" height="16" viewBox="-8 -8 16 16"><Marker shape={shape} x={0} y={0} color="#919c95" /></svg>
            {t(`matchDetail.shape.${shape}`)}
          </li>
        ))}
      </ul>
    </div>
  )
}
