import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowRight, MessageCircleQuestionMark, SendHorizontal, SlidersHorizontal, Swords, TrendingUp, UserMinus } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useI18n } from '../../i18n/I18nContext.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import { ChipGroup } from '../../components/meta.jsx'
import { pct } from '../../components/statsFormat.js'
import { ApiErrorAlert, Card, Empty, SkeletonRows } from '../../components/ui.jsx'
import { ChanceBar, EffectBar, LeaderLine, LeverList, NoModel, PowerRows } from './parts.jsx'
import { useLeader } from './useLeader.js'
import { frequency, signed, whole, writeDraft } from './guideFormat.js'
import { StyleItem } from './PlanPage.jsx'

const MAX_LENGTH = 300
const LEVELS = [-2, -1, 0, 1, 2]
const START = { size: 3, minute: 8, economy: 0, army: 0, tech: 0, allyLeft: false, enemyLeft: false }

const controlsOf = (u) => ({
  size: u.teamSize, minute: u.minute, economy: u.economy, army: u.army, tech: u.tech, allyLeft: u.allyLeft, enemyLeft: u.enemyLeft,
})

/** El valor, pero solo cuando deja de cambiar: mover el control de minutos no debe pedir cada minuto intermedio. */
function useSettled(value, ms = 250) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return settled
}

/**
 * "¿Qué hago si…?": una pregunta escrita o una situación armada con los controles. Lo que se entiende de la pregunta mueve
 * los controles, así que siempre se ve (y se corrige) con qué se está calculando.
 */
export default function AskPage() {
  const { t, lang } = useI18n()
  // Desde el inicio la pregunta llega en el estado de la navegación, no en la dirección: no queda en registros ni historial.
  const incoming = useLocation().state?.question
  const [text, setText] = useState(typeof incoming === 'string' ? incoming.slice(0, MAX_LENGTH) : '')
  const [asked, setAsked] = useState(() => (text.trim() ? { question: text.trim(), lang, size: START.size, minute: START.minute } : null))
  const [manual, setManual] = useState(null)
  const result = useRef(null)

  const reply = useApi((opts) => (asked ? api.aiAsk(asked, opts) : Promise.resolve(null)), [asked])
  const settled = useSettled(manual)
  const described = useApi((opts) => (settled ? api.aiSituation(settled, opts) : Promise.resolve(null)), [settled])

  const answer = manual ? null : reply.data
  const understood = answer?.understood
  const controls = manual ?? (understood ? controlsOf(understood) : START)
  const change = (part) => {
    const next = { ...controls, ...part }
    if (next.size === 1) Object.assign(next, { allyLeft: false, enemyLeft: false })
    setManual(next)
  }
  const ask = (question) => {
    const clean = question.trim()
    if (!clean) return
    setText(clean)
    setManual(null)
    setAsked({ question: clean, lang, size: controls.size, minute: controls.minute })
    // En el teléfono la respuesta queda debajo de los controles: se lleva a la vista.
    if (window.matchMedia('(max-width: 900px)').matches) requestAnimationFrame(() => result.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const busy = manual ? described.loading || settled !== manual : Boolean(asked) && reply.loading
  const error = manual ? described.error : reply.error
  const situation = manual ? described.data ?? described.previous : answer?.situation

  return (
    <div className="grid ai-ask" style={{ alignItems: 'start' }}>
      <div className="ai-ask__side">
        <Card eyebrow={t('ask.eyebrow')} title={t('ask.title')} icon={MessageCircleQuestionMark}>
          <form className="ai-form" onSubmit={(e) => { e.preventDefault(); ask(text) }}>
            <label htmlFor="ai-question" className="sr-only">{t('ask.title')}</label>
            <textarea id="ai-question" rows={3} value={text} maxLength={MAX_LENGTH} placeholder={t('ask.placeholder')}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(text) } }} />
            <button type="submit" className="btn btn--primary" disabled={!text.trim() || busy}>
              <SendHorizontal size={15} strokeWidth={1.8} aria-hidden="true" />{t('ask.submit')}
            </button>
          </form>
          <div className="ai-block">
            <span className="eyebrow">{t('ask.try')}</span>
            <div className="chips">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button key={n} type="button" className="chip" onClick={() => ask(t(`ask.ex.${n}`))}>{t(`ask.ex.${n}`)}</button>
              ))}
            </div>
          </div>
          <p className="note">{t('ask.privacy')}</p>
        </Card>
        <Controls controls={controls} change={change} />
      </div>

      <div className="ai-ask__result" ref={result} aria-live="polite" aria-busy={busy}>
        {error ? <ApiErrorAlert error={error} /> : busy && !situation && !answer ? (
          <Card eyebrow={t('answer.eyebrow')} title={t('ask.thinking')}><SkeletonRows rows={3} /></Card>
        ) : manual ? (
          situation ? <SituationCard situation={situation} dim={busy} /> : <Card><NoModel /></Card>
        ) : answer ? <Answer answer={answer} dim={busy} /> : asked ? <Card><NoModel /></Card> : (
          <Card><Empty center title={t('ask.title')}>{t('home.ai.body')}</Empty></Card>
        )}
      </div>
    </div>
  )
}

