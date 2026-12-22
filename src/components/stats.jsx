import { useI18n } from '../i18n/I18nContext.jsx'
import LeaderAvatar from './LeaderAvatar.jsx'
import { hasData, pct, toneOf } from './statsFormat.js'

/** Etiqueta con el veredicto frente al 50 % esperado (por encima, en el promedio, por debajo, pocos datos). */
export function VerdictBadge({ verdict }) {
  const { t } = useI18n()
  return <span className={`verdict verdict--${toneOf(verdict)}`}>{t(`verdict.${verdict}`)}</span>
}

/** Puntos porcentuales a cada lado del 50 % que abarca la barra (35 %–65 %); más allá se recorta. */
const SPAN = 15

/**
 * Barra de win rate centrada en el 50 %: a la derecha si gana más de lo esperado, a la izquierda si menos.
 * Lleva el color del veredicto; si la muestra es muy pequeña queda vacía (un "100 %" en 2 partidas no dice nada)
 * y el tooltip explica por qué.
 */
export function WinRateMeter({ stat }) {
  const { t } = useI18n()
  const enough = hasData(stat)
  const title = !stat
    ? undefined
    : enough
      ? t('stats.interval', { low: pct(stat.winRateLow), high: pct(stat.winRateHigh), n: stat.matches })
      : t('stats.fewGames', { n: stat.matches })
  let fill = null
  if (enough) {
    const position = ((Math.min(Math.max(stat.winRate, 50 - SPAN), 50 + SPAN) - (50 - SPAN)) / (2 * SPAN)) * 100
    fill = { left: `${Math.min(position, 50)}%`, width: `${Math.max(Math.abs(position - 50), 1.5)}%` }
  }
  return (
    <span className="meter" title={title}>
      <span className={`dbar dbar--${toneOf(stat?.verdict)}`} role="presentation">
        {fill && <span style={fill} />}
      </span>
      <span className={`meter__value ${enough ? '' : 'faint'}`}>{enough ? pct(stat.winRate) : '—'}</span>
    </span>
  )
}

const SIZES = [null, 1, 2, 3]

/** Filtro de tamaño de equipo: Todos / 1v1 / 2v2 / 3v3. `value` es null o 1, 2, 3. */
export function TeamSizeChips({ value, onChange }) {
  const { t } = useI18n()
  return (
    <div className="chips" role="group" aria-label={t('common.teamSize')}>
      {SIZES.map((size) => (
        <button
          key={size ?? 'all'}
          type="button"
          className="chip"
          aria-pressed={value === size}
          onClick={() => onChange(size)}
        >
          {size == null ? t('common.allModes') : `${size}v${size}`}
        </button>
      ))}
    </div>
  )
}

/** De dónde salen los números: tamaño y fechas de la muestra, y el mínimo para mostrar un porcentaje. */
export function SampleNote({ sample, minMatches }) {
  const { t, lang } = useI18n()
  if (!sample) return null
  if (sample.matches === 0) return <p className="note">{t('stats.sample.empty')}</p>
  const locale = lang === 'en' ? 'en-US' : 'es-CO'
  const date = (iso) =>
    iso ? new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(iso)) : '—'
  return (
    <p className="note">
      {t('stats.sample', {
        matches: new Intl.NumberFormat(locale).format(sample.matches),
        from: date(sample.oldest),
        to: date(sample.newest),
        min: minMatches,
      })}
    </p>
  )
}

/** Retrato pequeño + alias del líder, para tablas y listas. */
export function LeaderCell({ leader, size = 32 }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
      <LeaderAvatar leader={leader} size={size} />
      <span className="row__name">{leader.alias}</span>
    </span>
  )
}
