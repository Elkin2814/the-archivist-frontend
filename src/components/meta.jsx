import { useId, useState } from 'react'
import { Zap } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { useReferenceData } from '../api/ReferenceDataContext.jsx'
import LeaderAvatar from './LeaderAvatar.jsx'
import { pct } from './statsFormat.js'
import { RANK_BANDS } from './metaFormat.js'
import './meta.css'

/** Grupo de chips de un solo valor. `options`: [{ value, label }]. */
export function ChipGroup({ label, options, value, onChange }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" className="chip" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/**
 * Barra de filtros del meta: tamaño de equipo y banda de rango. `sizes` limita los tamaños disponibles
 * (por ejemplo, sinergias no tiene 1v1). Va en una sola fila sobre las tarjetas.
 */
export function MetaFilters({ teamSize, onTeamSize, band, onBand, sizes = [null, 1, 2, 3], extra }) {
  const { t } = useI18n()
  return (
    <div className="mx-filters">
      <ChipGroup
        label={t('common.teamSize')}
        value={teamSize}
        onChange={onTeamSize}
        options={sizes.map((s) => ({ value: s, label: s == null ? t('common.allModes') : `${s}v${s}` }))}
      />
      <span className="mx-filters__sep" aria-hidden="true" />
      <ChipGroup
        label={t('meta.band.label')}
        value={band}
        onChange={onBand}
        options={Object.keys(RANK_BANDS).map((b) => ({ value: b, label: t(`meta.band.${b}`) }))}
      />
      {extra}
    </div>
  )
}

/** Retratos superpuestos de un equipo o pareja, con los nombres en el título. */
export function LeaderStack({ ids, size = 30, names = false }) {
  const { leaderByApiId } = useReferenceData()
  const leaders = ids.map((id) => leaderByApiId(id) ?? { key: String(id), alias: `#${id}`, faction: 'UNKNOWN' })
  const label = leaders.map((l) => l.alias).join(' + ')
  return (
    <span className="mx-stack" title={label}>
      <span className="mx-stack__faces">
        {leaders.map((l, i) => (
          <span key={`${l.key}-${i}`} className="mx-stack__face" style={{ zIndex: leaders.length - i }}>
            <LeaderAvatar leader={l} size={size} />
          </span>
        ))}
      </span>
      {names && <span className="mx-stack__names">{label}</span>}
      {!names && <span className="sr-only">{label}</span>}
    </span>
  )
}

/**
 * UNSC contra Desterrados: barra partida en dos (cian / naranja) con el % de cada uno. Sin muestra suficiente
 * queda gris y lo dice en el título.
 */
export function FactionBar({ rate, compact = false }) {
  const { t } = useI18n()
  if (!rate || rate.matches === 0) return <span className="faint">—</span>
  const enough = rate.verdict !== 'INSUFFICIENT_DATA'
  const unsc = rate.winRate
  const title = enough
    ? t('meta.faction.title', { unsc: pct(unsc), banished: pct(100 - unsc), n: rate.matches, low: pct(rate.winRateLow), high: pct(rate.winRateHigh) })
    : t('stats.fewGames', { n: rate.matches })
  return (
    <span className={`mx-faction ${compact ? 'mx-faction--compact' : ''} ${enough ? '' : 'mx-faction--dim'}`} title={title}>
      <span className="mx-faction__val mx-faction__val--unsc">{enough ? pct(unsc) : '—'}</span>
      <span className="mx-faction__bar" role="presentation">
        <span className="mx-faction__unsc" style={{ width: `${unsc}%` }} />
        <span className="mx-faction__mid" aria-hidden="true" />
      </span>
      <span className="mx-faction__val mx-faction__val--ban">{enough ? pct(100 - unsc) : '—'}</span>
    </span>
  )
}

/** Imagen oficial de un poder (si la Metadata la tiene); si no, un rayo del mismo tamaño. */
export function PowerIcon({ url, size = 34, title }) {
  const [broken, setBroken] = useState(null)
  const show = url && broken !== url
  return (
    <span className="mx-power-icon" style={{ width: size, height: size }} title={title} aria-hidden="true">
      {show ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setBroken(url)} /> : <Zap size={Math.round(size * 0.5)} strokeWidth={1.5} />}
    </span>
  )
}

/**
 * Columnas verticales simples (actividad por día, duración de partidas). `items`: [{ key, label, value, hint }].
 * Al pasar el cursor o enfocar una columna se muestra su valor; la tabla de datos queda para lectores de pantalla.
 */
export function Columns({ items, height = 140, label, format = (v) => v }) {
  const [hover, setHover] = useState(null)
  const id = useId()
  const max = Math.max(1, ...items.map((i) => i.value))
  const active = hover == null ? null : items[hover]
  return (
    <figure className="mx-cols" aria-labelledby={`${id}-cap`}>
      <figcaption id={`${id}-cap`} className="sr-only">{label}</figcaption>
      <div className="mx-cols__tip" aria-live="polite">
        {active ? (
          <><strong>{format(active.value)}</strong><span>{active.hint ?? active.label}</span></>
        ) : (
          <span className="faint">{label}</span>
        )}
      </div>
      <div className="mx-cols__plot" style={{ height }} onMouseLeave={() => setHover(null)}>
        {items.map((item, i) => (
          <button
            key={item.key}
            type="button"
            className={`mx-cols__col ${hover === i ? 'is-on' : ''}`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            aria-label={`${item.hint ?? item.label}: ${format(item.value)}`}
          >
            <span style={{ height: `${Math.max(2, (item.value / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="mx-cols__axis" aria-hidden="true">
        <span>{items[0]?.label}</span>
        <span>{items[Math.floor(items.length / 2)]?.label}</span>
        <span>{items[items.length - 1]?.label}</span>
      </div>
    </figure>
  )
}

/** Fila de KPI pequeña: valor grande y pie. */
export function Kpi({ label, value, foot, accent = false }) {
  return (
    <section className="card card--flat mx-kpi">
      <span className="eyebrow">{label}</span>
      <span className={`kpi__value ${accent ? 'kpi__value--accent' : ''}`}>{value}</span>
      {foot && <span className="kpi__foot">{foot}</span>}
    </section>
  )
}