function Controls({ controls, change }) {
  const { t } = useI18n()
  return (
    <Card eyebrow={t('ask.situation.eyebrow')} title={t('ask.situation.title')} icon={SlidersHorizontal}>
      <div className="mx-filters">
        <ChipGroup label={t('common.teamSize')} value={controls.size} onChange={(size) => change({ size })}
          options={[1, 2, 3].map((n) => ({ value: n, label: `${n}v${n}` }))} />
        {controls.size > 1 && (
          <>
            <button type="button" className="chip" aria-pressed={controls.allyLeft} onClick={() => change({ allyLeft: !controls.allyLeft, enemyLeft: false })}>
              <UserMinus size={13} strokeWidth={1.8} aria-hidden="true" />{t('ask.allyLeft')}
            </button>
            <button type="button" className="chip" aria-pressed={controls.enemyLeft} onClick={() => change({ enemyLeft: !controls.enemyLeft, allyLeft: false })}>
              <UserMinus size={13} strokeWidth={1.8} aria-hidden="true" />{t('ask.enemyLeft')}
            </button>
          </>
        )}
      </div>
      <label className="ai-range">
        <span>{t('ask.minute')} <strong>{controls.minute}</strong></span>
        <input type="range" min={1} max={20} value={Math.min(20, controls.minute)} onChange={(e) => change({ minute: Number(e.target.value) })} />
      </label>
      {['economy', 'army', 'tech'].map((key) => (
        <label key={key} className="ai-range">
          <span>{t(`ask.${key}`)} <strong>{t(`ask.level.${controls[key]}`)}</strong> <span className="faint">{t('ask.versus')}</span></span>
          <input type="range" min={LEVELS[0]} max={LEVELS[4]} value={controls[key]} aria-valuetext={t(`ask.level.${controls[key]}`)}
            onChange={(e) => change({ [key]: Number(e.target.value) })} />
        </label>
      ))}
    </Card>
  )
}

// ------------------------------------------------------------------------------------------------------ respuesta

function Answer({ answer, dim }) {
  const { t } = useI18n()
  const { understood: u } = answer
  if (u.intent === 'UNKNOWN') return <Card><Empty center title={t('ask.unknown.title')}>{t('ask.unknown.body')}</Empty></Card>
  return (
    <>
      <Understood u={u} situational={Boolean(answer.situation)} />
      {answer.text && <Card eyebrow={t('answer.eyebrow')}><p className="ai-text">{answer.text}</p></Card>}
      {answer.situation && <SituationCard situation={answer.situation} dim={dim} />}
      {answer.techWindows?.length > 0 && <TechWindows windows={answer.techWindows} size={u.teamSize} />}
      {answer.opponent && <Opponent brief={answer.opponent} size={u.teamSize} />}
      {answer.plan && <MiniPlan plan={answer.plan} u={u} />}
      {answer.ranking?.length > 0 && <Ranking ranking={answer.ranking} u={u} />}
    </>
  )
}

