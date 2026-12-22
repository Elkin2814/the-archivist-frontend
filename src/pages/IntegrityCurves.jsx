import { useState } from 'react'
import { Activity } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { Card, Empty } from '../components/ui.jsx'
import { useElementWidth } from './matchDetail/useElementWidth.js'
import './integrityCurves.css'

const METRICS = ['total_supply', 'total_energy', 'command_xp', 'supply', 'energy', 'population', 'units_trained']

/**
 * Curvas de «Juego limpio»: una sola línea (este jugador) sobre una franja gris con lo normal de su líder. Arriba va el
 * valor del minuto elegido, como en Google Finanzas: al pasar el cursor (o con las flechas) cambia el número y su
 * comparación con lo típico; sin tocar nada muestra el último minuto con datos.
 */
export default function Curves({ curves, leader }) {
  const { t } = useI18n()
  const [metric, setMetric] = useState(METRICS[0])
  const curve = curves.find((c) => c.metric === metric) ?? curves[0]
  return (
    <Card eyebrow={leader ? leader.alias ?? leader.name : ''} title={t('integrity.curveTitle')} icon={Activity}>
      <div className="ic-metrics">
        {METRICS.map((m) => (
          <button key={m} type="button" className="chip" aria-pressed={m === metric}
            onClick={() => setMetric(m)}>{t(`integrity.metric.${m}`)}</button>
        ))}
      </div>
      <CurveChart key={curve.metric} metric={curve.metric} points={curve.points} />
      <p className="faint ic-hint">{t('integrity.curveHint')}</p>
    </Card>
  )
}

// ------------------------------------------------------------------------------------------------------ geometría

/** Escala "bonita": como máximo 4 divisiones, con pasos 1, 2, 2.5, 3, 4, 5 o 10 por potencia de diez. */
function niceScale(max) {
  const m = Math.max(max, 4)
  const pow = 10 ** Math.floor(Math.log10(m / 4))
  const steps = [1, 2, 2.5, 3, 4, 5, 10].map((k) => k * pow)
  const step = steps.find((k) => Math.ceil(m / k) <= 4) ?? steps[steps.length - 1]
  return { step, top: Math.ceil(m / step) * step }
}

