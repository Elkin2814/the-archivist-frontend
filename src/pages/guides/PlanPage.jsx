import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  Check, CirclePlus, Flag, Gauge, Hammer, Layers, Lightbulb, Link as LinkIcon, RotateCcw, Shuffle, Swords, Target, X, Zap,
} from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import LeaderAvatar from '../../components/LeaderAvatar.jsx'
import ModeSelect from '../../components/ModeSelect.jsx'
import { ChipGroup } from '../../components/meta.jsx'
import { objectName } from '../../components/gameNames.js'
import { pct } from '../../components/statsFormat.js'
import { ApiErrorAlert, Card, Empty, SkeletonRows } from '../../components/ui.jsx'
import { ChanceBar, EffectBar, LeaderLine, LeverList, NoModel, PowerRows } from './parts.jsx'
import { useLeader } from './useLeader.js'
import { frequency, readDraft, roundK, shortName, signed, whole, writeDraft } from './guideFormat.js'

const SIZES = [1, 2, 3]
const SKILLS = [-2, -1, 0, 1, 2]

/** Plan de partida: composición de los dos equipos arriba, pronóstico al lado y, debajo, cómo jugar tu líder. */
export default function PlanPage() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const draft = readDraft(params)
  const update = (change) => setParams(writeDraft({ ...draft, ...change }), { replace: true, preventScrollReset: true })

  const [me, ...allies] = draft.mine
  const ask = {
    mode: draft.mode, size: draft.size, skill: draft.skill || null, map: draft.map,
    me: me || null, allies: allies.filter(Boolean), enemies: draft.theirs.filter(Boolean),
  }
  const report = useApi((opts) => api.aiPlan(ask, opts), [ask])
  const plan = report.data ?? (report.loading ? report.previous : null)

  return (
    <>
      <div className="grid ai-plan" style={{ alignItems: 'start' }}>
        <DraftBoard draft={draft} update={update} />
        {report.error ? <ApiErrorAlert error={report.error} /> : !plan ? (
          <Card eyebrow={t('plan.chance.eyebrow')} title={t('plan.chance.title')} icon={Gauge}>
            {report.loading ? <SkeletonRows rows={3} /> : <NoModel />}
          </Card>
        ) : <Forecast plan={plan} draft={draft} update={update} dim={report.loading} />}
      </div>
      {!report.error && plan && <HowToPlay plan={plan} draft={draft} dim={report.loading} />}
    </>
  )
}

// ---------------------------------------------------------------------------------------------------- constructor