/** Lo que se entendió de la pregunta, para que quien pregunta pueda corregirlo. */
function Understood({ u, situational }) {
  const { t } = useI18n()
  const leaderOf = useLeader()
  const name = (id) => leaderOf(id).alias
  const parts = [`${u.teamSize}v${u.teamSize}`]
  if (situational) parts.push(t('ask.u.minute', { n: u.minute }))
  if (u.me) parts.push(t('ask.u.me', { leader: name(u.me) }))
  u.allies.forEach((id) => parts.push(t('ask.u.ally', { leader: name(id) })))
  u.enemies.forEach((id) => parts.push(t('ask.u.enemy', { leader: name(id) })))
  if (u.allyLeft) parts.push(t('ask.allyLeft'))
  if (u.enemyLeft) parts.push(t('ask.enemyLeft'))
  for (const key of ['economy', 'army', 'tech']) if (u[key]) parts.push(t(`ask.u.${key}`, { level: t(`ask.level.${u[key]}`).toLowerCase() }))
  return (
    <div className="ai-understood">
      <span className="eyebrow">{t('ask.understood')}</span>
      <div className="chips">{parts.map((p) => <span key={p} className="chip">{p}</span>)}</div>
      {situational && <span className="note">{t('ask.understood.fix')}</span>}
    </div>
  )
}

const headline = (p) => (p < 15 ? 'wayBehind' : p < 42 ? 'behind' : p <= 58 ? 'even' : p <= 85 ? 'ahead' : 'wayAhead')

function SituationCard({ situation: s, dim }) {
  const { t, tn, lang } = useI18n()
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')
  const { chance } = s
  const focus = s.allyLeft && !s.enemyLeft ? 'allyLeft' : s.enemyLeft && !s.allyLeft ? 'enemyLeft'
    : chance.value < 42 ? 'behind' : chance.value > 58 ? 'ahead' : 'even'
  return (
    <Card eyebrow={t('answer.eyebrow')} title={t(`answer.headline.${headline(chance.value)}`)} icon={TrendingUp} style={{ opacity: dim ? 0.6 : 1, transition: 'opacity .15s' }}>
      <div className="ai-chance">
        <span className="ai-chance__value">{whole(chance.value)}</span>
        {s.chanceBefore != null && <span className="muted">{t('answer.before', { before: whole(s.chanceBefore) })}</span>}
        <ChanceBar chance={chance} />
        <p>{t('answer.body', { freq: frequency(chance.value, t), value: whole(chance.value) })}</p>
      </div>
      <p className="ai-insight"><ArrowRight size={18} strokeWidth={1.6} aria-hidden="true" /><span>{t(`answer.focus.${focus}`)}</span></p>
      <section className="ai-block">
        <h4>{t('answer.helps')}</h4>
        {s.levers.length === 0 ? <p className="muted ai-lead">{t('answer.helps.none')}</p> : <LeverList levers={s.levers} how />}
        {s.unclear.length > 0 && <p className="note">{t('answer.unclear', { list: s.unclear.map((l) => t(`lever.${l.key}`).toLowerCase()).join(', ') })}</p>}
        <p className="note">{t('answer.helpsNote')} {t('answer.range', { low: whole(chance.low), high: whole(chance.high), games: tn('ai.games', nf.format(chance.games)) })}</p>
      </section>
    </Card>
  )
}

