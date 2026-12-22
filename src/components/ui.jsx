import { Link } from 'react-router'
import { ArrowRight, CircleAlert } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext.jsx'

/** Tarjeta de vidrio con encabezado opcional (subtítulo pequeño, título e icono). */
export function Card({ eyebrow, title, icon: Icon, action, children, className = '', style }) {
  return (
    <section className={`card ${className}`} style={style}>
      {(eyebrow || title || Icon || action) && (
        <header className="card__head">
          <div className="card__titles">
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            {title && <h3 className="card__title">{title}</h3>}
          </div>
          {action}
          {Icon && !action && (
            <span className="card__icon"><Icon size={17} strokeWidth={1.5} aria-hidden="true" /></span>
          )}
        </header>
      )}
      {children}
    </section>
  )
}

/** Recuadro punteado para secciones que todavía no tienen datos. */
export function Empty({ title, children, center = false }) {
  return (
    <div className={`empty ${center ? 'empty--center' : ''}`}>
      {title && <strong>{title}</strong>}
      {children}
    </div>
  )
}

export function Soon({ children }) {
  const { t } = useI18n()
  return <span className="soon">{children ?? t('common.noData')}</span>
}

/** Anillo de progreso fino (estilo Service Record). value: 0–100 o null si no hay dato. */
export function Ring({ value, caption, size = 120, color = 'var(--lime)', loading = false }) {
  const stroke = 2
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  const pct = value == null ? 0 : Math.max(0, Math.min(100, value))
  return (
    <div className={`ring${loading ? ' ring--loading' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        {loading && <circle className="ring__spin" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color}
          strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * 0.22} ${c}`} />}
        {!loading && value != null && <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
        />}
      </svg>
      <div className="ring__label">
        {loading ? <SkeletonBlock width={54} height={22} /> : <span className="ring__value">{value == null ? '—' : `${value}%`}</span>}
        {caption && <span className="ring__caption">{caption}</span>}
      </div>
    </div>
  )
}

/** Barra fina de porcentaje. value: 0–100 o null. */
export function Bar({ value, color }) {
  return (
    <div className="bar" role="presentation">
      {value != null && <span style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />}
    </div>
  )
}

const HALO_REASONS = ['no_key', 'key_rejected', 'rate_limited', 'network', 'upstream']

/** Mensaje de error de la API en lenguaje de usuario. */
export function ApiErrorAlert({ error }) {
  const { t } = useI18n()
  const kind = error?.kind ?? 'unknown'
  // El backend dice por qué no pudo hablar con Halo. Al visitante se le muestra el aviso general; la causa concreta
  // (llave, límite, red) solo se ve mientras se desarrolla.
  const reason = import.meta.env.DEV && HALO_REASONS.includes(error?.body?.reason) ? error.body.reason : null
  return (
    <div className="alert" role="alert">
      <CircleAlert size={20} strokeWidth={1.5} className="loss" aria-hidden="true" />
      <div>
        <strong>{t(`error.${kind}.title`)}</strong>
        <p>{t(`error.${kind}.body`)}</p>
        {reason && <p className="muted">{t(`error.unavailable.reason.${reason}`)}</p>}
      </div>
    </div>
  )
}

export function Skeleton({ width = '100%' }) {
  return <div className="skeleton" style={{ width }} />
}

/** Bloque (o círculo) de carga con la forma de lo que va a llegar: una cifra, un retrato, una barra. */
export function SkeletonBlock({ width = '100%', height = 28, circle = false }) {
  return <div className={`skeleton ${circle ? 'skeleton--circle' : 'skeleton--block'}`} style={{ width, height }} aria-hidden="true" />
}

/**
 * Filas de carga con la forma de una fila de datos (retrato opcional, nombre, cifra y barra), para que la tarjeta ya
 * tenga su tamaño final y se note que está calculando en vez de verse vacía o trabada.
 */
export function SkeletonRows({ rows = 4, avatar = false, bar = true }) {
  return (
    <div className="skeleton-rows" role="status" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton-row">
          {avatar && <SkeletonBlock width={32} height={32} circle />}
          <div className="skeleton-row__body">
            <div className="skeleton-row__head">
              <SkeletonBlock width={`${38 - (i % 3) * 6}%`} height={12} />
              <SkeletonBlock width="12%" height={12} />
            </div>
            {bar && <SkeletonBlock width={`${88 - (i % 4) * 9}%`} height={8} />}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Texto verde con un botón-ícono redondo (flecha de la librería). Para usar dentro de otro enlace. */
export function MoreLabel({ children }) {
  return (
    <span className="more">
      {children}
      <span className="more__icon"><ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" /></span>
    </span>
  )
}

/** Enlace "Ver más": texto verde con botón-ícono redondo. */
export function MoreLink({ to, children }) {
  return (
    <Link to={to} className="more">
      {children}
      <span className="more__icon"><ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" /></span>
    </Link>
  )
}
