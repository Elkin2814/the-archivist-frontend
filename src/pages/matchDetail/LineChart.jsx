import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { formatClock, formatCompact, niceScale, timeTicks } from './matchModel.js'
import { useElementWidth } from './useElementWidth.js'

/** Índice del punto cuyo tiempo está más cerca de t (búsqueda binaria; times viene ordenado). */
function nearestIndex(times, t) {
  let lo = 0
  let hi = times.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (times[mid] < t) lo = mid + 1
    else hi = mid
  }
  if (lo > 0 && Math.abs(times[lo - 1] - t) <= Math.abs(times[lo] - t)) return lo - 1
  return lo
}

const round1 = (n) => Math.round(n * 10) / 10

/**
 * Gráfica de líneas con cursor, descripción emergente, leyenda (clic para ocultar, pasar el ratón para resaltar)
 * y tabla de datos. series: [{ id, label, color, values, strong? }] alineadas con times (segundos).
 * scale: { max, ticks } opcional, para que varias gráficas compartan el mismo eje vertical.
 * endLabel: 'value' | 'name' | null — texto al final de cada línea.
 */
export default function LineChart({ times, series, scale, height = 250, endLabel = null, format = formatCompact, ariaLabel }) {
  const { t } = useI18n()
  const [wrapRef, width] = useElementWidth()
  const [hidden, setHidden] = useState(() => new Set())
  const [spotlight, setSpotlight] = useState(null)
  const [cursor, setCursor] = useState(null)
  const [tableOpen, setTableOpen] = useState(false)

  const margin = { top: 12, right: endLabel === 'name' ? 104 : endLabel === 'value' ? 56 : 16, bottom: 28, left: 48 }
  const innerW = Math.max(40, width - margin.left - margin.right)
  const innerH = height - margin.top - margin.bottom
  const duration = times.length ? times[times.length - 1] : 0
  const xMax = Math.max(duration, 1)

  const visible = useMemo(() => series.filter((s) => s.values && !hidden.has(s.id)), [series, hidden])
  const axis = useMemo(() => {
    if (scale) return scale
    let max = 0
    for (const s of visible) for (const v of s.values) if (v > max) max = v
    return niceScale(max)
  }, [scale, visible])

  const xOf = (time) => margin.left + (time / xMax) * innerW
  const yOf = (value) => margin.top + innerH - (Math.min(value, axis.max) / axis.max) * innerH

  if (times.length < 2) return <div className="md-chart__empty">{t('matchDetail.chart.noData')}</div>

  const toggle = (id) =>
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const pointerTime = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return ((event.clientX - rect.left - margin.left) / innerW) * xMax
  }
  const onKeyDown = (event) => {
    const last = times.length - 1
    const base = cursor ?? last
    const moves = { ArrowLeft: base - 1, ArrowRight: base + 1, Home: 0, End: last }
    if (event.key === 'Escape') return setCursor(null)
    if (!(event.key in moves)) return undefined
    event.preventDefault()
    return setCursor(Math.max(0, Math.min(last, moves[event.key])))
  }

  // Etiquetas al final de cada línea: se separan hacia abajo lo justo para que no se pisen.
  let ends = []
  if (endLabel) {
    ends = visible
      .map((s) => ({ s, y: yOf(s.values[s.values.length - 1]) }))
      .sort((a, b) => a.y - b.y)
    for (let i = 1; i < ends.length; i += 1) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 13)
  }

  const cursorTime = cursor == null ? null : times[cursor]
  const rows = cursor == null
    ? []
    : visible.map((s) => ({ s, value: s.values[cursor] })).sort((a, b) => b.value - a.value)
  const tipRight = cursorTime != null && xOf(cursorTime) > width * 0.55

  const tableRows = []
  if (tableOpen) {
    let next = 0
    times.forEach((time, i) => {
      if (time >= next || i === times.length - 1) {
        tableRows.push(i)
        next = time + 60
      }
    })
  }

  return (
    <div className="md-chart">
      <div className="md-chart__wrap" ref={wrapRef} style={{ height }}>
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          onPointerMove={(e) => setCursor(nearestIndex(times, Math.max(0, Math.min(xMax, pointerTime(e)))))}
          onPointerLeave={() => setCursor(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setCursor(null)}
        >
          {axis.ticks.map((tick) => (
            <g key={`y${tick}`}>
              <line className="md-chart__grid" x1={margin.left} x2={margin.left + innerW} y1={yOf(tick)} y2={yOf(tick)} />
              <text className="md-chart__tick" x={margin.left - 8} y={yOf(tick)} textAnchor="end" dominantBaseline="middle">
                {format(tick)}
              </text>
            </g>
          ))}
          {timeTicks(xMax, Math.floor(innerW / 64)).map((tick) => (
            <text key={`x${tick}`} className="md-chart__tick" x={xOf(tick)} y={height - 8} textAnchor="middle">
              {formatClock(tick)}
            </text>
          ))}

          {visible.map((s) => {
            const dim = spotlight != null && spotlight !== s.id
            const path = s.values.map((v, i) => `${i === 0 ? 'M' : 'L'}${round1(xOf(times[i]))},${round1(yOf(v))}`).join('')
            return (
              <path
                key={s.id}
                d={path}
                fill="none"
                stroke={s.color}
                strokeWidth={s.strong || spotlight === s.id ? 2.6 : 2}
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity={dim ? 0.18 : 1}
              />
            )
          })}

          {visible.map((s) => {
            const dim = spotlight != null && spotlight !== s.id
            return (
              <circle
                key={`end${s.id}`}
                className="md-chart__dot"
                cx={xOf(duration)}
                cy={yOf(s.values[s.values.length - 1])}
                r={4}
                fill={s.color}
                opacity={dim ? 0.18 : 1}
              />
            )
          })}

          {ends.map(({ s, y }) => (
            <text key={`label${s.id}`} className="md-chart__end" x={xOf(duration) + 10} y={y} dominantBaseline="middle">
              {endLabel === 'name' ? shorten(s.short ?? s.label, 13) : format(s.values[s.values.length - 1])}
            </text>
          ))}

          {cursorTime != null && (
            <g pointerEvents="none">
              <line className="md-chart__cross" x1={xOf(cursorTime)} x2={xOf(cursorTime)} y1={margin.top} y2={margin.top + innerH} />
              {visible.map((s) => (
                <circle key={`c${s.id}`} className="md-chart__dot" cx={xOf(cursorTime)} cy={yOf(s.values[cursor])} r={4} fill={s.color} />
              ))}
            </g>
          )}
        </svg>

        {cursorTime != null && (
          <div
            className="md-tip"
            style={{
              left: xOf(cursorTime),
              top: margin.top,
              transform: tipRight ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
            }}
          >
            <span className="md-tip__time">{formatClock(cursorTime)}</span>
            {rows.map(({ s, value }) => (
              <span className="md-tip__row" key={s.id}>
                <i className="md-key" style={{ background: s.color }} aria-hidden="true" />
                <strong>{format(value)}</strong>
                <span>{s.label}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {cursorTime != null && `${formatClock(cursorTime)}: ${rows.map(({ s, value }) => `${s.label} ${format(value)}`).join(', ')}`}
      </p>

      {series.length > 1 && (
        <div className="md-legend" role="group" aria-label={t('matchDetail.chart.legend')}>
          {series.map((s) => (
            <button
              key={s.id}
              type="button"
              className="md-legend__item"
              aria-pressed={!hidden.has(s.id)}
              title={t('matchDetail.chart.legendHint')}
              onClick={() => toggle(s.id)}
              onPointerEnter={() => setSpotlight(s.id)}
              onPointerLeave={() => setSpotlight(null)}
              onFocus={() => setSpotlight(s.id)}
              onBlur={() => setSpotlight(null)}
            >
              <i className="md-key" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
            </button>
          ))}
        </div>
      )}

      <details className="md-table" onToggle={(e) => setTableOpen(e.currentTarget.open)}>
        <summary>{t('matchDetail.chart.table')}</summary>
        {tableOpen && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('matchDetail.chart.time')}</th>
                  {series.map((s) => <th key={s.id}>{s.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((i) => (
                  <tr key={i}>
                    <td className="muted">{formatClock(times[i])}</td>
                    {series.map((s) => <td key={s.id}>{s.values ? format(s.values[i]) : '—'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  )
}

function shorten(text, max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}