function TechWindows({ windows, size }) {
  const { t } = useI18n()
  const phases = [...new Set(windows.map((w) => w.phase))]
  const at = (phase, level) => windows.find((w) => w.phase === phase && w.level === level)?.lever
  const team = `${size}v${size}`
  return (
    <Card eyebrow={t('answer.eyebrow')} title={t('answer.tech.title', { size: team })} icon={TrendingUp}>
      <p className="muted ai-lead">{t('answer.tech.body')}</p>
      <div className="table-wrap">
        <table className="table ai-tech">
          <thead><tr><th>{t('ask.minute')}</th>{[1, 2, 3].map((l) => <th key={l}>{t(`answer.tech.level.${l}`)}</th>)}</tr></thead>
          <tbody>
            {phases.map((phase) => (
              <tr key={phase}>
                <td className="row__name">{phase.replace('-', '–')}</td>
                {[1, 2, 3].map((level) => {
                  const lever = at(phase, level)
                  return <td key={level}>{lever ? <EffectBar effect={lever.effect} margin={lever.margin} games={lever.games} span={10} /> : '—'}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">{t('lever.TECH_UP.how')}</p>
    </Card>
  )
}

function Opponent({ brief, size }) {
  const { t } = useI18n()
  const leader = useLeader()(brief.leaderId)
  const armies = brief.goals.filter((g) => g.minute >= 4)
  return (
    <Card eyebrow={`${size}v${size}`} title={t('answer.opponent', { leader: leader.alias })} action={<LeaderAvatar leader={leader} size={40} />}>
      <p className="muted ai-lead">
        {t('answer.opponent.effect', { leader: leader.alias, effect: signed(brief.effect), size: `${size}v${size}` })}
        {brief.tech2Minute != null && ` ${t('answer.opponent.weak', { m: Math.round(brief.tech2Minute) })}`}
      </p>
      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        <section className="ai-block">
          <h4>{t('answer.opponent.powers')}</h4>
          <PowerRows powers={brief.earlyPowers} />
        </section>
        <section className="ai-block">
          <h4>{t('answer.opponent.army')}</h4>
          <ul className="ai-plain">
            {armies.map((g) => <li key={g.minute}>{t('answer.opponent.armyRow', { m: g.minute, units: g.units, pop: g.population })}</li>)}
          </ul>
          <h4>{t('answer.counters')}</h4>
          {brief.counters.length === 0 ? <p className="note">{t('answer.counters.none')}</p> : (
            <div className="rows">
              {brief.counters.map((c) => <LeaderLine key={c.a} id={c.a}><EffectBar effect={c.effect} margin={0} games={c.games} span={10} /></LeaderLine>)}
            </div>
          )}
        </section>
      </div>
      {brief.styles.length > 0 && (
        <section className="ai-block">
          <h4>{t('answer.opponent.styles')}</h4>
          <div className="ai-styles ai-styles--two">{brief.styles.map((s) => <StyleItem key={s.key} style={s} />)}</div>
        </section>
      )}
    </Card>
  )
}

function MiniPlan({ plan, u }) {
  const { t } = useI18n()
  const leader = useLeader()(plan.me)
  const best = plan.styles[0]
  if (plan.goals.length === 0) return null
  const link = `/guides/plan?${new URLSearchParams(writeDraft({
    mode: 3, size: u.teamSize, skill: 0, map: null, mine: [u.me, ...u.allies], theirs: u.enemies,
  }))}`
  return (
    <Card eyebrow={`${u.teamSize}v${u.teamSize}`} title={t('plan.how.eyebrow', { leader: leader.alias })} action={<LeaderAvatar leader={leader} size={40} />}>
      {best && <StyleItem style={best} tag={best.effect > best.margin ? 'best' : null} />}
      {(u.intent === 'POWERS' || u.intent === 'OPENING') && <PowerRows powers={plan.powers} />}
      <Link className="btn ai-self" to={link}><Swords size={14} strokeWidth={1.8} aria-hidden="true" />{t('answer.openPlan', { leader: leader.alias })}</Link>
    </Card>
  )
}

function Ranking({ ranking, u }) {
  const { t } = useI18n()
  const size = `${u.teamSize}v${u.teamSize}`
  return (
    <Card eyebrow={t('aimeta.eyebrow')} title={t('answer.ranking', { size })}
      action={<Link to={`/guides/meta?size=${u.teamSize}`} className="more" style={{ marginLeft: 'auto' }}>{t('common.seeMore')}</Link>}>
      <div className="rows">
        {ranking.slice(0, 5).map((l) => (
          <LeaderLine key={l.leaderId} id={l.leaderId} note={t('plan.raw', { wr: pct(l.rawWinRate) })}>
            <EffectBar effect={l.effect} margin={l.margin} games={l.games} span={10} />
          </LeaderLine>
        ))}
      </div>
    </Card>
  )
}