/** Curva suave que nunca se pasa de los datos (cúbica monótona): no inventa picos entre dos minutos. */
function smooth(points) {
  const n = points.length
  if (n === 0) return ''
  const start = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`
  if (n === 1) return start
  const dx = [], slope = []
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1][0] - points[i][0])
    slope.push((points[i + 1][1] - points[i][1]) / dx[i])
  }
  const m = new Array(n)
  m[0] = slope[0]
  m[n - 1] = slope[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) { m[i] = 0; m[i + 1] = 0; continue }
    const a = m[i] / slope[i], b = m[i + 1] / slope[i], h = a * a + b * b
    if (h > 9) { const k = 3 / Math.sqrt(h); m[i] = k * a * slope[i]; m[i + 1] = k * b * slope[i] }
  }
  let d = start
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[i + 1], h = dx[i] / 3
    d += ` C${(x0 + h).toFixed(1)},${(y0 + m[i] * h).toFixed(1)} ${(x1 - h).toFixed(1)},${(y1 - m[i + 1] * h).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`
  }
  return d
}

/** Tramos seguidos de minutos con dato (un hueco corta la línea en lugar de unir puntos lejanos). */
function runs(points, key) {
  const out = []
  let current = []
  points.forEach((p, i) => {
    if (p[key] == null) {
      if (current.length) out.push(current)
      current = []
    } else current.push(i)
  })
  if (current.length) out.push(current)
  return out
}

const short = (v, locale) => (v >= 1000
  ? `${(v / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })}k`
  : v.toLocaleString(locale, { maximumFractionDigits: 1 }))

// ---------------------------------------------------------------------------------------------------------- gráfica

function CurveChart({ metric, points }) {
  const { t, lang } = useI18n()
  const locale = lang === 'en' ? 'en-US' : 'es-CO'
  const [box, width] = useElementWidth(640)
  const [hover, setHover] = useState(null)

  const values = points.flatMap((p) => [p.p90, p.player]).filter((v) => v != null)
  const lastPlayer = points.reduce((acc, p, i) => (p.player != null ? i : acc), -1)
  if (values.length === 0) return <Empty title={t('integrity.noBaseline')}>{t('integrity.noBaselineHint')}</Empty>

  const H = width < 480 ? 200 : 250
  const L = 40, R = 12, T = 12, B = 28
  const { step, top } = niceScale(Math.max(...values) * 1.05)
  const n = points.length
  const x = (i) => L + (n === 1 ? 0.5 : i / (n - 1)) * (width - L - R)
  const y = (v) => T + (1 - v / top) * (H - T - B)
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  // Una etiqueta de minuto cada ~48 px como mínimo para que nunca se amontonen.
  const every = [1, 2, 5, 10].find((k) => (x(k) - x(0)) >= 48) ?? 10
  const lastRegular = Math.floor((n - 1) / every) * every
  const showLast = x(n - 1) - x(lastRegular) >= 40

  const active = hover ?? (lastPlayer >= 0 ? lastPlayer : n - 1)
  const a = points[active]
  const pts = (idx, key) => idx.map((i) => [x(i), y(points[i][key])])

  const bandRuns = runs(points, 'p90').map((r) => r.filter((i) => points[i].p10 != null))
  const band = bandRuns.filter((r) => r.length > 1).map((r) => {
    const upper = smooth(pts(r, 'p90'))
    const lower = smooth(pts([...r].reverse(), 'p10')).replace(/^M/, 'L')
    return `${upper} ${lower} Z`
  }).join(' ')
  const playerRuns = runs(points, 'player')
  const line = playerRuns.map((r) => smooth(pts(r, 'player'))).join(' ')
  const floor = y(0)
  const fill = playerRuns.filter((r) => r.length > 1).map((r) => {
    const p = pts(r, 'player')
    return `${smooth(p)} L${p[p.length - 1][0].toFixed(1)},${floor} L${p[0][0].toFixed(1)},${floor} Z`
  }).join(' ')

  // Estado del valor frente a la franja normal (siempre con texto además del color).
  let status = null
  if (a.player != null && a.p10 != null && a.p90 != null) {
    status = a.player > a.p90 ? 'above' : a.player < a.p10 ? 'below' : 'inside'
  }
  const delta = a.player != null && a.p50 ? ((a.player - a.p50) / a.p50) * 100 : null
  const pct = delta == null ? null : `${delta >= 0 ? '+' : '−'}${Math.abs(delta).toLocaleString(locale, { maximumFractionDigits: 0 })} %`

  const indexAt = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = ((event.clientX - rect.left) / rect.width) * width
    return Math.min(n - 1, Math.max(0, Math.round(((px - L) / (width - L - R)) * (n - 1))))
  }
  const onKey = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    setHover(event.key === 'Home' ? 0 : event.key === 'End' ? n - 1
      : Math.min(n - 1, Math.max(0, active + (event.key === 'ArrowRight' ? 1 : -1))))
  }

  return (
    <div className="ic">
      <div className="ic-head" aria-live="polite">
        <span className="ic-head__value">{a.player != null ? Math.round(a.player).toLocaleString(locale) : '—'}</span>
        {status && <span className={`ic-badge ic-badge--${status}`}>{t(`integrity.curve.${status}`)}</span>}
        {pct && <span className="ic-head__delta">{t('integrity.curve.vs', { pct })}</span>}
      </div>
      <div className="ic-sub">
        <strong>{t('integrity.curve.minute', { n: a.minute })}</strong>
        {a.player == null && <span>{t('integrity.curve.noPlayer')}</span>}
        {a.p50 != null && <span>{t('integrity.curve.typical')} {Math.round(a.p50).toLocaleString(locale)}</span>}
        {a.p10 != null && a.p90 != null && (
          <span>{t('integrity.curve.normalRange')} {Math.round(a.p10).toLocaleString(locale)}–{Math.round(a.p90).toLocaleString(locale)}</span>
        )}
      </div>

      <div ref={box} className="ic-wrap">
        <svg
          className="ic-svg" viewBox={`0 0 ${width} ${H}`} width={width} height={H}
          role="img" tabIndex={0}
          aria-label={t('integrity.curve.aria', { metric: t(`integrity.metric.${metric}`) })}
          onPointerMove={(e) => setHover(indexAt(e))}
          onPointerDown={(e) => setHover(indexAt(e))}
          onPointerLeave={() => setHover(null)}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
        >
          <defs>
            <linearGradient id={`ic-fill-${metric}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--lime)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--lime)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((v) => (
            <g key={v}>
              <line className="ic-grid" x1={L} x2={width - R} y1={y(v)} y2={y(v)} />
              <text className="ic-axis" x={L - 8} y={y(v) + 4} textAnchor="end">{short(v, locale)}</text>
            </g>
          ))}
          {points.map((p, i) => (i % every === 0 || (i === n - 1 && showLast)) && (
            <text key={p.minute} className="ic-axis" x={x(i)} y={H - 8} textAnchor="middle">{p.minute}′</text>
          ))}
          {band && <path className="ic-band" d={band} />}
          {fill && <path d={fill} fill={`url(#ic-fill-${metric})`} />}
          {line && <path className="ic-line" d={line} />}
          {hover != null && <line className="ic-cross" x1={x(active)} x2={x(active)} y1={T} y2={H - B} />}
          {a.player != null && (
            <>
              <circle className="ic-dot-ring" cx={x(active)} cy={y(a.player)} r="7" />
              <circle className="ic-dot" cx={x(active)} cy={y(a.player)} r="4" />
            </>
          )}
        </svg>
      </div>

      <div className="ic-legend">
        <span><i className="ic-legend__line" />{t('integrity.legendPlayer')}</span>
        <span><i className="ic-legend__band" />{t('integrity.curve.normalRange')}</span>
      </div>

      <details className="ic-table">
        <summary>{t('integrity.curve.table')}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('matchDetail.chart.time')}</th>
              <th scope="col">{t('integrity.legendPlayer')}</th>
              <th scope="col">{t('integrity.curve.typical')}</th>
              <th scope="col">{t('integrity.curve.normalRange')}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.minute}>
                <th scope="row">{p.minute}′</th>
                <td>{p.player != null ? Math.round(p.player).toLocaleString(locale) : '—'}</td>
                <td>{p.p50 != null ? Math.round(p.p50).toLocaleString(locale) : '—'}</td>
                <td>{p.p10 != null && p.p90 != null
                  ? `${Math.round(p.p10).toLocaleString(locale)}–${Math.round(p.p90).toLocaleString(locale)}` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
