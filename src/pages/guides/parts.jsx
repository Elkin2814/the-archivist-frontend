import { useI18n } from '../../i18n/I18nContext.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import { PowerIcon } from '../../components/meta.jsx'
import { powerName, powerType } from '../../components/gameNames.js'
import { pct } from '../../components/statsFormat.js'
import { Empty } from '../../components/ui.jsx'
import { signed, toneOfEffect } from './guideFormat.js'
import { useLeader } from './useLeader.js'

export function NoModel() {
  const { t } = useI18n()
  return <Empty center title={t('ai.none.title')}>{t('ai.none.body')}</Empty>
}

/** Barra que crece desde el centro: a la derecha suma, a la izquierda resta. Gris si no supera su margen de error. */
export function EffectBar({ effect, margin, games, span = 20, clear }) {
  const { t, lang } = useI18n()
  const known = clear ?? Math.abs(effect) > (margin ?? 0)
  const tone = known ? toneOfEffect(effect) : 'even'
  const width = (Math.min(Math.abs(effect), span) / span) * 50
  const title = margin == null ? undefined : t('ai.effectTitle', {
    effect: signed(effect), margin: margin.toFixed(1), games: new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO').format(games ?? 0),
  })
  return (
    <span className="ai-effect" title={title}>
      <span className={`dbar dbar--${tone}`} role="presentation">
        <span style={{ left: `${effect < 0 ? 50 - width : 50}%`, width: `${Math.max(width, 1)}%` }} />
      </span>
      <span className={`ai-effect__value ${tone === 'even' ? 'muted' : tone}`}>{signed(effect)}</span>
    </span>
  )
}

/** Probabilidad propia (lima) contra la del rival (coral), con el margen sombreado. */
export function ChanceBar({ chance }) {
  return (
    <span className="ai-chance__bar" role="presentation">
      <span className="ai-chance__mine" style={{ width: `${chance.value}%` }} />
      <span className="ai-chance__range" style={{ left: `${chance.low}%`, width: `${Math.max(chance.high - chance.low, 0.5)}%` }} />
      <span className="ai-chance__mid" />
    </span>
  )
}

/** Decisiones y cuánto han ayudado. `how` agrega la explicación de cómo hacerlo. */
export function LeverList({ levers, how = false }) {
  const { t } = useI18n()
  return (
    <ul className="ai-levers">
      {levers.map((l) => (
        <li key={l.key}>
          <span className="ai-levers__name">{t(`lever.${l.key}`)}</span>
          <EffectBar effect={l.effect} margin={l.margin} games={l.games} clear={l.clear} />
          {how && <span className="ai-levers__how">{t(`lever.${l.key}.how`)}</span>}
        </li>
      ))}
    </ul>
  )
}

export function PowerRows({ powers }) {
  const { t, lang } = useI18n()
  return (
    <div className="rows">
      {powers.map((p) => (
        <div key={p.key} className="row ai-power">
          <PowerIcon powerKey={p.key} size={34} title={t(`power.type.${powerType(p.key)}`)} />
          <span className="ai-power__text">
            <span className="row__name">{powerName(p.key, lang)}</span>
            <span className="faint">{t('plan.powers.row', { m: Math.round(p.minute), usage: pct(p.usage * 100) })}</span>
          </span>
          <EffectBar effect={p.effect} margin={p.margin} games={p.games} span={10} />
        </div>
      ))}
    </div>
  )
}

/** Líder con su retrato y, a la derecha, lo que se quiera mostrar de él. */
export function LeaderLine({ id, note, children }) {
  const leaderOf = useLeader()
  const leader = leaderOf(id)
  return (
    <div className="row ai-leader-line">
      <LeaderAvatar leader={leader} size={32} />
      <span className="ai-power__text">
        <span className="row__name">{leader.alias}</span>
        {note && <span className="faint">{note}</span>}
      </span>
      {children}
    </div>
  )
}