function DraftBoard({ draft, update }) {
  const { t } = useI18n()
  const { leaders, maps } = useReferenceData()
  const leaderOf = useLeader()
  const [slot, setSlot] = useState({ side: 'mine', index: 0 })
  const [copied, setCopied] = useState(false)
  const active = slot.index < draft.size ? slot : { side: slot.side, index: 0 }
  const who = (side, index) => (side === 'theirs' ? t('plan.enemy') : index === 0 ? t('plan.you') : t('plan.ally'))

  const setSize = (size) => {
    const fit = (list) => Array.from({ length: size }, (_, i) => list[i] ?? 0)
    update({ size, mine: fit(draft.mine), theirs: fit(draft.theirs) })
  }
  const pick = (id) => {
    const next = { mine: [...draft.mine], theirs: [...draft.theirs] }
    next[active.side][active.index] = id
    update(next)
    // Al elegir, se pasa solo al siguiente espacio vacío: primero mi equipo y luego el rival.
    const order = [...next.mine.map((v, index) => ({ side: 'mine', index, v })), ...next.theirs.map((v, index) => ({ side: 'theirs', index, v }))]
    const empty = order.find((s) => !s.v)
    if (empty) setSlot({ side: empty.side, index: empty.index })
  }
  const clear = (side, index) => {
    const list = [...draft[side]]
    list[index] = 0
    update({ [side]: list })
    setSlot({ side, index })
  }
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Sin permiso para el portapapeles: la dirección ya está en la barra del navegador.
    }
  }

  const team = (side) => (
    <div className={`ai-team ai-team--${side}`}>
      <span className="eyebrow">{t(side === 'mine' ? 'plan.yours' : 'plan.theirs')}</span>
      <div className="ai-team__slots">
        {draft[side].map((id, index) => {
          const leader = id ? leaderOf(id) : null
          const on = active.side === side && active.index === index
          const label = who(side, index)
          return (
            <div className="ai-slot" key={index}>
              <button type="button" className="ai-slot__face" aria-pressed={on} onClick={() => setSlot({ side, index })}
                aria-label={leader ? t('plan.slotTaken', { who: label, leader: leader.alias }) : t('plan.slotEmpty', { who: label })}>
                {leader ? <LeaderAvatar leader={leader} size={58} /> : <CirclePlus size={22} strokeWidth={1.4} aria-hidden="true" />}
              </button>
              {leader && (
                <button type="button" className="ai-slot__clear" onClick={() => clear(side, index)} aria-label={t('plan.clear', { leader: leader.alias })}>
                  <X size={12} strokeWidth={2.4} aria-hidden="true" />
                </button>
              )}
              <span className="ai-slot__name">{leader ? shortName(leader.alias) : label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <Card eyebrow={t('plan.eyebrow')} title={t('plan.title')} icon={Swords}>
      <div className="mx-filters">
        <ChipGroup label={t('plan.mode')} value={draft.mode} onChange={(mode) => update({ mode })}
          options={[3, 6].map((m) => ({ value: m, label: t(`plan.mode.${m}`) }))} />
        <span className="mx-filters__sep" aria-hidden="true" />
        <ChipGroup label={t('common.teamSize')} value={draft.size} onChange={setSize}
          options={SIZES.map((n) => ({ value: n, label: `${n}v${n}` }))} />
      </div>

      <div className="ai-teams">
        {team('mine')}
        <span className="ai-teams__vs" aria-hidden="true">VS</span>
        {team('theirs')}
      </div>

      <div className="ai-picker">
        <span className="eyebrow">{t('plan.pickFor', { who: `${t(active.side === 'mine' ? 'plan.yours' : 'plan.theirs')} · ${who(active.side, active.index)}` })}</span>
        <div className="ai-picker__grid">
          {leaders.filter((l) => l.apiId != null).map((l) => (
            <button key={l.key} type="button" className="ai-picker__item" onClick={() => pick(l.apiId)}
              aria-pressed={draft[active.side][active.index] === l.apiId}>
              <LeaderAvatar leader={l} size={44} />
              <span>{shortName(l.alias)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="ai-context">
        <ModeSelect field label={t('guides.map')} allLabel={t('plan.mapAny')} options={maps.map((m) => ({ id: m.id, name: m.name }))}
          value={draft.map} onChange={(map) => update({ map })} />
        <ModeSelect field label={t('plan.skill')} options={SKILLS.map((s) => ({ id: s, name: t(`plan.skill.${s}`) }))}
          value={draft.skill} onChange={(skill) => update({ skill })} />
      </div>
      <div className="ai-actions">
        <button type="button" className="btn btn--sm" onClick={() => { update({ mine: draft.mine.map(() => 0), theirs: draft.theirs.map(() => 0), map: null, skill: 0 }); setSlot({ side: 'mine', index: 0 }) }}>
          <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />{t('plan.reset')}
        </button>
        <button type="button" className="btn btn--sm" onClick={share}>
          {copied ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <LinkIcon size={14} strokeWidth={1.8} aria-hidden="true" />}
          <span aria-live="polite">{t(copied ? 'plan.shared' : 'plan.share')}</span>
        </button>
      </div>
      <p className="note">{t('plan.hint')}</p>
    </Card>
  )
}

// ---------------------------------------------------------------------------------------------------- pronóstico

function Forecast({ plan, draft, update, dim }) {
  const { t, tn, lang } = useI18n()
  const { mapName } = useReferenceData()
  const leaderOf = useLeader()
  const { chance } = plan
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')
  const name = (id) => leaderOf(id).alias
  // Todo se cuenta desde mi lado: un rival fuerte me resta.
  const factors = [
    ...plan.leaders.map((l, i) => ({
      key: `l${i}`, id: l.leaderId, note: `${l.side === 'ENEMY' ? `${t('plan.factor.enemy')} · ` : ''}${t('plan.raw', { wr: pct(l.rawWinRate) })}`,
      effect: l.side === 'ENEMY' ? -l.effect : l.effect, margin: l.margin, games: l.games,
    })),
    ...plan.pairs.map((p, i) => ({ key: `p${i}`, id: p.a, note: `${t(`plan.pair.${p.kind}`)}: ${name(p.a)} ${p.kind === 'RIVALS' ? 'vs' : '+'} ${name(p.b)}`, effect: p.effect, margin: 0, games: p.games })),
    ...plan.maps.map((m, i) => ({ key: `m${i}`, id: m.leaderId, note: `${t('plan.map')}: ${mapName(draft.map) ?? ''}`, effect: m.effect, margin: 0, games: m.games })),
  ]
  const change = (id) => update({ mine: [id, ...draft.mine.slice(1)] })

  return (
    <Card eyebrow={t('plan.chance.eyebrow')} title={t('plan.chance.title')} icon={Gauge} style={{ opacity: dim ? 0.6 : 1, transition: 'opacity .15s' }}>
      <div className="ai-chance" aria-live="polite">
        <span className="ai-chance__value">{whole(chance.value)}</span>
        <span className="muted">{t('plan.chance.range', { low: whole(chance.low), high: whole(chance.high) })}</span>
        <ChanceBar chance={chance} />
        <p>{t(draft.skill ? 'plan.chance.skill' : 'plan.chance.even', { freq: frequency(chance.value, t) })}</p>
      </div>

      <section className="ai-block">
        <h4>{t('plan.factors')}</h4>
        {factors.length === 0 ? <p className="note">{t('plan.factors.empty')}</p> : (
          <div className="rows">
            {factors.map((f) => (
              <LeaderLine key={f.key} id={f.id} note={f.note}>
                <EffectBar effect={f.effect} margin={f.margin} games={f.games} span={10} />
              </LeaderLine>
            ))}
          </div>
        )}
      </section>

      {plan.swaps.length > 0 && (
        <section className="ai-block">
          <h4><Shuffle size={15} strokeWidth={1.6} aria-hidden="true" />{t('plan.swaps')}</h4>
          <div className="chips">
            {plan.swaps.map((s) => (
              <button key={s.leaderId} type="button" className="chip" onClick={() => change(s.leaderId)} title={t('plan.swapTo', { leader: name(s.leaderId) })}>
                <LeaderAvatar leader={leaderOf(s.leaderId)} size={22} />{name(s.leaderId)}
                <strong className="win">{signed(s.delta)}</strong>
              </button>
            ))}
          </div>
          <p className="note">{t('plan.swapsHint')}</p>
        </section>
      )}
      <p className="note">{t('plan.chance.note', { games: tn('ai.games', nf.format(chance.games)) })}</p>
    </Card>
  )
}

// ---------------------------------------------------------------------------------------------------- cómo jugar

function HowToPlay({ plan, draft, dim }) {
  const { t } = useI18n()
  const leaderOf = useLeader()
  const size = `${draft.size}v${draft.size}`
  const fade = { opacity: dim ? 0.6 : 1, transition: 'opacity .15s' }

  if (draft.mode === 6) return <Card><Empty center title={t('plan.mode.6')}>{t('plan.how.blitz')}</Empty></Card>
  const leader = plan.me ? leaderOf(plan.me) : null
  const hasPlan = leader && plan.goals.length > 0

  return (
    <div className="ai-how" style={fade}>
      {!leader && <Card><Empty center title={t('plan.how.pick')}>{t('plan.how.pickBody')}</Empty></Card>}
      {leader && !hasPlan && <Card><NoModel /></Card>}
      {hasPlan && (
        <>
          <header className="ai-how__head">
            <LeaderAvatar leader={leader} size={46} />
            <h2>{t('plan.how.eyebrow', { leader: leader.alias })} <span className="faint">{size}</span></h2>
            <Link to={`/leaders/${leader.key.toLowerCase()}/overview`} className="more">{t('plan.leaderLink', { leader: leader.alias })}</Link>
          </header>
          {plan.insight && (
            <p className="ai-insight">
              <Lightbulb size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>{t(`insight.${plan.insight.key}`, { minute: plan.insight.minute, winners: roundK(plan.insight.winners), losers: roundK(plan.insight.losers) })}</span>
            </p>
          )}
          <div className="grid grid--2" style={{ alignItems: 'start' }}>
            <Styles plan={plan} />
            <Goals plan={plan} leader={leader} />
          </div>
          <div className="grid grid--2" style={{ alignItems: 'start' }}>
            {plan.powers.length > 0 && (
              <Card eyebrow={size} title={t('plan.powers.title')} icon={Zap}>
                <p className="muted ai-lead">{t('plan.powers.body')}</p>
                <PowerRows powers={plan.powers} />
              </Card>
            )}
            <Phases plan={plan} size={size} />
          </div>
          {plan.units.length > 0 && <Units units={plan.units} size={size} />}
        </>
      )}
      {!hasPlan && <Phases plan={plan} size={size} />}
    </div>
  )
}

export function StyleItem({ style, tag }) {
  const { t, tn } = useI18n()
  return (
    <div className={`ai-style ${tag ? `ai-style--${tag}` : ''}`}>
      <div className="ai-style__head">
        <span className="row__name">{t(`style.${style.key}`)}</span>
        <EffectBar effect={style.effect} margin={style.margin} games={style.games} span={10} />
      </div>
      {tag && <span className={`verdict ai-self verdict--${tag === 'best' ? 'win' : 'loss'}`}>{t(`plan.styles.${tag}`)}</span>}
      <p>{t(`style.${style.key}.body`)}</p>
      <span className="faint">
        {t('plan.styles.figures', { u3: Math.round(style.unitsAt3), u6: Math.round(style.unitsAt6), t2: Math.round(style.techMinute) })}
        {style.powersAt6 >= 1 && ` · ${tn('plan.styles.powers', Math.round(style.powersAt6))}`}
      </span>
    </div>
  )
}

function Styles({ plan }) {
  const { t } = useI18n()
  const styles = plan.styles
  const best = styles[0]?.effect > styles[0]?.margin ? styles[0].key : null
  const last = styles[styles.length - 1]
  const worst = last && last.effect < -last.margin ? last.key : null
  return (
    <Card eyebrow={t('aimeta.styles')} title={t('plan.styles.title')} icon={Flag}>
      {!best && <p className="muted ai-lead">{t('plan.styles.unclear')}</p>}
      <div className="ai-styles">
        {styles.map((s) => <StyleItem key={s.key} style={s} tag={s.key === best ? 'best' : s.key === worst ? 'avoid' : null} />)}
      </div>
    </Card>
  )
}

function Goals({ plan, leader }) {
  const { t } = useI18n()
  return (
    <Card eyebrow={leader.alias} title={t('plan.goals.title')} icon={Target}>
      <p className="muted ai-lead">{t('plan.goals.body', { leader: leader.alias })}</p>
      <div className="table-wrap">
        <table className="table ai-goals">
          <thead>
            <tr>
              <th>{t('plan.goals.minute')}</th>
              <th className="mx-num">{t('plan.goals.earned')}</th>
              <th className="mx-num">{t('plan.goals.population')}</th>
              <th className="mx-num">{t('plan.goals.units')}</th>
            </tr>
          </thead>
          <tbody>
            {plan.goals.map((g) => (
              <tr key={g.minute}>
                <td className="row__name">{g.minute}</td>
                <td className="mx-num">{roundK(g.earned)} <span className="faint">({roundK(g.losersEarned)})</span></td>
                <td className="mx-num">{g.population} <span className="faint">({g.losersPopulation})</span></td>
                <td className="mx-num">{g.units} <span className="faint">({g.losersUnits})</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="chips">
        {plan.tech2Minute != null && <span className="chip">{t('plan.tech2', { m: Math.round(plan.tech2Minute) })}</span>}
        {plan.tech3Minute != null && <span className="chip">{t('plan.tech3', { m: Math.round(plan.tech3Minute) })}</span>}
      </div>
    </Card>
  )
}

function Phases({ plan, size }) {
  const { t } = useI18n()
  const phases = plan.phases
  const [picked, setPicked] = useState(null)
  if (phases.length === 0) return null
  const phase = phases.find((p) => p.phase === picked) ?? phases[Math.min(1, phases.length - 1)]
  return (
    <Card eyebrow={size} title={t('plan.phases.title')} icon={Layers}>
      <p className="muted ai-lead">{t('plan.phases.body', { size })}</p>
      <ChipGroup label={t('plan.phases.title')} value={phase.phase} onChange={setPicked}
        options={phases.map((p) => ({ value: p.phase, label: t('plan.phase', { phase: p.phase.replace('-', '–') }) }))} />
      <LeverList levers={phase.levers} how />
    </Card>
  )
}

function Units({ units, size }) {
  const { t, lang } = useI18n()
  return (
    <Card eyebrow={size} title={t('plan.units.title')} icon={Hammer}>
      <p className="muted ai-lead">{t('plan.units.body')}</p>
      <div className="ai-units">
        {units.map((u) => (
          <div key={u.key} className="row ai-power">
            <span className="ai-unit-icon">{u.imageUrl ? <img src={u.imageUrl} alt="" loading="lazy" decoding="async" /> : <Hammer size={16} strokeWidth={1.5} aria-hidden="true" />}</span>
            <span className="ai-power__text">
              <span className="row__name">{u.name ? objectName(u.name, lang) : u.key}</span>
              <span className="faint">{t('plan.powers.row', { m: Math.round(u.minute), usage: pct(u.usage * 100) })}</span>
            </span>
            <EffectBar effect={u.effect} margin={u.margin} games={u.games} span={10} />
          </div>
        ))}
      </div>
    </Card>
  )
}
